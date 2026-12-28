---
markmap:
  colorFreezeLevel: 2
  initialExpandLevel: 2
  maxWidth: 360
---

# 🔬 Scikit-Learn & Classical ML Mastery

## 1. Estimator API, `Pipeline` & Data Leakage
### Core Scikit-Learn Interfaces
- **Estimator**: Any object implementing `.fit(X, y)` to learn parameters (stored with trailing underscores like `coef_`, `mean_`, `classes_`)
- **Transformer**: Implements `.transform(X)` and `.fit_transform(X)` (scalers, encoders, imputers, PCA)
- **Predictor**: Implements `.predict(X)`, plus `.predict_proba(X)` or `.decision_function(X)` (classifiers/regressors)
- **`clone()` & `get_params()` / `set_params()`**: Enables `GridSearchCV` to safely clone unfitted estimators across CV folds
### The #1 Leakage Trap: `fit_transform` on Test Data
- **Golden Rule**: Call `.fit()` / `.fit_transform()` **ONLY on training folds**; call `.transform()` **only** on validation/test sets! Calling `scaler.fit_transform(X_test)` leaks test distribution into predictions!
### Leak-Free `Pipeline` & `ColumnTransformer`
- **Production Pipeline Pattern**:
  ```python
  from sklearn.compose import ColumnTransformer
  from sklearn.impute import SimpleImputer
  from sklearn.pipeline import Pipeline
  from sklearn.preprocessing import StandardScaler, OneHotEncoder
  from sklearn.linear_model import LogisticRegression

  prep = ColumnTransformer([
      ("num", Pipeline([("imp", SimpleImputer(strategy="median")), ("sc", StandardScaler())]), num_cols),
      ("cat", Pipeline([("imp", SimpleImputer(strategy="most_frequent")),
                        ("ohe", OneHotEncoder(handle_unknown="ignore"))]), cat_cols),
  ])
  # [KEY IDEA] Wrapping prep + model in one Pipeline ensures CV fits scalers/encoders ONLY inside each train fold:
  pipe = [hl]Pipeline([("prep", prep), ("clf", LogisticRegression(max_iter=1000))][/hl])
  pipe.fit(X_train, y_train)
  ```
- **Modern Ergonomics**: Call `pipe.set_output(transform="pandas")` to preserve DataFrame column names; write custom transformers by subclassing `BaseEstimator` + `TransformerMixin` (or `FunctionTransformer`)

## 2. Feature Engineering, Scaling & Encoding
### Feature Scaling Matrix
- **Scaler Comparison Table**:
  | Scaler | Formula / Method | Outlier-Safe? | Best For |
  | :--- | :--- | :--- | :--- |
  | **`StandardScaler`** | $(x - \mu) / \sigma$ | No | Linear/Logistic, SVM, PCA, Neural Nets |
  | **`MinMaxScaler`** | $(x - x_{\min}) / (x_{\max} - x_{\min})$ | **No (crushed!)** | Bounded `[0, 1]` inputs, images |
  | **`RobustScaler`** | $(x - \text{median}) / \text{IQR}$ | **Yes** | Skewed / outlier-heavy numeric features |
  | **`PowerTransformer`** | Yeo-Johnson / Box-Cox | Helps normalize | Heavy-tailed skewed distributions |
- **Which Models Need Scaling?**:
  - **NEED Scaling**: Linear/Ridge/Lasso/Logistic, SVM, k-NN, PCA, K-Means, Neural Nets (distance/gradient-based!)
  - **Do NOT Need Scaling**: **Decision Trees, Random Forest, GBDT / XGBoost / LightGBM** (monotonic threshold splits are scale-invariant!)
### Categorical Encoding & Selection
- **`OneHotEncoder(handle_unknown="ignore", drop="first")`**: Prevents crashes on unseen test categories; `drop="first"` avoids the **dummy variable trap** in unregularized OLS
  - **Collision Trap**: With `drop="first"` + `handle_unknown="ignore"`, unseen test categories encode as **all zeros** (identical to the dropped category!) — omit `drop="first"` for L2-regularized models & trees!
- **`TfidfVectorizer` (Text Baselines)**: `ngram_range=(1, 2)`, `min_df`, `sublinear_tf=True` — **fit ONLY on `X_train`** to avoid leaking test IDF weights!
- **`OrdinalEncoder`**: Only for truly ordered categories (`low < med < high`) — never arbitrary city IDs!
- **`TargetEncoder` (sklearn 1.3+)**: Built-in **cross-fitted smoothed target encoding** for high-cardinality categories (prevents target leakage inside `Pipeline`!)
- **Imputation & Selection**: `SimpleImputer(add_indicator=True)` (preserves missingness signal!), `KNNImputer`, `VarianceThreshold`, `SelectKBest`, `RFE`, **L1 Lasso**

## 3. Linear Models, Regularization & Logistic Regression
### OLS Linear Regression & Multicollinearity
- **Closed-Form Normal Equation**: $\hat{\beta} = (X^T X)^{-1} X^T y$ (used by `LinearRegression` via SVD for numerical stability) vs `SGDRegressor` (scales to millions of rows!)
- **Multicollinearity**: Highly correlated features inflate coefficient variance (check **VIF** — fix with **Ridge**, PCA, or dropping redundant features)
### L1 (Lasso) vs L2 (Ridge) vs ElasticNet
- **Regularization Comparison Matrix**:
  | Property | Ridge ($L_2$) | Lasso ($L_1$) | ElasticNet ($L_1 + L_2$) |
  | :--- | :--- | :--- | :--- |
  | **Penalty Term** | $\alpha \sum \beta_j^2$ | $\alpha \sum |\beta_j|$ | $\alpha \left(r\sum|\beta_j| + \frac{1-r}{2}\sum\beta_j^2\right)$ |
  | **Geometry** | Smooth circle/sphere | Diamond (sharp corners!) | Rounded diamond |
  | **Feature Selection** | Shrinks toward 0 (keeps all) | **Exact `0` sparsity!** | Sparsity + groups correlated vars |
  | **Correlated Features** | Shares weights evenly | Picks 1 arbitrarily | Keeps correlated group together |
### Logistic Regression Internals & Traps
- **Sigmoid + Binary Cross-Entropy (Log-Loss)**: $\mathcal{L} = -\frac{1}{N}\sum [y_i \log p_i + (1-y_i)\log(1-p_i)]$
- **Inverse `C` Regularization Trap**: `C = 1 / α` — **smaller `C` = *STRONGER* regularization!** (Opposite of `alpha` in Ridge/Lasso!)
- **Solvers**: `lbfgs` (default L2/none), `saga` (required for L1/ElasticNet on large datasets); increase `max_iter` if `ConvergenceWarning` fires (usually means **forgot to scale `X`**!)

## 4. Decision Trees, Ensembles & Gradient Boosting
### Decision Trees (Impurity & Pruning)
- **Classification Split Criteria**:
  - **Gini Impurity**: $G = 1 - \sum p_k^2$ (default, slightly faster — no logs!)
  - **Entropy**: $H = -\sum p_k \log_2 p_k$ (Information Gain)
- **Regression**: Squared Error (MSE) or Absolute Error (MAE)
- **Overfitting Controls**: `max_depth`, `min_samples_leaf`, `max_features`, and minimal cost-complexity post-pruning **`ccp_alpha`**
### Bagging (Random Forest) vs Boosting (GBDT)
- **Bias-Variance Decomposition**: $\text{Expected Error} = \text{Bias}^2 + \text{Variance} + \sigma^2_{\text{noise}}$ (Bagging targets **Variance**; Boosting targets **Bias**!)
- **Ensemble Comparison Matrix**:
  | Dimension | Bagging (Random Forest) | Boosting (GBDT / HistGBDT) |
  | :--- | :--- | :--- |
  | **Tree Training** | **Parallel** (independent bootstrap samples) | **Sequential** (fits residual errors of prior trees) |
  | **Base Trees** | Deep, low-bias, high-variance trees | Shallow, weak learners (`max_depth=3–6`) |
  | **Primary Effect** | Reduces **Variance** (prevents overfitting) | Reduces **Bias** (boosts accuracy!) |
  | **Overfitting Risk** | Adding more trees rarely overfits | Too many trees / high `lr` overfits! |
  | **Extra Trick** | Free **OOB (`oob_score=True`)** validation | Needs early stopping + learning rate tuning |
- **Feature Subsampling (`max_features="sqrt"`)**: Decorrelates Random Forest trees so one dominant feature doesn't make every tree look identical!
- **`HistGradientBoosting` vs XGBoost / LightGBM / CatBoost**: Histogram binning (255 bins = huge speedup!), **native `NaN` & categorical support**, leaf-wise (LightGBM) vs depth-wise (XGBoost) vs symmetric oblivious trees (CatBoost)
### MDI (`feature_importances_`) Bias Trap
- Default tree `feature_importances_` (**Mean Decrease in Impurity**) is **heavily biased toward high-cardinality continuous/ID features** and computed on *training* data!
- **Fix — `permutation_importance` on Validation Set**:
  ```python
  from sklearn.inspection import permutation_importance

  # [KEY IDEA] Measure real validation metric drop after shuffling each feature — fixes MDI cardinality bias:
  result = [hl]permutation_importance(pipe, X_val, y_val, n_repeats=10, scoring="roc_auc", random_state=42)[/hl]
  importances = result.importances_mean
  ```

## 5. Distance, Kernel & Probabilistic Models
### k-Nearest Neighbors (k-NN)
- **Non-Parametric Lazy Learner**: Zero training time, $O(N \cdot d)$ inference (mitigated partially by `KDTree` / `BallTree`, which break down in high dimensions!)
- **Bias-Variance & Curse of Dimensionality**: Small `k` = noisy overfit; large `k` = smooth underfit. Above ~20–50 dims, Euclidean distances concentrate and lose contrast!
### Support Vector Machines (`SVC` / `LinearSVC`)
- **Maximum Margin & Support Vectors**: Decision boundary depends *only* on boundary **Support Vectors** (points inside/on margin)
- **Soft Margin `C` vs RBF Kernel `gamma`**:
  - High **`C`** = strict penalty on misclassifications $\rightarrow$ hard margin / **overfit**
  - High **`gamma`** = narrow Gaussian influence radius $\rightarrow$ tight wiggly islands / **overfit**
- **Scaling Wall**: Kernel `SVC` scales $O(n^2)$–$O(n^3)$ — use **`LinearSVC`**, `SGDClassifier`, or tree models past ~50k rows!
- **`probability=True` Trap**: `SVC` disables `predict_proba()` by default; enabling `probability=True` runs internal **5-fold Platt scaling** (much slower `fit()`!)
### Naive Bayes Classifiers
- Assumes **conditional independence** of features given class (works surprisingly well for text spam/sentiment!)
- **`GaussianNB`** (continuous) | **`MultinomialNB`** (word counts + Laplace smoothing **`alpha`**) | **`ComplementNB`** (strong on imbalanced text!)

## 6. Unsupervised Learning: Clustering, PCA & Anomalies
### Clustering Algorithms Comparison
- **K-Means**: Lloyd's algorithm + **`k-means++`** smart initialization; fast $O(nkd)$, **scale-sensitive**, assumes **spherical equal-variance clusters** — choose `k` via Elbow / **Silhouette Score** ($[-1, 1]$) or use `MiniBatchKMeans`
- **DBSCAN**: Density-based (`eps`, `min_samples`), discovers **arbitrary non-convex shapes**, labels outliers as **`-1`**, needs **no predefined `k`** — struggles when cluster densities vary widely!
- **Agglomerative (Hierarchical)**: Builds dendrogram tree (`ward`, `complete`, `single` linkage)
### Dimensionality Reduction (PCA vs t-SNE / UMAP)
- **PCA**: **Must apply `StandardScaler` first!** (Otherwise high-variance dollar features dominate PC1!); orthogonal linear projections via SVD; inspect `pca.explained_variance_ratio_.cumsum()`
- **t-SNE / UMAP**: Non-linear local-neighborhood visualization tools — **NEVER feed t-SNE output into downstream classifiers** (does not preserve global distances or provide stable `.transform()`!)
### Anomaly Detection
- **`IsolationForest`** (anomalies are isolated in fewer random splits — fast & scalable!), **`LocalOutlierFactor`** (density ratio vs neighbors), **`OneClassSVM`**

## 7. Cross-Validation Splitters & Leakage Checklist
### CV Splitter Selection Matrix
- **Exact Splitter Table**:
  | Splitter | Preserves / Enforces | Use Case |
  | :--- | :--- | :--- |
  | **`KFold`** | Random equal folds | IID regression / balanced tabular data |
  | **`StratifiedKFold`** | **Exact class proportions** | **Classification (especially imbalanced!)** |
  | **`GroupKFold` / `StratifiedGroupKFold`** | **No group spans train & val** | Multiple rows per `user_id` / `patient_id` |
  | **`TimeSeriesSplit`** | **Strict past $\rightarrow$ future order** | Stock, demand, churn, forecasting |
### Nested CV & Data Leakage Checklist
- **Nested CV**: Inner CV tunes hyperparameters; outer CV measures **true unbiased generalization** (avoids overfitting validation score during search!)
- **Top 5 Silent Leakage Traps**:
  - 1. Scaling / imputing / PCA **before** `train_test_split`
  - 2. **Target encoding** before splitting folds
  - 3. **SMOTE oversampling before CV split** (synthetic clones of training rows appear in validation fold!)
  - 4. Duplicate rows / same user appearing across train & test
  - 5. Using future timestamp features not available at inference time

## 8. Evaluation Metrics, Thresholding & Imbalanced Data
### Classification Metrics (With Formulas)
- **Accuracy Paradox**: A dumb model predicting `"not fraud"` always gets **99% accuracy** on 1% fraud!
- **Precision vs Recall vs $F_1$**:
  - $\text{Precision} = \frac{TP}{TP + FP}$ (costly false alarms: spam filter, legal flags)
  - $\text{Recall} = \frac{TP}{TP + FN}$ (costly misses: cancer screening, fraud!)
  - $F_1 = \frac{2 \cdot P \cdot R}{P + R}$ | $F_\beta = (1 + \beta^2) \frac{P \cdot R}{\beta^2 P + R}$ ($\beta > 1$ favors Recall)
- **Threshold-Independent & Calibration Metrics**:
  - **ROC-AUC** (ranking quality across thresholds) vs **PR-AUC (`average_precision_score`)** (**always prefer PR-AUC** on heavily imbalanced data!)
  - **Log-Loss** & **Brier Score** (measures whether predicted probabilities are truly calibrated!)
### Regression Metrics
- **MAE** ($L_1$, robust to outliers) vs **MSE / RMSE** ($L_2$, penalizes large errors heavily)
- **$R^2$ Trap**: $R^2 = 1 - \frac{SS_{\text{res}}}{SS_{\text{tot}}}$ **can be NEGATIVE** on test data when a model performs worse than predicting the constant mean! Use **Adjusted $R^2$** when comparing models with different feature counts
- **MAPE Trap**: Explodes to $\infty$ when true target $y_i = 0$!
### Imbalanced Data, Threshold Tuning & Calibration
- **Class Weighting & Resampling**: Try `class_weight="balanced"` and threshold tuning **before** SMOTE; if using SMOTE, wrap inside **`imblearn.pipeline.Pipeline`** so resampling runs **ONLY on training folds**!
- **Optimal Threshold Tuning (`precision_recall_curve` / `TunedThresholdClassifierCV`)**:
  ```python
  import numpy as np
  from sklearn.metrics import precision_recall_curve

  probs = pipe.predict_proba(X_val)[:, 1]
  prec, rec, thresh = precision_recall_curve(y_val, probs)
  # [KEY IDEA] Pick threshold maximizing F1 instead of defaulting blindly to 0.5 on imbalanced classes:
  f1 = 2 * prec[:-1] * rec[:-1] / np.maximum(prec[:-1] + rec[:-1], 1e-12)
  best_thresh = [hl]thresh[np.argmax(f1)][/hl]
  ```
- **Probability Calibration (`CalibratedClassifierCV`)**: Trees/SVMs push uncalibrated probabilities — calibrate via **Platt Scaling (`method="sigmoid"`)** on small data or **Isotonic Regression (`method="isotonic"`)** on larger data (avoid isotonic on < 1k samples: overfits!)

## 9. Hyperparameter Tuning & Production Serving
### Search Strategy Comparison Matrix
- **Tuning Table**:
  | Method | Strategy | Best For | Trade-Off |
  | :--- | :--- | :--- | :--- |
  | **`GridSearchCV`** | Exhaustive Cartesian grid | Tiny 2–3 param grids | Exponential explosion |
  | **`RandomizedSearchCV`** | Random sampling (`scipy.stats`) | **Strong default baseline** | Doesn't learn from past trials |
  | **`HalvingRandomSearchCV`** | Successive halving (drops losers early!) | Fast large-data tuning | Approximate budget cutoffs |
  | **Optuna (Bayesian / TPE)** | Surrogate-guided sequential search | Complex ML pipelines + pruning | Extra dependency |
- **Search Config Traps**:
  - **Double-Underscore `Pipeline` Syntax**: Tune nested steps with `param_grid = {"prep__num__imp__strategy": ["mean", "median"], "clf__C": [0.1, 1, 10]}`
  - **Negated Error Scorers**: Sklearn always **maximizes** scores, so error metrics use negative names (`"neg_root_mean_squared_error"`, `"neg_log_loss"`)!
### Serialization, Security & Performance Traps
- **Persistence**: `joblib.dump` / `load` is faster than `pickle` for NumPy-heavy models, **but BOTH carry arbitrary code execution (RCE) risk & sklearn version brittleness** — use **`ONNX` (`skl2onnx`)** for safe, cross-language low-latency serving!
- **Sparse RAM Trap**: Keep `OneHotEncoder(sparse_output=True)` (sklearn 1.2+ renamed `sparse` $\rightarrow$ `sparse_output`) — calling `.toarray()` on 100k categories blows up RAM!
- **Parallelism Trap**: Combining `n_jobs=-1` in `GridSearchCV` with multi-threaded OpenBLAS/OMP causes thread thrashing — set `OMP_NUM_THREADS=1`!

## 10. Top 10 Interview Traps Quick-Check
### Rapid-Fire Recall Sheet
- **1. `fit_transform` on Test / Scaling Before Split**: Causes silent data leakage — wrap everything inside **`Pipeline` + `ColumnTransformer`**!
- **2. `C` vs `alpha`**: In Logistic Regression & SVM, **smaller `C` = stronger regularization** (`C = 1/α`); opposite of Ridge/Lasso `alpha`!
- **3. L1 vs L2**: L1 (Lasso) gives **exact zero sparsity** (diamond corners); L2 (Ridge) shrinks correlated features together
- **4. Scaling Rules**: Linear/SVM/k-NN/PCA/K-Means **MUST scale**; **Trees/RF/GBDT do NOT need scaling**
- **5. MDI Bias vs Permutation Importance**: Tree `feature_importances_` favors high-cardinality features; use **`permutation_importance`** on val set
- **6. SMOTE Leakage**: Always put SMOTE inside **`imblearn.pipeline.Pipeline`**, **never** before `train_test_split` / CV!
- **7. CV Splitter Choice**: Use `StratifiedKFold` (imbalanced), `GroupKFold` (user/patient IDs), `TimeSeriesSplit` (time order)
- **8. ROC-AUC vs PR-AUC & Negative $R^2$**: Prefer **PR-AUC** on rare positives; $R^2 < 0$ means worse than predicting the mean
- **9. Calibration & Thresholding**: Tune threshold (`TunedThresholdClassifierCV` / `precision_recall_curve`) instead of defaulting to `0.5`
- **10. `pickle` RCE vs `ONNX`**: Never unpickle untrusted models; export **`ONNX`** for portable low-latency production serving
