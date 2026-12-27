---
markmap:
  colorFreezeLevel: 2
  initialExpandLevel: 2
  maxWidth: 360
---

# 🔢 NumPy Numerical Computing & Internals

## 1. Why NumPy Is Fast & `ndarray` Internals
### Python `list` vs `np.ndarray`
- **Architectural Comparison Matrix**:
  | Dimension | Python `list` | NumPy `ndarray` |
  | :--- | :--- | :--- |
  | **Memory Layout** | Array of pointers to boxed `PyObject`s | **Contiguous typed C-buffer** |
  | **Type Safety** | Heterogeneous (any object type) | Homogeneous single `dtype` |
  | **RAM (1M ints)** | ~36 MB (pointers + 28 B `PyLong` headers) | **8 MB** (`int64`, ~4.5x smaller!) |
  | **Execution Speed** | Bytecode loop + dynamic dispatch | **Compiled C loops + SIMD / BLAS** |
  | **Python GIL** | Held during iteration | **Released** during heavy C/BLAS ops |
### Anatomy of an `ndarray`
- **Header Metadata + Raw Data Buffer**:
  - `data`: Pointer to flat contiguous bytes in RAM (or shared view buffer)
  - `dtype`: Element type & byte width (`itemsize`: 4 B for `float32`, 8 B for `float64`)
  - `shape`: Tuple of axis lengths (e.g., `(3, 4)`)
  - **`strides`**: Byte jump required to step by `+1` along each axis — **offset formula**: $\text{offset}(i, j) = i \cdot s_0 + j \cdot s_1$
  - `nbytes` (= `size * itemsize`), `ndim`, `base` (references owner array if this is a view!)
### Memory Order & CPU Cache Locality
- **C-Order (Row-Major, Default)**: Last axis varies fastest in RAM (`a[0, 0]`, `a[0, 1]` are adjacent) — summing along `axis=1` hits **CPU L1/L2 cache lines**!
- **Fortran-Order (Column-Major)**: First axis varies fastest in RAM — summing along `axis=0` is cache-friendly (matches BLAS/LAPACK defaults!)
- **Performance Trap**: Iterating/summing across the wrong stride order on a `(10000, 10000)` matrix causes massive **cache misses** and can be 5x–10x slower!
- **Flags & Contiguity**: Check `a.flags` (`C_CONTIGUOUS`, `F_CONTIGUOUS`, `OWNDATA`, `WRITEABLE`); call `np.ascontiguousarray(a)` when C/PyTorch extensions require contiguous memory

## 2. Array Creation, `dtype` Precision & NumPy 2.0
### Creation Routines & Traps
- **`np.array` vs `np.asarray`**: `np.array(x)` copies by default; **`np.asarray(x)` is zero-copy** if `x` is already an `ndarray` with matching `dtype`!
- **`np.zeros` / `np.ones` / `np.full` vs `np.empty`**:
  - **`np.empty` Trap**: Skips zero-filling for speed and contains **uninitialized random RAM garbage** — safe *only* when you overwrite every single element!
- **`np.arange` vs `np.linspace`**:
  - **`np.arange(0, 1, 0.1)` Trap**: Floating-point drift can unpredictably include or drop the endpoint! Always use **`np.linspace(start, stop, num)`** for floats when exact count matters
- **Special Constructors**: `np.eye(n)` / `np.identity(n)`, `np.diag`, `np.frombuffer` (zero-copy over raw bytes), `np.memmap` (disk-backed)
### `dtype` Hierarchy & Silent Overflow Traps
- **Common Dtypes**: `int8`–`int64`, `uint8` (images `0–255`), `float16` / `float32` / `float64`, `bool_` (1 byte per bool!), `complex64` / `complex128`, structured dtypes
- **Silent Integer Overflow Trap**: Unlike Python arbitrary-precision `int`, `np.uint8(255) + np.uint8(1)` **silently wraps around to `0`** (or overflows `int8` `127 -> -128`)!
- **Float Equality**: `0.1 + 0.2 == 0.3` is `False` — use `np.isclose` / `np.allclose(a, b, rtol=1e-5, atol=1e-8)`
### NumPy 2.0 Key Breaking Changes
- **NEP 50 Weak Scalar Promotion**: Python scalars adopt the array's dtype instead of auto-upcasting — e.g., `np.uint8(255) + 1` now wraps to **`uint8(0)`** in NumPy 2.0 (instead of upcasting to `int64(256)` like NumPy 1.x!)
- **Stricter `copy=` Keyword**: `np.array(a, copy=False)` raises `ValueError` if a copy is actually required (use `copy=None` to copy only if needed)
- **Removed Deprecated Aliases**: `np.float` / `np.int` / `np.bool` removed (use built-in types or `np.float64`); `np.NaN` $\rightarrow$ `np.nan`; `np.trapz` $\rightarrow$ `np.trapezoid`

## 3. Indexing, Slicing & View vs Copy *(Top Interview Trap!)*
### View vs Copy Matrix
- **Memory-Sharing Comparison Table**:
  | Operation | Returns | Shares RAM? | Complexity |
  | :--- | :--- | :--- | :--- |
  | **Basic Slice (`a[1:5]`, `a[::2]`)** | **View** | **Yes** | $O(1)$ (stride/offset tweak) |
  | **Transpose (`.T`) / `swapaxes`** | **View** | **Yes** | $O(1)$ (stride swap) |
  | **Compatible `reshape` / `ravel()`** | **View** (usually) | **Yes** | $O(1)$ |
  | **Fancy / Integer Indexing (`a[[0, 2]]`)** | **Copy** | No | $O(k)$ allocation |
  | **Boolean Masking (`a[a > 0]`)** | **Copy** | No | $O(n)$ scan + alloc |
  | **`flatten()` / `a.copy()`** | **Copy** | No | $O(n)$ allocation |
- **Definitive Check**: Always verify with **`np.shares_memory(a, b)`** or `b.base is not None`
### Silent Mutation & Buffered `+=` Traps
- **Chained Indexing Trap**: `a[mask][0] = 99` mutates a **temporary copy** and silently leaves `a` unchanged! Write `a[mask] = 99` directly (or `a[np.flatnonzero(mask)[0]] = 99`)
- **Duplicate Fancy Index `+=` Trap**: `a[[0, 0]] += 1` buffers reads before writing back, so index `0` increments only **once**! Use **`np.add.at(a, [0, 0], 1)`**!
- **View vs Copy & Unbuffered `np.add.at`**:
  ```python
  import numpy as np

  a = np.array([10, 20, 30, 40])
  view = a[1:3]                  # O(1) view sharing buffer with `a`
  view[0] = 999                  # Mutates a[1] -> 999!
  assert [hl]np.shares_memory(a, view)[/hl]

  counts = np.zeros(3, dtype=int)
  idx = [0, 0, 2]
  counts[idx] += 1               # BUG: counts is [1, 0, 1] (buffered!)
  # [KEY IDEA] Use ufunc .at() for unbuffered in-place updates on duplicate indices:
  [hl]np.add.at(counts, idx, 1)[/hl]   # Correct increment per occurrence
  ```
### Advanced Indexing Tools
- **Boolean Mask Operators**: Always use bitwise `&`, `|`, `~` with parentheses (`(a > 0) & (a < 5)`) — Python `and`/`or`/`not` raise `ValueError: The truth value of an array... is ambiguous`
- **`np.where(cond, x, y)`**: Vectorized ternary selection (single-arg `np.where(cond)` returns index tuples like `np.nonzero`)
- **`np.ix_(rows, cols)`**: Builds open mesh indexers to extract a clean sub-matrix `A[np.ix_([0, 2], [1, 3])]` instead of paired diagonal points `A[[0, 2], [1, 3]]`
- **One-Hot Encoding One-Liner**: `np.eye(num_classes)[labels]` converts integer class IDs `[2, 0, 1]` into a one-hot matrix in zero loops!
- **`Ellipsis (...)` & `np.newaxis` (`None`)**: `x[..., -1]` selects last axis regardless of `ndim`

## 4. Shape Manipulation, Strides & Stacking
### `reshape`, `resize`, `ravel` & `flatten`
- **`reshape` vs `resize`**: `a.reshape(r, c)` returns a view when memory strides permit (`-1` auto-infers one dimension); `a.resize(...)` **mutates in-place** (zero-pads or truncates!)
- **`ravel()` vs `flatten()` *(Classic Interview Question)***:
  - **`ravel()`**: Returns a **View** whenever possible ($O(1)$, mutating it can mutate the original array!)
  - **`flatten()`**: **Always returns a Copy** (guarantees isolation, allocates new RAM)
### Axis Manipulation & Dimensions
- **Transposition**: `.T`, `np.transpose(a, axes)`, `np.swapaxes`, `np.moveaxis` — all $O(1)$ zero-copy stride swaps (result becomes non-C-contiguous!)
- **Adding / Removing Size-1 Axes**:
  - `np.expand_dims(a, axis=0)` / `a[:, np.newaxis]`
  - **`np.squeeze(a)` Trap**: Never call bare `squeeze()` on batched ML tensors — if `batch_size == 1`, it drops the batch axis too! Always specify `axis=...`
### Combining & Splitting Arrays
- **`np.concatenate`** (joins along an *existing* axis) vs **`np.stack`** (creates a *new* axis!)
- **Convenience Wrappers**: `vstack` (row-wise, axis 0), `hstack` (col-wise, axis 1), `column_stack` (promotes 1D vectors to columns)
- **`np.split` vs `np.array_split`**: `split` raises `ValueError` if not evenly divisible; **`array_split`** handles unequal chunk sizes cleanly
### Zero-Copy Sliding Windows
- **`sliding_window_view` (Safe)** vs `as_strided` (Unsafe — can read out-of-bounds RAM / segfault if shape/strides miscalculated!):
  ```python
  import numpy as np
  from numpy.lib.stride_tricks import sliding_window_view

  series = np.array([10, 20, 30, 40, 50])
  # [KEY IDEA] sliding_window_view creates overlapping windows using strides with ZERO memory copying:
  windows = [hl]sliding_window_view(series, window_shape=3)[/hl]
  # Read-only by default (WRITEABLE=False) to prevent overlapping-window mutation bugs!
  # shape (3, 3): [[10,20,30], [20,30,40], [30,40,50]]
  moving_avg = windows.mean(axis=1)  # [20., 30., 40.]
  ```

## 5. Broadcasting Rules & Virtual Strides
### The 3 Exact Broadcasting Rules
- **1. Right-Align Shapes**: Prepend `1`s to the shorter shape until both arrays have the same `ndim` (e.g., `(4,)` $\rightarrow$ `(1, 4)`)
- **2. Dimension Compatibility**: Two aligned dimensions are compatible **iff** they are **equal**, or one of them is **`1`**
- **3. Output Shape**: Each output axis takes `max(d1, d2)`; incompatible axes raise `ValueError: operands could not be broadcast together`
### Worked Broadcasting Shape Matrix
- **Compatibility Examples Table**:
  | Shape A | Shape B | Result | Valid? |
  | :--- | :--- | :--- | :--- |
  | `(3, 4)` | `(4,)` | `(3, 4)` | Yes (rule 1 pads `(1, 4)`) |
  | `(3, 1)` | `(1, 4)` | `(3, 4)` | Yes (outer grid) |
  | `(8, 1, 6, 1)` | `(7, 1, 5)` | `(8, 7, 6, 5)` | Yes |
  | `(3, 4)` | `(3,)` | Error | No (`4 != 3`, needs `[:, None]`) |
### Zero-Memory Virtual Strides & `keepdims=True` Trap
- **How Broadcasting Saves RAM**: Stretched axes simply set **`stride = 0`** (re-reads the same memory address virtually) — unlike **`np.tile()`**, which duplicates full bytes in RAM!
- **Row-Centering Square-Matrix Trap**: On a square `(3, 3)` matrix `X`, `X - X.mean(axis=1)` **silently computes the wrong answer** (subtracts row means from *columns* because `(3,)` right-aligns to `(1, 3)`!) — **always pass `keepdims=True`**!

## 6. Vectorization, `ufunc`s & Numerical Stability
### Universal Functions (`ufunc`) & `out=`
- **Compiled Element-Wise Loops**: `np.add`, `np.exp`, `np.maximum`, `np.sqrt` run in tight C loops over contiguous buffers
- **4 Powerful `ufunc` Methods**: `.reduce()` (collapse axis), `.accumulate()` (prefix scan), `.outer()` (pairwise table), `.at()` (unbuffered in-place!)
- **Zero-Allocation `out=` Parameter**: `np.multiply(a, 2.0, out=a)` writes directly into existing buffer, avoiding temporary multi-GB allocations
### The `np.vectorize` Myth *(Classic Interview Trap!)*
- **`np.vectorize(fn)` Does NOT Compile to C**: It is merely a **Python `for`-loop convenience wrapper** with broadcasting syntax — often *slower* than a list comprehension! Use real ufuncs, boolean masking, or **Numba `@njit`** / Cython for true speedups
### `NaN` Propagation & Numerically Stable Math
- **`NaN` Rules**: `np.nan == np.nan` is **`False`**; `np.nan` poisons `sum`/`mean`/`max` unless using `np.isnan`, `np.isfinite`, `np.nanmean`, `np.nansum`, or `np.nan_to_num`
- **Numerically Stable Softmax (Log-Sum-Exp Shift)**:
  ```python
  import numpy as np

  def stable_softmax(logits: np.ndarray) -> np.ndarray:
      # [KEY IDEA] Subtract row-wise max with keepdims=True so np.exp never overflows to inf/NaN:
      shifted = logits - [hl]logits.max(axis=-1, keepdims=True)[/hl]
      exps = np.exp(shifted)
      return exps / [hl]exps.sum(axis=-1, keepdims=True)[/hl]
  ```
- **Vectorized Pairwise L2 Distance & Cosine Similarity**:
  ```python
  import numpy as np

  def pairwise_l2(A: np.ndarray, B: np.ndarray) -> np.ndarray:
      # [KEY IDEA] Expand ||a-b||^2 = ||a||^2 + ||b||^2 - 2 a.b to avoid allocating (N, M, D) 3D tensors:
      sq_a = np.sum(A ** 2, axis=1, keepdims=True)
      sq_b = np.sum(B ** 2, axis=1, keepdims=True).T
      sq_dists = sq_a + sq_b - 2.0 * (A @ B.T)
      return np.sqrt([hl]np.maximum(sq_dists, 0.0)[/hl])  # Clamp float noise >= 0

  def cosine_sim_matrix(A: np.ndarray, B: np.ndarray, eps: float = 1e-12) -> np.ndarray:
      # [KEY IDEA] Clamp denominator norms with eps to prevent 0/0 NaN on zero-vectors:
      A_n = A / np.maximum(np.linalg.norm(A, axis=1, keepdims=True), eps)
      B_n = B / np.maximum(np.linalg.norm(B, axis=1, keepdims=True), eps)
      return [hl]A_n @ B_n.T[/hl]
  ```

## 7. Linear Algebra (`np.linalg`), `einsum` & BLAS Internals
### Multiplication Operators Comparison Matrix
- **Exact Differences Table**:
  | Operator / Call | 1D × 1D | 2D × 2D | 3D Batched `(B,M,K)` × `(B,K,N)` |
  | :--- | :--- | :--- | :--- |
  | **`a * b`** | Element-wise | Hadamard (element-wise) | Element-wise broadcast |
  | **`np.dot(a, b)`** | Inner scalar | Matrix product | **4D tensor `(B,M,B,N)` Trap!** |
  | **`a @ b` / `np.matmul`** | Inner scalar | Matrix product | **Batched `(B,M,N)`** (preferred!) |
  | **`np.outer(a, b)`** | `(len(a), len(b))` | Flattens inputs first! | Flattens inputs first! |
- **0D Scalar Trap**: `arr @ 2.0` raises **`ValueError`** (`matmul` forbids 0D scalars!), whereas `np.dot(arr, 2.0)` works
- **`np.einsum` (Einstein Summation)**: Expresses transpose (`'ij->ji'`), trace (`'ii->'`), **row-wise dot product** (`'ij,ij->i'`), and batch matmul (`'bij,bjk->bik'`) concisely — pass `optimize=True` to pick optimal contraction order
### Solvers, Decompositions & Conditioning
- **`np.linalg.solve(A, b)` vs `inv(A) @ b`**: **Never** invert a matrix just to solve $Ax = b$ — `solve` uses LU factorization directly and is both **faster and far more numerically stable**!
- **Key Decompositions**:
  - `lstsq`: Overdetermined least-squares fitting | `pinv`: Moore-Penrose pseudo-inverse (rank-deficient matrices)
  - **`eigh` vs `eig`**: Use **`eigh`** for symmetric/Hermitian matrices (covariance matrices) — faster and guarantees real eigenvalues!
  - **`svd` ($A = U \Sigma V^T$)**: Foundation for **PCA**, low-rank compression, and condition number $\kappa(A) = \sigma_{\max} / \sigma_{\min}$ (huge $\kappa$ = ill-conditioned!)
  - `cholesky`: Fast $L L^T$ decomposition for Symmetric Positive Definite (SPD) matrices
### BLAS / OpenMP Thread Oversubscription Trap
- When combining NumPy (OpenBLAS/MKL) with Python `multiprocessing`, each worker process spawns $N_{\text{cores}}$ BLAS threads $\rightarrow$ severe CPU thrashing! Set **`OMP_NUM_THREADS=1`** and **`OPENBLAS_NUM_THREADS=1`** before launching workers

## 8. Aggregations, Sorting, Searching & Stats Traps
### Axis Semantics & Top-$K$ in $O(N)$
- **`axis=0` vs `axis=1`**: `axis=0` collapses *rows* (outputs 1 value per column); `axis=1` collapses *columns* (outputs 1 value per row)
- **`argmax` / `argmin` + `unravel_index`**: Convert flat index of 2D max back to `(row, col)` via `np.unravel_index(a.argmax(), a.shape)`
- **$O(N)$ Top-$K$ Selection (`argpartition`)**:
  ```python
  import numpy as np

  scores = np.array([0.12, 0.91, 0.44, 0.87, 0.25, 0.95])
  k = 3
  # [KEY IDEA] argpartition uses O(N) Quickselect instead of O(N log N) full sort for Top-K retrieval:
  top_idx = [hl]np.argpartition(scores, -k)[-k:][/hl]  # Guard k == 0 in prod (-0: slices ALL items!)
  # Sort only the K winners descending in O(K log K):
  top_idx = top_idx[np.argsort(scores[top_idx])[::-1]]  # [5, 1, 3]
  ```
### Searching, Counting & Set Operations
- **`np.searchsorted(sorted_arr, vals)`**: Vectorized $O(\log N)$ binary search insertion points
- **`np.unique(..., return_counts=True)` vs `np.bincount`**: `bincount` is much faster ($O(N)$ direct indexing) for non-negative integer labels!
- **Utilities**: `np.clip(a, lo, hi)`, `np.cumsum`, `np.diff`, `np.isin`, `np.intersect1d`, `np.histogram`
### Classic Statistics Defaults Traps *(ML Interview Favorite!)*
- **`ddof` Mismatch**: **`np.var` / `np.std` default to `ddof=0`** (population divisor $N$), whereas **Pandas `.var()` / `.std()` defaults to `ddof=1`** (Bessel-corrected sample divisor $N - 1$)!
- **`np.cov(X)` Orientation Trap**: **`rowvar=True`** by default (assumes **rows = features**)! In ML (`X` has shape `(n_samples, n_features)`), always pass **`rowvar=False`**!

## 9. Random (`default_rng`), Scale & Ecosystem Interop
### Modern `Generator` API vs Legacy Seed
- **Always Prefer `rng = np.random.default_rng(42)`**: Uses **PCG64** (better statistical quality, isolated per-object state, thread-safe) over legacy global `np.random.seed(42)` (MT19937 mutating global state!)
- **Key Methods**: `rng.integers(low, high, size)`, `rng.normal(mu, sigma, size)`, `rng.choice(arr, size=k, replace=False)`, `rng.permutation` (returns copy) vs `rng.shuffle` (mutates in-place)
### Out-of-Core Memory & Safe Serialization
- **`np.memmap`**: Memory-maps multi-GB binary arrays directly from SSD so OS pages chunks in/out on demand without exhausting RAM
- **Formats & Security**: Save fast binary arrays via `.npy` (`np.save`) / `.npz` (`np.savez_compressed`); **keep `allow_pickle=False`** on untrusted files to prevent arbitrary code execution!
### Zero-Copy Interop & Ecosystem Matrix
- **Zero-Copy Bridges**: **DLPack (`__dlpack__`)** & Python Buffer Protocol (`memoryview`) share memory directly with **PyTorch (`torch.from_numpy`)**, **JAX**, and **CuPy**
- **When to Choose What**:
  | Library | Primary Strength | Hardware / Differentiable | Best Use Case |
  | :--- | :--- | :--- | :--- |
  | **NumPy** | Dense homogeneous arrays & linalg | CPU only, no autograd | Scientific math, preprocessing, custom ops |
  | **Pandas** | Labeled heterogeneous tables | CPU (built on NumPy/Arrow) | CSV/SQL joins, groupby, EDA, time series |
  | **PyTorch / JAX** | Tensor ops + **Autograd** | **GPU / TPU + autodiff** | Deep learning training & inference |

## 10. Top 10 Interview Traps Quick-Check
### Rapid-Fire Recall Sheet
- **1. Basic Slice vs Fancy/Boolean Indexing**: Basic slice = **View** (shared RAM); Fancy/Boolean = **Copy** — check with `np.shares_memory(a, b)`
- **2. `ravel()` vs `flatten()`**: `ravel()` returns a **View** when contiguous; `flatten()` **always** copies
- **3. `np.vectorize` Speed Myth**: Just a Python `for`-loop wrapper — **not** C-speed vectorization!
- **4. Duplicate Index `+=` Bug**: `a[[0, 0]] += 1` adds only once $\rightarrow$ use **`np.add.at(a, [0, 0], 1)`**
- **5. Square-Matrix Broadcasting Bug**: `X - X.mean(axis=1)` shifts across columns $\rightarrow$ use **`keepdims=True`**
- **6. `ddof` & `rowvar` Traps**: `np.std`/`var` default `ddof=0` (vs Pandas `ddof=1`); `np.cov` defaults `rowvar=True` (pass `rowvar=False` for ML features!)
- **7. `np.dot` vs `@` on 3D Arrays**: `np.dot` yields 4D contraction; **`@` (`matmul`)** performs batched matmul `(B, M, N)`
- **8. `solve` vs `inv`**: Use **`np.linalg.solve(A, b)`**, never `np.linalg.inv(A) @ b`
- **9. Top-$K$ Complexity**: **`np.argpartition`** runs in $O(N)$ vs `np.argsort` in $O(N \log N)$
- **10. `empty` & `arange` Traps**: `np.empty` holds garbage RAM; `np.arange` drifts on floats $\rightarrow$ use **`np.linspace`**
