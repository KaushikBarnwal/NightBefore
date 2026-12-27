---
markmap:
  colorFreezeLevel: 2
  initialExpandLevel: 2
  maxWidth: 360
---

# 📊 Matplotlib & Seaborn Visualization Mastery

## 1. Matplotlib Architecture & Object Hierarchy
### The 4-Layer Object Hierarchy
- **`Figure`**: The entire canvas / window containing 1 or more plots, suptitle, and figure-level legends
- **`Axes`**: A **single plotting area** (data region, ticks, labels, title) — *NOT* the plural of `Axis`!
- **`Axis`**: The X or Y number-line object (`xaxis`, `yaxis`) controlling scale, ticks, formatters, and limits
- **`Artist`**: Base class for **every visible element** drawn on canvas (lines, text, spines, patches, legends)
### OO API vs Pyplot State Machine
- **Comparison Matrix**:
  | Dimension | Object-Oriented API (`fig, ax`) | Pyplot State Machine (`plt.*`) |
  | :--- | :--- | :--- |
  | **State Handling** | Explicit target `Axes` reference | Implicit global "current figure/axes" |
  | **Multi-Plot Safety** | Clean & deterministic | Fragile — easy to draw on wrong subplot |
  | **Reusable Functions** | Pass `ax=None` cleanly | Leaks global state across calls |
  | **Production Verdict** | **Mandatory standard** | Quick 1-line notebook sketches only |
### Backends & Headless Server Trap
- **Interactive Backends** (`QtAgg`, `TkAgg`, `MacOSX`) vs **Non-Interactive** (`Agg` for PNG raster, `SVG`, `PDF`)
- **Docker / FastAPI Crash Trap**: Generating charts on a headless Linux server fails with GUI errors unless `matplotlib.use("Agg")` is called **before** importing `matplotlib.pyplot`!
- **Thread-Safety Trap (`pyplot` in APIs)**: `pyplot` keeps global mutable state and is **NOT thread-safe** — inside multi-threaded web servers, instantiate **`Figure()` + `FigureCanvasAgg(fig)`** directly instead of `plt.subplots()`!

## 2. Chart Selection Science *(Top Analyst / DS Question!)*
### Chart Selection Matrix
- **Goal-to-Chart Table**:
  | Analytical Goal | Best Chart Choice | Avoid / Trap |
  | :--- | :--- | :--- |
  | **1D Distribution** | Histogram, KDE, Box/Violin, **ECDF** | Pie chart or raw bar chart |
  | **2D Relationship** | Scatter, Hexbin (dense), `regplot` | Line plot on unordered X |
  | **Category Comparison** | **Horizontal Bar (`barh`)**, Lollipop | **Pie chart (> 3–4 slices)** — humans judge angles poorly! |
  | **Time Series Trend** | Line plot, Area, Rolling + CI band | Unordered bar chart |
  | **Part-to-Whole** | 100% Stacked Bar, Treemap | 3D Pie / exploded wedges |
### Misleading Visualization Traps
- **Zero-Baseline Rule (Bar Charts)**: Bar length encodes magnitude — **never truncate the Y-axis on bar charts**! (Line charts may zoom cautiously when labeled clearly)
- **Dual Y-Axes (`ax.twinx()`)**: Easy to manufacture fake visual correlations by tweaking scale limits — prefer two stacked subplots sharing X (`sharex=True`)!
- **Simpson's Paradox**: Aggregate scatter trend reverses completely once colored/faceted by subgroup (`hue=` / `col=`)!

## 3. Matplotlib Core Plots & Layout Mastery
### Core Plot Types & Subtle Gotchas
- **`ax.plot()` vs `ax.scatter()`**: `plot(x, y, "o")` is **far faster** than `scatter(x, y)` when all points share uniform size & color!
- **`ax.hist(..., density=True)` Trap**: `density=True` normalizes so the **total AREA sums to 1** ($\sum h_i \cdot w_i = 1$) — individual bar heights **can exceed `1.0`** when bin width $< 1$!
- **`imshow()` vs `pcolormesh()`**: `imshow` assumes uniform regular grids (images/heatmaps, origin top-left by default!); `pcolormesh` handles irregular non-uniform coordinate grids
  - **OpenCV BGR Trap**: `cv2.imread()` returns **BGR** while `ax.imshow()` expects **RGB** — swap via `img[:, :, ::-1]` or `cv2.cvtColor(..., cv2.COLOR_BGR2RGB)`!
- **Log Scales (`symlog`)**: Use `ax.set_yscale("log")` for skewed/power-law data (revenue, latency); values $\le 0$ disappear on pure `log` — use **`symlog`** when zeros/negatives exist!
- **Uncertainty & Intervals**: `ax.errorbar`, `ax.fill_between(x, low, high, alpha=0.2)`, and **`ax.bar_label(bars)`** (built-in direct bar labels!)
### Multi-Panel Layouts (`GridSpec` & `subplot_mosaic`)
- **Modern `subplot_mosaic` + `layout="constrained"`**:
  ```python
  import matplotlib.pyplot as plt

  # [KEY IDEA] subplot_mosaic maps string keys to unequal grid spans declaratively; constrained layout avoids overlaps:
  fig, axes = [hl]plt.subplot_mosaic([["top", "top"], ["left", "right"]], figsize=(8, 5), layout="constrained")[/hl]
  axes["top"].plot([1, 2, 3], [2, 5, 3])
  axes["left"].hist(x_data, bins="fd")
  axes["right"].scatter(x_data, y_data, alpha=0.6)
  ```
- **`layout="constrained"` vs `tight_layout()`**: `constrained` properly handles colorbars, suptitles, and outside legends where legacy `tight_layout()` clips!

## 4. Seaborn Architecture: Figure-Level vs Axes-Level *(Classic Trap!)*
### Figure-Level vs Axes-Level Matrix
- **Exact Behavioral Table**:
  | Feature | Figure-Level (`relplot`, `displot`, `catplot`, `lmplot`) | Axes-Level (`scatterplot`, `histplot`, `boxplot`, `heatmap`) |
  | :--- | :--- | :--- |
  | **Returns** | `FacetGrid` / `PairGrid` | `matplotlib.axes.Axes` |
  | **Accepts `ax=`?** | **No (ignores/errors on `ax=`)** | **Yes** (embeds inside `plt.subplots()`) |
  | **Multi-Facet (`col=`, `row=`)** | **Built-in** | No (single subplot only) |
  | **Legend Placement** | Automatically placed **outside** | Inside plot by default |
### Tidy Data & Statistical Estimation
- **Tidy Long-Form Data**: One row per observation, one column per variable (`pd.melt()`) — unlocks Seaborn's `hue=`, `style=`, `size=`, `col=`, `row=` mapping automatically!
- **Automatic Bootstrapped CI**: `lineplot` / `barplot` compute mean + **95% bootstrapped confidence interval** by default
  - **Seaborn 0.12+ Breaking Change**: Legacy `ci=95` / `ci="sd"` was replaced by **`errorbar=("ci", 95)`**, **`errorbar="sd"`**, or **`errorbar=None`**!
### Modern `seaborn.objects` API
- Declarative grammar-of-graphics interface: `so.Plot(df, x="cat", y="val", color="grp").add(so.Bar(), so.Agg("mean"), so.Dodge())`

## 5. Statistical Distributions & Plot Internals
### Histogram Binning & KDE Traps
- **Freedman–Diaconis Bin Rule (`bins="fd"`)**: $h = 2 \cdot \frac{\text{IQR}}{n^{1/3}}$ — adapts cleanly to skewness & outliers (beats arbitrary fixed `bins=10`!)
- **KDE (`kdeplot`) Bias-Variance & Boundary Trap**:
  - Smooths points with Gaussian kernels; **`bw_adjust`** controls smoothness (low = spiky overfit, high = hides bimodality!)
  - **Boundary Leakage Trap**: KDE spills probability mass **below `0`** for strictly non-negative data (revenue, age, counts) — set **`cut=0`** (or transform via log)!
### Boxplot Exact Math & Hidden Distributions
- **Exact Quartiles & Whiskers**:
  - Box spans $[Q_1, Q_3]$ with line at median ($Q_2$); $\text{IQR} = Q_3 - Q_1$
  - **Classic Whisker Trap**: Whiskers extend to the **most extreme *actual* data point** inside $[Q_1 - 1.5\cdot\text{IQR},\; Q_3 + 1.5\cdot\text{IQR}]$ — **NOT** literally to $Q_3 + 1.5\cdot\text{IQR}$!
- **Anscombe's Quartet / Datasaurus Dozen Lesson**: Identical summary stats (and boxplots!) can hide bimodal or circular clusters — layer **`stripplot` / `swarmplot`** or switch to **`violinplot` / `ecdfplot`**!
### Distribution Trio (Zero-Bias Check)
- **Histogram + Clipped KDE + ECDF**:
  ```python
  import seaborn as sns
  import matplotlib.pyplot as plt

  fig, axes = plt.subplots(1, 3, figsize=(11, 3.5), layout="constrained")
  sns.histplot(data, bins="fd", [hl]stat="density"[/hl], ax=axes[0])
  # [KEY IDEA] cut=0 prevents KDE from leaking fake probability mass below valid min/max bounds:
  sns.kdeplot(data, [hl]cut=0, bw_adjust=0.8[/hl], fill=True, ax=axes[1])
  # Note: When plotting imbalanced hue= groups, pass common_norm=False so each group normalizes independently!
  # ECDF has ZERO binning or bandwidth hyperparameters:
  sns.ecdfplot(data, ax=axes[2])
  ```

## 6. Multivariate, Correlation & ML Evaluation Plots
### Correlation Heatmap Best Practices
- **Masked Upper-Triangle Heatmap (`center=0`)**:
  ```python
  import numpy as np
  import seaborn as sns

  corr = df.corr(method="spearman", numeric_only=True)
  # [KEY IDEA] Mask duplicate upper triangle (k=0 hides diagonal 1.0s too) and anchor diverging colormap symmetrically at 0:
  mask = [hl]np.triu(np.ones_like(corr, dtype=bool))[/hl]
  sns.heatmap(corr, mask=mask, annot=True, fmt=".2f", cmap="coolwarm", [hl]vmin=-1, vmax=1, center=0[/hl])
  ```
- **Pearson vs Spearman**: Use **Pearson** for linear relationships; **Spearman** for monotonic / skewed / outlier-heavy features
- **`pairplot(corner=True)`** (halves redundant plots!) and **`jointplot(kind="hex"|"kde"|"reg")`**
### Core ML Interview Diagnostic Plots
- **Confusion Matrix**: Inspect both raw counts and **row-normalized** (shows per-class **Recall** directly!)
- **ROC Curve vs Precision-Recall (PR) Curve**: Under severe class imbalance (e.g., 1% fraud), **ROC looks misleadingly optimistic** because huge True Negatives suppress FPR — always plot **PR Curve**!
- **Learning Curves**: Both train & val errors stuck high = **High Bias (Underfitting)**; wide gap = **High Variance (Overfitting)**
- **Residual Plot (`pred` vs `y - pred`)**: Should look like random noise around `0`; funnel/cone shape reveals **heteroscedasticity** (non-constant variance!)

## 7. Color Theory, Accessibility & Storytelling
### Color Palette Selection Matrix
- **Exact Palette Table**:
  | Palette Type | Examples | Use Case |
  | :--- | :--- | :--- |
  | **Sequential** | `viridis`, `magma`, `mako` | Ordered low $\rightarrow$ high values (counts, density) |
  | **Diverging** | `coolwarm`, `RdBu_r`, `vlag` | Deviations around a midpoint (`0`, correlation) |
  | **Qualitative** | `tab10`, `colorblind`, `Set2` | Unordered nominal categories |
### Accessibility & Data-Ink Ratio
- **Why `jet` / `rainbow` Is Broken**: Not perceptually uniform (creates fake brightness edges), collapses into confusing grays when printed, and fails for colorblind readers!
- **Colorblind Safety (~8% of males)**: Avoid red-vs-green pairings; use **`colorblind` palette** + redundant encoding (`style=` marker/dash pattern + direct end labels)
- **Tufte's Data-Ink Ratio**: Drop chartjunk via **`sns.despine()`**, fade gridlines (`alpha=0.25`), color **1 hero series** in accent cyan/coral and mute comparison series in gray!

## 8. Formatting, Annotations & Production Export
### Polish & Tick Formatting
- **`FuncFormatter` + `despine()` Pattern**:
  ```python
  import matplotlib.ticker as mticker
  import seaborn as sns

  ax.yaxis.set_major_formatter([hl]mticker.FuncFormatter(lambda v, _: f"${v/1e6:.1f}M")[/hl])
  ax.axhline(target, color="#facc15", linestyle="--", label="Target")
  ax.annotate("Peak Launch", xy=(x_pk, y_pk), xytext=(x_pk + 1, y_pk * 1.1),
              arrowprops=dict(arrowstyle="->", color="#94a3b8"))
  [hl]sns.despine(ax=ax)[/hl]  # Remove top & right borders to raise data-ink ratio
  ```
### Raster vs Vector & Production Memory Leak Fix
- **PNG (`dpi=300`)** for slides/web & dense heatmaps | **SVG / PDF** for crisp vector papers (set **`rasterized=True`** on 100k-point scatter layers inside PDFs so files stay small!)
- **Headless Server / Loop Export Pattern**:
  ```python
  import matplotlib
  matplotlib.[hl]use("Agg")[/hl]  # Set BEFORE importing pyplot on headless servers!
  import matplotlib.pyplot as plt

  fig, ax = plt.subplots(figsize=(6, 4), layout="constrained")
  ax.plot(x, y)
  fig.savefig("report.png", dpi=200, [hl]bbox_inches="tight"[/hl])
  # [KEY IDEA] Always close figures in loops/APIs — otherwise Matplotlib retains them in RAM until OOM crash:
  [hl]plt.close(fig)[/hl]
  ```

## 9. Performance at Scale & Python Viz Ecosystem
### Handling Overplotting (100k–10M+ Points)
- Lower `alpha` (`0.05–0.2`), **`ax.hexbin()`** / `ax.hist2d()`, stratified sampling, or **Datashader** (rasterizes billions of points server-side into pixel density bins!)
### Python Visualization Library Matrix
- **Comparison Table**:
  | Library | Paradigm | Interactive? | Best Use Case |
  | :--- | :--- | :--- | :--- |
  | **Matplotlib** | Low-level OO canvas | Static (basic zoom) | Total pixel control, publications, custom layouts |
  | **Seaborn** | High-level statistical API | Static (built on MPL) | Fast EDA, distributions, heatmaps, faceted CIs |
  | **Plotly** | Web / JS (D3) JSON specs | **Yes (hover/zoom)** | Dashboards, stakeholder decks, Streamlit/Dash |
  | **Altair / Bokeh** | Vega-Lite / streaming | **Yes** | Concise declarative grammar / live telemetry |

## 10. Top 10 Interview Traps Quick-Check
### Rapid-Fire Recall Sheet
- **1. `Figure` vs `Axes` vs `Axis`**: `Axes` = 1 plot region (NOT plural of `Axis`!); prefer OO `fig, ax` over global `plt.*`
- **2. Figure-Level vs Axes-Level**: `relplot`/`displot`/`catplot` return `FacetGrid` and **ignore `ax=`**
- **3. Boxplot Whisker Rule**: Ends at the **extreme *actual* data point** within $1.5 \times \text{IQR}$ — not literally $Q_3 + 1.5\cdot\text{IQR}$!
- **4. `hist(..., density=True)`**: Total **area** sums to `1` — individual bar heights can exceed `1.0`!
- **5. KDE Bias & Boundary**: `bw_adjust` trades noise vs smoothing; **`cut=0`** stops leakage below `0`
- **6. `jet` Rainbow vs `viridis`**: `jet` creates false edges and breaks colorblindness; use perceptually uniform **`viridis`**
- **7. Bar Truncation & `twinx()`**: Always start bar Y-axis at `0`; avoid dual-axis fake correlations
- **8. Seaborn 0.12+ `errorbar=`**: `ci=` is deprecated — use **`errorbar=("ci", 95)`** or `"sd"` / `None`
- **9. Headless `Agg` & `plt.close(fig)`**: Set `Agg` before `pyplot` on servers; close every `fig` to stop RAM leaks
- **10. ROC vs PR Curve**: Use **PR Curve** on imbalanced classes (fraud/churn) where ROC hides false positives
