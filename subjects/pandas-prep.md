---
markmap:
  colorFreezeLevel: 2
  initialExpandLevel: 2
  maxWidth: 360
---

# 🐼 Pandas DataFrames, GroupBy & Internals

## 1. Architecture, Internals & Pandas 2.x/3.0 Evolution
### Core Data Structures & Index Alignment
- **`Series`**: 1D homogeneous labeled array backed by a NumPy or PyArrow buffer + hash-table `Index`
- **`DataFrame`**: 2D column-oriented labeled table of `Series` sharing a row `Index`
- **Index Alignment Trap**: Arithmetic (`s1 + s2`) aligns by **index labels**, NOT row positions — mismatched labels silently produce `NaN`!
### Under the Hood: BlockManager vs PyArrow & CoW
- **Legacy `BlockManager`**: Groups columns of the same NumPy `dtype` into contiguous 2D blocks; inserting columns piecemeal causes **block fragmentation** (use `pd.concat` or dict construction!)
- **PyArrow Backend (`dtype_backend="pyarrow"`)**: Stores columns in Apache Arrow memory — native nullable ints/bools, **zero-copy strings** (3x–10x less RAM than Python `object` strings!), and zero-copy interop with DuckDB/Polars
- **Copy-on-Write (CoW)**: Replaces ambiguous View-vs-Copy behavior with lazy copy-on-mutate semantics — turns silent `SettingWithCopyWarning` into a hard **Chained Assignment error** (default in Pandas 3.0!)
### Missing Value Semantics (`np.nan` vs `pd.NA`)
- **`np.nan` (Legacy Float)**: IEEE-754 float — forces `int64` columns containing a single null to silently upcast to **`float64`**!
- **`pd.NA` (Nullable Extension / Arrow)**: Preserves integer/boolean dtypes and uses **Kleene 3-valued logic** (`pd.NA & False == False`, `pd.NA & True == pd.NA`, `pd.NA | True == True`)
### Ecosystem Selection Matrix
- **Comparison Table**:
  | Library | Execution Engine | Strengths | Best Use Case |
  | :--- | :--- | :--- | :--- |
  | **Pandas** | Single-threaded CPU (NumPy/Arrow) | Rich EDA API, ecosystem compatibility | Small–medium tables (< 2–5 GB RAM) |
  | **NumPy** | Contiguous C / BLAS arrays | Fastest pure numerical & linalg ops | Homogeneous matrices & custom math |
  | **Polars** | Multi-threaded Rust + **Lazy DAG** | Query optimizer, SIMD, low RAM | Large tabular ETL (5–100+ GB) |
  | **DuckDB** | In-process columnar OLAP SQL | Direct SQL over Parquet/CSV/Pandas | Fast analytical joins & aggregations |

## 2. Indexing, Selection & `SettingWithCopyWarning` *(Top Trap!)*
### Selection Methods Comparison Matrix
- **Exact Behavior Table**:
  | Method | Lookup Type | Stop Bound | Speed | Primary Use |
  | :--- | :--- | :--- | :--- | :--- |
  | **`df.loc[r, c]`** | Label-based | **Inclusive!** (`0:2` = 3 rows!) | Fast | Boolean masks, label slicing, safe updates |
  | **`df.iloc[r, c]`** | Integer position | **Exclusive** (`0:2` = 2 rows) | Fast | Positional slicing & row numbers |
  | **`df.at[r, c]`** | Single scalar label | N/A | **Fastest** | Reading/writing 1 cell by label |
  | **`df.iat[r, c]`** | Single scalar pos | N/A | **Fastest** | Reading/writing 1 cell by position |
- **Critical Label Trap**: If a DataFrame has integer labels `[0, 1, 2, 3]`, `df.loc[0:2]` returns **3 rows (`0, 1, 2`)**, while `df.iloc[0:2]` returns **2 rows (`0, 1`)**!
### Boolean Filtering & MultiIndex
- **Boolean Masks**: Always use bitwise `&`, `|`, `~` with parentheses (`(df["a"] > 0) & (df["b"] < 5)`) — Python `and`/`or`/`not` raise `ValueError`!
- **Readable Helpers**: `.isin([...])`, `.between(low, high)`, `.query("age >= 25 and city == @target_city")`
- **MultiIndex (Hierarchical)**: `set_index(["region", "date"]).sort_index()` — always call **`sort_index()`** before slicing with `pd.IndexSlice[...]` or `.xs()` to avoid `UnsortedIndexError` and slow scans!
### `SettingWithCopyWarning` & Safe Mutation
- **Why Chained Assignment Fails**: `df[df["age"] > 30]["flag"] = 1` first evaluates a filtered slice (possibly a copy!), then mutates the temporary object — silently leaving `df` untouched (and failing under CoW!)
- **Safe `.loc` Pattern**:
  ```python
  import pandas as pd

  # BAD (chained indexing -> SettingWithCopyWarning / CoW error):
  # df[df["status"] == "pending"]["priority"] = "high"

  # [KEY IDEA] Combine row mask and column selector inside a single .loc[] call for guaranteed in-place mutation:
  [hl]df.loc[df["status"] == "pending", "priority"] = "high"[/hl]
  ```

## 3. Missing Data, Dtypes & Data Cleaning
### Handling Nulls & Duplicates
- **Detection & Dropping**: `isna()`, `notna()`, `dropna(subset=["id"], how="any", thresh=3)`
- **Imputation**: `fillna(value)`, `ffill()` / `bfill()` (**trap**: always pair with `groupby("user_id")` on panel data so values don't bleed across users!), `interpolate(method="time")`
- **Deduplication**: `duplicated()` / `drop_duplicates(subset=["email"], keep="last", ignore_index=True)`
### Dtype Traps & RAM Compression
- **Nullable Integers**: Use `"Int64"` (capital `I`) or `"int64[pyarrow]"` so missing IDs don't convert `1001` $\rightarrow$ `1001.0` (`float64` loses precision above $2^{53}$!)
- **Safe Parsing**: `pd.to_numeric(s, errors="coerce")` and `pd.to_datetime(s, errors="coerce")` turn malformed strings into `NaN`/`NaT` instead of crashing the pipeline
- **`object` Strings vs `category`**: Converting repeated low-cardinality columns (`country`, `tier`, `status`) to **`astype("category")`** cuts RAM by **80%–95%** and accelerates `groupby` / `merge`!
### Vectorized String Operations (`.str`)
- Always prefer `.str.strip()`, `.str.lower()`, `.str.contains("error", regex=False, na=False)`, and `.str.extract(r"(?P<code>ERR_\d+)")` over `.apply(lambda x: x.lower())`
- **`Series.map(dict)` vs `Series.replace(dict)` & `applymap`**: `map(dict)` turns **unmapped keys into `NaN`**, whereas `replace(dict)` **keeps unmapped values** intact! Also **`DataFrame.applymap()` is deprecated in Pandas 2.1+** — use **`DataFrame.map()`**
- **Binning (`pd.cut` vs `pd.qcut`)**: `pd.cut` builds equal-**width** bins (fixed edges); `pd.qcut` builds equal-**count** quantile bins (e.g., quartiles `q=4`)
- **Duplicate Column Names Trap**: If `df` has two columns named `"x"`, `df["x"]` returns a **`DataFrame`** instead of a `Series` — breaking `.str`, `.dt`, and boolean comparisons!

## 4. GroupBy, Reshaping & Split-Apply-Combine
### `agg()` vs `transform()` vs `apply()` vs `filter()`
- **Comparison Matrix**:
  | Method | Output Shape | Preserves Index? | Speed | Typical Use Case |
  | :--- | :--- | :--- | :--- | :--- |
  | **`agg()`** | 1 row per group | No (group keys) | **Fast (Cython)** | Summary stats & **named aggs** |
  | **`transform()`** | **Same as input `df`** | **Yes** | **Fast (Cython)** | Group-mean fill, z-score normalization |
  | **`filter()`** | Subset of rows | Yes (dropped groups) | Medium | Keep only groups with `len(g) >= 5` |
  | **`apply()`** | Arbitrary | Depends | **Slow (Python)** | Complex multi-column custom logic |
- **Named Aggregations & `transform()` Snippet**:
  ```python
  # [KEY IDEA] Named agg computes multiple metrics cleanly without MultiIndex columns:
  summary = df.groupby("dept", dropna=False).agg(
      total_sales=("sales", "sum"),
      avg_order=("sales", "mean"),
      unique_buyers=("user_id", "nunique"),
  ).reset_index()

  # [KEY IDEA] transform() broadcasts group stats back to original row shape (no merge needed!):
  dept_mean = df.groupby("dept")["sales"].[hl]transform("mean")[/hl]
  df["sales_diff_from_dept"] = df["sales"] - dept_mean
  ```
### GroupBy Silent Traps *(Interview Favorites!)*
- **`dropna=True` Default Trap**: `df.groupby("dept")` **silently drops all rows where `dept` is `NaN`!** Always pass **`dropna=False`** when auditing missing categories
- **`observed=False` Categorical Trap**: Grouping on a `category` column produces **Cartesian rows of unused categories** with `0`/`NaN` — set **`observed=True`** (new default in Pandas 3.0!)
- **`value_counts(dropna=False, normalize=True)`**: Quickest frequency distribution audit
### Reshaping DataFrames
- **`pivot` vs `pivot_table`**: `pivot` crashes with `ValueError` on duplicate `(index, column)` pairs; **`pivot_table(..., aggfunc="mean", margins=True)`** aggregates duplicates cleanly
- **`melt()`**: Unpivots wide columns into tidy long format (`id_vars`, `value_vars`, `var_name`, `value_name`)
- **`stack` / `unstack` / `crosstab` / `explode()`**: `explode("tags")` flattens list-valued cells into separate rows (remember `reset_index(drop=True)` if needed)

## 5. Merging, Joining & Concatenating
### `merge` vs `join` vs `concat` Matrix
- **Comparison Table**:
  | Function | Joins On | Orientation | Best For |
  | :--- | :--- | :--- | :--- |
  | **`pd.merge(l, r)`** | Any column(s) (`on=`) or index | Horizontal (SQL join) | Most relational joins (`inner`, `left`, `outer`, `cross`) |
  | **`df.join(other)`** | **Index** (default left join) | Horizontal | Fast index-aligned enrichment |
  | **`pd.concat([a, b])`** | Index alignment / stack | Vertical (`axis=0`) or Horizontal (`axis=1`) | Stacking shards / monthly batches |
### Many-to-Many Explosion Trap & `validate=`
- Duplicate join keys silently produce an **$M \times N$ Cartesian explosion**, inflating sums & blowing up RAM!
- **Always enforce `validate=` & debug with `indicator=True`**:
  ```python
  # [KEY IDEA] validate= fails loudly if unexpected duplicate keys threaten a Cartesian row explosion:
  enriched = orders.merge(
      customers[["cust_id", "tier"]],
      on="cust_id",
      how="left",
      [hl]validate="many_to_one"[/hl],
      [hl]indicator=True[/hl],  # Adds _merge: 'both' | 'left_only' | 'right_only'
  )
  ```
- **`NaN == NaN` Join Trap *(SQL vs Pandas Classic!)***: Unlike SQL (`NULL = NULL` is never true), **`pd.merge()` MATCHES `NaN` keys to each other!** If both tables have 1,000 null keys, Pandas explodes them into **1,000,000 rows** — filter/separate nulls before merging!
### Time-Series & Approximate Joins (`merge_asof`)
- **`pd.merge_asof(trades, quotes, on="ts", by="ticker", direction="backward")`**: Matches each trade to the **most recent prior quote** (within optional `tolerance=pd.Timedelta("5s")`)
- **Mandatory Precondition**: Both DataFrames **MUST be sorted globally ascending by `on=` (`ts`)** — NOT just sorted by `(by, on)`!

## 6. Time Series, Datetime & Window Operations
### Datetimes, Timezones & `.dt` Accessor
- **`tz_localize()` vs `tz_convert()` Trap**:
  - **`tz_localize("UTC")`**: *Attaches* timezone metadata to a **naive** timestamp (does not shift clock!)
  - **`tz_convert("Asia/Kolkata")`**: *Converts* an already-aware timestamp to a new zone (shifts clock!)
  - Watch **DST ambiguous/non-existent times** (`ambiguous="NaT"` / `nonexistent="shift_forward"`)
- **`.dt` Accessor**: Datetime: `.dt.year`, `.dt.day`, `.dt.dayofweek`, `.dt.is_month_end`, `.dt.floor("h")` | Timedelta: `.dt.days`, `.dt.total_seconds()`
### Resampling, Rolling & Panel Shifts
- **`resample("D").sum()` vs `asfreq("D")`**: `resample` aggregates rows into daily buckets; `asfreq` merely reindexes onto a daily grid inserting `NaN`s!
- **Window Functions**: `rolling(7, min_periods=1).mean()`, `expanding().max()`, `ewm(span=12).mean()` (exponential weighting)
- **Partial String Slicing**: On a sorted `DatetimeIndex`, `df.loc["2026-01":"2026-03"]` slices the entire quarter cleanly
- **ML Data Leakage Trap**: Always scope lags/rolling windows inside **`groupby("user_id")`** (`shift(1)` = past only!) — **never** run `shift(-1)` or global `ffill()` across train/test splits!

## 7. Vectorization & Performance Engineering
### Speed Hierarchy (Slowest $\rightarrow$ Fastest)
- **1. `df.iterrows()`** *(Avoid!)*: Creates a brand-new `Series` object per row — **100x+ slower** than vectorization!
- **2. `df.itertuples(index=False, name=None)`**: Yields fast tuples (~10x–30x faster than `iterrows`) when iteration is unavoidable
- **3. `df.apply(fn, axis=1)`** *(Myth Bust!)*: **Still a Python loop** under the hood — convenient, *not* vectorized C speed!
- **4. Vectorized Pandas / `np.where` / `np.select`**: True C/SIMD array execution over contiguous memory
- **5. `df.eval()` / `df.query()`**: Avoids allocating large intermediate temp arrays on multi-million-row expressions
- **6. Polars / DuckDB**: Best upgrade when data outgrows single-core Pandas RAM or latency budgets
- **Clean Method Chaining (`.pipe()` / `.assign()`)**: Build readable stateless pipelines (`df.pipe(clean).assign(total=lambda d: d["q"] * d["p"]).query("total > 0")`) without creating temporary `df2`/`df3` copies
- **GroupBy `apply` Warning (Pandas 2.2+)**: Pass `include_groups=False` (and `group_keys=False` if you don't want extra MultiIndex levels)
### Loop & Memory Optimization Traps
- **`pd.concat` Inside a Loop Is $O(N^2)$!**: Re-copies the entire growing table on every iteration! **Fix**: Append chunks to a Python `list`, then run `pd.concat(chunks, ignore_index=True)` **once**!
- **Hidden `object` RAM Trap**: `df.info()` shows only **pointer size** for `object` string columns — always pass **`df.info(memory_usage="deep")`** to see real RAM!
- **Streaming Huge CSVs**: Process files bigger than RAM via `pd.read_csv(path, chunksize=100_000, usecols=..., dtype=...)`

## 8. I/O Formats & Production Serialization
### `read_csv` Pitfalls
- Always specify `usecols=`, explicit `dtype=`, `parse_dates=`, and `low_memory=False` (prevents chunk-wise mixed-dtype `DtypeWarning`!)
### Storage Format Comparison Matrix
- **Format Trade-Off Table**:
  | Format | Layout | Preserves Dtypes? | Speed & Compression | Production Verdict |
  | :--- | :--- | :--- | :--- | :--- |
  | **CSV** | Row text | No (re-inferred) | Slow, huge disk size | Human sharing only |
  | **Parquet** | **Columnar** | **Yes (typed schema)** | **Very fast + Snappy/Zstd + column pushdown** | **Industry standard!** |
  | **Feather / Arrow IPC** | Columnar RAM format | **Yes** | Fastest local read/write | Ephemeral pipeline cache |
  | **Pickle** | Python binary | Yes | Fast, version-brittle | **Unsafe on untrusted files (RCE!)** |
- **SQL Bulk Writes**: `df.to_sql(..., chunksize=5000, method="multi")` avoids row-by-row `INSERT` round-trips

## 9. Classic SQL-to-Pandas Interview Coding Patterns
### 1. Top-$N$ Per Group (SQL `DENSE_RANK() OVER (PARTITION BY ...)`)
- **Ranking Pattern**:
  ```python
  # [KEY IDEA] rank(method="dense") mirrors SQL DENSE_RANK() without losing ties:
  df["rnk"] = df.groupby("dept")["salary"].[hl]rank(method="dense", ascending=False)[/hl]
  top2 = df.loc[df["rnk"] <= 2].sort_values(["dept", "rnk"])
  ```
### 2. Sessionization / Consecutive Streaks (FAANG Classic!)
- **Gap-Based Session IDs**:
  ```python
  df = df.sort_values(["user_id", "ts"])
  gap = df.groupby("user_id")["ts"].diff()
  # [KEY IDEA] New session starts when user gap is NaT (first event) or > 30 mins; cumsum assigns session IDs:
  new_session = gap.isna() | (gap > pd.Timedelta("30min"))
  df["session_id"] = [hl]new_session.groupby(df["user_id"]).cumsum()[/hl]
  ```
### 3. Safe Per-Group Lag & YoY Growth (No Leakage!)
- **Panel Time-Series Pattern**:
  ```python
  df = df.sort_values(["ticker", "date"])
  # [KEY IDEA] Scope shift() inside groupby() so yesterday's price never leaks across different tickers:
  df["prev_close"] = [hl]df.groupby("ticker")["close"].shift(1)[/hl]
  df["daily_ret"] = (df["close"] - df["prev_close"]) / df["prev_close"]
  ```

## 10. Top 10 Interview Traps Quick-Check
### Rapid-Fire Recall Sheet
- **1. `loc` vs `iloc` Stop Bound**: `df.loc[0:2]` is **inclusive** (3 rows); `df.iloc[0:2]` is **exclusive** (2 rows)
- **2. `SettingWithCopyWarning` / CoW**: Never chain `df[mask]["col"] = val` — always use **`df.loc[mask, "col"] = val`**
- **3. `np.nan` Integer Promotion**: `NaN` silently promotes `int64` $\rightarrow$ `float64`; use nullable **`Int64`** or **`pyarrow`** backend
- **4. `agg` vs `transform` vs `apply`**: `agg` collapses groups; **`transform` keeps exact row shape**; `apply` is slowest Python fallback
- **5. `merge` M:M Explosion**: Always pass **`validate="many_to_one"`** (or `one_to_one`) + `indicator=True` to catch duplicate keys
- **6. `groupby` Silent Drops**: Defaults to **`dropna=True`** (drops `NaN` keys!) and check **`observed=True`** on `category` columns
- **7. `apply(axis=1)` & `iterrows` Myth**: Both run Python loops — vectorize with `np.where` / `.str` / `.dt` instead!
- **8. `pd.concat` in a Loop**: $O(N^2)$ copies — collect in a `list` and call `pd.concat` **once**!
- **9. `ddof=1` vs NumPy `ddof=0`**: Pandas `.std()` / `.var()` use sample divisor ($N - 1$); NumPy defaults to population ($N$)!
- **10. Hidden String RAM & `merge_asof`**: Pass **`memory_usage="deep"`** to `df.info()`; pre-sort timestamps before `merge_asof`!
