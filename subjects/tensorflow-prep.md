---
markmap:
  colorFreezeLevel: 2
  initialExpandLevel: 2
  maxWidth: 360
---

# 🧠 TensorFlow 2.x & Keras 3 Internals

## 1. Core Tensors, Execution Model & `@tf.function`
### `tf.Tensor` vs `tf.Variable` vs NumPy
- **`tf.Tensor` (Immutable)**: Multi-dimensional typed array; operations return new tensors (safe for autodiff graph tracking)
- **`tf.Variable` (Mutable)**: Stateful buffer holding trainable weights (`w.assign(...)`, `w.assign_add(...)`); **NOT** automatically replaced during ops
- **Device Placement & Dtype Traps**: NumPy defaults to **`float64`**, TensorFlow defaults to **`float32`** (GPU-friendly); CPU NumPy arrays can share memory with TF tensors, whereas GPU tensors require explicit copy (`.numpy()` pulls GPU $\rightarrow$ CPU!)
- **Specialized Tensor Types**: **`tf.RaggedTensor`** (variable-length sequences/text without wasting padding!) vs **`tf.SparseTensor`** (high-dim RecSys / one-hot embeddings) vs dense `tf.Tensor`
### Eager Execution vs Graph Mode (`@tf.function` / AutoGraph)
- **Eager (Default in TF 2.x)**: Python runs ops immediately (great for debugging, slower due to Python dispatch overhead)
- **Graph Mode (`@tf.function`)**: AutoGraph traces Python into a static `tf.Graph` $\rightarrow$ enables **kernel fusion, XLA, parallelism & deployment serialization (`SavedModel`)**
### Retracing & Python Side-Effect Traps *(Top TF Interview Question!)*
- **Classic Retracing Performance Bug**:
  ```python
  # [KEY IDEA] Without input_signature, EVERY new shape or Python scalar creates a brand-new graph trace!
  [hl]@tf.function(input_signature=[tf.TensorSpec(shape=[None, 128], dtype=tf.float32)])[/hl]
  def forward(x):
      tf.print("Runs every step")     # In-graph op! Executes every call
      print("Runs ONLY at trace!")    # Python side-effect! Skipped on subsequent calls
      return x * 2.0
  ```
- **Why Python Lists/Counters Break**: `my_list.append(x)` inside `@tf.function` only fires during tracing — use `tf.TensorArray` or `tf.Variable` for in-graph state, and pass `tf.constant(3)` (not raw Python `3`) to avoid duplicate traces!
- **Static vs Dynamic Shape Trap**: Inside `@tf.function`, `x.shape[0]` is **static trace-time** (can be `None`!) — use **`tf.shape(x)[0]`** for dynamic runtime shapes!

## 2. Automatic Differentiation (`tf.GradientTape`)
### Reverse-Mode Autodiff & Tape Lifecycle
- **Why Reverse-Mode**: Computes gradients of **1 scalar loss** w.r.t. **millions of parameters** in **1 backward pass** (forward-mode scales with parameter count!)
- **Default Behavior**: Automatically watches **trainable `tf.Variable`s**; ignores raw `tf.Tensor` constants unless you call **`tape.watch(x)`**
### Custom Training Loop & Critical Tape Traps
- **Canonical `@tf.function` Step**:
  ```python
  @tf.function
  def train_step(x, y, model, loss_fn, optimizer):
      with tf.GradientTape() as tape:
          logits = model(x, training=True)
          loss = loss_fn(y, logits)
      # [KEY IDEA] Tape is SINGLE-USE: resources free immediately after .gradient() unless persistent=True!
      [hl]grads = tape.gradient(loss, model.trainable_variables)[/hl]
      optimizer.apply_gradients(zip(grads, model.trainable_variables))
      return loss
  ```
- **More Tape Traps**:
  - **`persistent=True`**: Required if calling `tape.gradient()` multiple times (always `del tape` afterwards to prevent memory leaks!)
  - **`tf.stop_gradient(t)`**: Freezes gradient flow (used for target networks, detached baselines, stop-grad SSL like SimSiam)
  - **Higher-Order Gradients**: Nest two `with tf.GradientTape()` blocks (e.g., WGAN-GP gradient penalty, MAML meta-learning)
  - **Disconnected Graph**: Calling `.numpy()` or non-TF Python ops inside the tape returns `None` gradients!

## 3. Keras 3 APIs & Model Lifecycle
### Sequential vs Functional vs Subclassing Matrix
- **Exact Trade-offs Table**:
  | API | Topology | Serialization / Export | Best Use Case |
  | :--- | :--- | :--- | :--- |
  | **`Sequential`** | Linear stack only | Full static graph + `.keras` | Simple MLPs / starter CNNs |
  | **Functional API** | **DAG (multi-in/out, skip, shared)** | **Full graph + shape validation** | **90% of production models (ResNet, BERT)** |
  | **Subclassing (`Model`)** | Arbitrary Python loops/if | Requires `call()` code / input signature | Custom research, RNN/dynamic routing |
### Keras 3 Multi-Backend & Custom Layers
- **Keras 3 Architecture**: Single API running on **`KERAS_BACKEND=tensorflow | jax | torch`** — use `keras.ops.*` in custom layers for backend portability!
- **Custom Layer Lifecycle**:
  - **`__init__()`**: Store config/hyperparameters (no input-dependent shapes yet!)
  - **`build(input_shape)`**: Lazy weight creation via `self.add_weight(...)` once input shape is known
  - **`call(inputs, training=False)`**: Forward math (**always forward `training=training`** to `Dropout` / `BatchNormalization` or inference silently breaks!)
  - **`get_config()`**: Required for clean `.keras` saving/reloading of custom layers

## 4. Deep Learning Math: Activations, Losses, Init & Optimizers
### Activations Matrix
- **Exact Trade-offs Table**:
  | Activation | Range | Main Strength | Primary Trap |
  | :--- | :--- | :--- | :--- |
  | **Sigmoid** | $(0, 1)$ | Binary output probability | **Vanishing gradient** (max slope $0.25$) |
  | **Tanh** | $(-1, 1)$ | Zero-centered hidden states | Saturates $\rightarrow$ vanishing gradient |
  | **ReLU** | $[0, \infty)$ | Fast, sparse, no pos saturation | **Dead ReLU** (zero grad for $x < 0$) |
  | **LeakyReLU / ELU** | $(-\infty, \infty)$ | Fixes dead neurons | Slight extra hyperparameter ($\alpha$) |
  | **GELU / SiLU** | smooth | **Transformers / modern CNNs** | Slightly higher compute |
  | **Softmax** | $(0, 1)$, sum $= 1$ | Multi-class probability dist. | Overconfident; combine with loss via logits! |
### Loss Functions & `from_logits=True` Stability Trap
- **Loss Selection**: **MSE** (penalizes outliers), **MAE** (robust, non-smooth at 0), **Huber** (MSE near 0, MAE for outliers); **BCE** (binary/multi-label), **CategoricalCrossentropy** (one-hot labels), **SparseCategoricalCrossentropy** (integer class IDs — saves RAM!); use **`class_weight` / Focal Loss** + **PR-AUC** (not accuracy!) for imbalanced data
- **Numerical Stability Trap *(Classic Interview Question!)***:
  ```python
  # [KEY IDEA] Never apply softmax then CCE separately (risks log(0) = NaN & float underflow)!
  # Fuse log-sum-exp directly inside the loss using raw unnormalized logits (grad = y_hat - y):
  outputs = keras.layers.Dense(num_classes)  # NO activation='softmax'
  loss_fn = keras.losses.SparseCategoricalCrossentropy([hl]from_logits=True[/hl])
  ```
- **Binary Logits Metric Trap**: With `BinaryCrossentropy(from_logits=True)`, `metrics=['accuracy']` compares raw logits against `threshold=0.5`! Pass **`BinaryAccuracy(threshold=0.0)`** (multi-class `argmax` is invariant, binary threshold isn't!).
### Weight Initialization & Optimizers Matrix
- **Symmetry Breaking**: All-zeros init makes every neuron compute identical gradients forever!
  - **Xavier / Glorot**: Balanced variance for **Sigmoid / Tanh**
  - **He / Kaiming**: Accounts for ReLU zeroing half the inputs ($\text{Var} = \frac{2}{n_{\text{in}}}$)
- **Optimizers Comparison Matrix**:
  | Optimizer | Mechanism | Use Case / Trap |
  | :--- | :--- | :--- |
  | **SGD + Momentum** | Exponential velocity of grads | Strong CNN generalization; needs LR schedule |
  | **RMSprop** | Divides by RMS of recent sq. grads | Good for RNNs / non-stationary losses |
  | **Adam** | Momentum + RMSprop + bias correction | Fast default convergence; weaker generalization sometimes |
  | **AdamW** | **Decoupled weight decay** | **LLM / Transformer standard!** (L2 penalty $\neq$ weight decay in Adam!) |

## 5. Normalization, Regularization & Training Stability
### BatchNorm vs LayerNorm vs GroupNorm Matrix
- **Exact Comparison Table**:
  | Norm | Normalized Axes | Batch-Size Sensitive? | Best Fit |
  | :--- | :--- | :--- | :--- |
  | **BatchNorm** | Across **batch** `(N, H, W)` per channel | **Yes!** (breaks at tiny batch!) | CNNs / Vision |
  | **LayerNorm** | Across **features** per single token/sample | **No** (works at batch $= 1$) | **Transformers / NLP / RNNs** |
  | **GroupNorm** | Channel groups per single sample | **No** | Object detection / small-batch CNNs |
- **BatchNorm Train vs Inference**: Training uses mini-batch $\mu, \sigma^2$ and updates `moving_mean` / `moving_variance` via EMA; inference uses the **frozen moving stats**! *(Avoid putting `Dropout` right before `BatchNorm` — train/eval variance shift wrecks stats!)*
### Regularization, Gradient Clipping & Callbacks
- **Overfitting Toolkit**: **L1** (sparse weights), **L2** (smooth small weights), **Dropout** (**inverted scaling**: divides active units by $1 - p$ during training so inference is a pure identity!), **Label Smoothing** (prevents overconfident logits), on-GPU Keras preprocessing augmentation layers
- **Exploding Gradients**: **`clipnorm`** (rescales entire gradient vector — **preserves direction!**) vs **`clipvalue`** (clips per-element — distorts direction!)
- **Learning Rate & Callbacks**: Linear **warmup + Cosine Decay** stabilizes Transformers/large batches; **`EarlyStopping(restore_best_weights=True)`** (**default is `False`!** — forgetting it keeps the last overfitted epoch!), `ReduceLROnPlateau`, `ModelCheckpoint`

## 6. Core Architectures & Transfer Learning
### CNNs, RNNs/LSTMs & Transformers
- **Conv2D Output Shape Formula**: $\left\lfloor \frac{H - K + 2P}{S} \right\rfloor + 1$ (`padding='valid'` shrinks; `padding='same'` preserves when $S=1$)
- **Parameter-Saving Tricks**: **Depthwise Separable Convs** (MobileNet: splits spatial + $1\times1$ pointwise convs, huge FLOP drop) & **`GlobalAveragePooling2D`** instead of `Flatten` (avoids massive dense-head overfitting!)
- **Sequences & Attention**: Vanilla RNN $\rightarrow$ vanishing gradients over long contexts; **LSTM / GRU** add additive cell-state highway + gates; **Transformers** drop recurrence via **`MultiHeadAttention`** + positional encoding + **`use_causal_mask=True`** (parallel training, $O(N^2)$ attention cost over sequence length $N$!)
### Transfer Learning & Frozen BatchNorm Trap
- **Two-Stage Fine-Tuning Workflow**: (1) Freeze backbone (`base.trainable = False`) $\rightarrow$ train new classification head with normal LR (`1e-3`); (2) Unfreeze top blocks $\rightarrow$ **recompile** with tiny LR (`1e-5`)!
- **Critical Fine-Tuning Trap**: Even after setting `base.trainable = True`, call **`base(inputs, training=False)`** (or explicitly set `bn.trainable = False`) during small-batch fine-tuning so `BatchNormalization` keeps pretrained `moving_mean` / `moving_variance` intact!

## 7. High-Performance `tf.data` Input Pipelines *(High-Yield ML Systems Q!)*
### Avoiding GPU Starvation: Canonical Pipeline Order
- **Golden Pattern**:
  ```python
  AUTOTUNE = tf.data.AUTOTUNE
  ds = (
      tf.data.TFRecordDataset(files, num_parallel_reads=AUTOTUNE)
      .map(parse_fn, num_parallel_calls=AUTOTUNE)   # 1. Decode TFRecord -> tensors
      [hl].cache()[/hl]                                      # 2. Cache decoded static data (RAM/disk)
      .shuffle(buffer_size=10_000)                  # 3. Shuffle individual samples BEFORE batch!
      .map(augment_fn, num_parallel_calls=AUTOTUNE) # 4. Random aug AFTER cache (fresh every epoch!)
      .batch(64, drop_remainder=True)               # 5. Batch (drop_remainder helps XLA/TPU static shapes)
      [hl].prefetch(AUTOTUNE)[/hl]                           # 6. Overlap CPU prep with GPU step!
  )
  ```
### Classic `tf.data` Ordering Traps
- **`cache()` AFTER Random Augmentation**: Freezes epoch-1 augmented images forever — zero diversity in epochs 2+!
- **`shuffle()` AFTER `batch()`**: Only shuffles the order of batches, NOT samples inside batches (hurts SGD variance!)
- **Tiny `buffer_size` on Sorted Files**: If data is grouped by class, a small buffer produces mono-class batches! `num_parallel_reads=AUTOTUNE` interleaves sharded **TFRecord** files (`tf.train.Example`) — avoid Python **`from_generator()`** (GIL bottleneck!); for GPU training, **vectorize augmentation post-`.batch()`** or run Keras aug layers on-GPU!

## 8. Distributed Training, XLA & Mixed Precision
### XLA & Mixed Precision (`mixed_float16`)
- **XLA (`@tf.function(jit_compile=True)`)**: Compiles & fuses elementwise ops into optimized kernels to slash memory-bandwidth bottlenecks (trade-off: compile latency & sensitivity to dynamic shapes!)
- **Mixed Precision (`keras.mixed_precision.set_global_policy('mixed_float16')`)**: Runs convs/matmuls in FP16 on Tensor Cores (**2–3× throughput, ~2× lower VRAM**) while keeping variables in FP32!
  - **Two Mandatory Rules (FP16)**: (1) Cast final output logits/softmax back to **`dtype='float32'`** (prevents softmax/loss underflow!); (2) Use **`LossScaleOptimizer`** (scales loss up so tiny FP16 gradients don't underflow to `0` — automatic inside `model.fit()`, manual in custom loops!)
  - **FP16 vs BF16 (`mixed_bfloat16`)**: On **TPUs & Ampere/Hopper+ GPUs**, **`bfloat16`** shares FP32's **8-bit exponent range** (vs FP16's 5-bit!) $\rightarrow$ **no `LossScaleOptimizer` needed**!
### `tf.distribute.Strategy` Comparison Matrix
- **Exact Strategy Table**:
  | Strategy | Topology | Sync Mechanism | Best Use Case |
  | :--- | :--- | :--- | :--- |
  | **`MirroredStrategy`** | 1 machine, multi-GPU | **Sync NCCL AllReduce** | Most multi-GPU training |
  | **`MultiWorkerMirroredStrategy`** | Multi-node GPUs | Sync Collective AllReduce | Large clusters (needs `TF_CONFIG`) |
  | **`ParameterServerStrategy`** | Workers + PS nodes | Async / Sync pull-push | Massive sparse RecSys embeddings |
  | **`TPUStrategy`** | TPU cores / pods | Sync cross-replica sum | Static-shape high-throughput runs |
### Global vs Per-Replica Batch Size Trap
- **Loss Scaling Rule**: Inside a custom distributed loop, use **`Reduction.NONE`** + **`tf.nn.compute_average_loss(per_example_loss, global_batch_size=GLOBAL_BS)`** — dividing by local replica batch size multiplies effective gradients by `#replicas`! Scale `model.losses` separately via **`tf.nn.scale_regularization_loss(...)`** (divides by `num_replicas_in_sync`, NOT `GLOBAL_BS`!), and pair large batches with **linear LR scaling** + warmup.

## 9. Production Serving, Compression & Profiling
### Serialization Formats Matrix (Keras 2 $\rightarrow$ Keras 3)
- **Format Trade-offs**:
  | Format | Extension / Type | What It Saves | Best For |
  | :--- | :--- | :--- | :--- |
  | **Keras Native** | `.keras` (zip archive) | Arch + weights + optimizer + config | Training checkpoints & Keras 3 |
  | **TF `SavedModel`** | Directory (`saved_model.pb`) | **Standalone TF computation graph** | **TF Serving, TFLite, TF.js** *(use **`model.export()`** in Keras 3!)* |
  | **Legacy HDF5** | `.h5` | Weights/arch (fragile on custom layers) | Backward compatibility only |
### TF Serving, TFLite Compression & TF Profiler
- **TensorFlow Serving**: Serves versioned `SavedModel` directories with zero-downtime hot-reload; **gRPC** beats REST for low-latency binary tensors; enable **dynamic batching** (`max_batch_size`, `batch_timeout_micros`) to maximize GPU utilization!
- **Edge Quantization (`TFLite` / LiteRT)**:
  - **Dynamic Range PTQ**: INT8 weights, FP32 activations (~4× smaller, zero calibration data needed)
  - **FP16 PTQ**: ~2× smaller, great on mobile GPUs
  - **Full INT8 PTQ**: Weights + activations INT8 (fastest on CPUs/NPUs — requires **representative calibration dataset**!)
  - **QAT (Quantization-Aware Training)**: Simulates rounding during training when PTQ drops accuracy too much! (+ **Pruning** & **Knowledge Distillation**)
- **TF Profiler & TensorBoard**: Check **Input-bound** (fix `tf.data`) vs **Kernel-bound** (mixed precision/XLA) vs **Launch-bound** (fuse ops / `@tf.function` / larger batch) before throwing more GPUs at a job!
### TensorFlow vs PyTorch Interview Snapshot
- **Comparison Matrix**:
  | Dimension | TensorFlow / Keras 3 | PyTorch |
  | :--- | :--- | :--- |
  | **Default Style** | Eager + `@tf.function` static graphs | Eager-first (`torch.compile` optional) |
  | **Production Serving** | **Native `SavedModel` / TF Serving / TFLite / TPU** | TorchServe / ONNX / TensorRT / ExecuTorch |
  | **Research Velocity** | Clean via Keras 3 multi-backend | **Industry default for new papers & LLMs** |
  | **Scaling Edge** | Built-in `tf.distribute` + TPUs + `tf.data` | DDP / FSDP / DeepSpeed + `DataLoader` |

## 10. Top 10 Interview Traps Quick-Check
### Rapid-Fire Recall Sheet
- **1. `@tf.function` Retracing**: Varying input shapes or raw Python scalars trigger new graph traces — lock with **`input_signature`**!
- **2. `print()` vs `tf.print()`**: Python `print()` / list appends run **only at trace time** inside `@tf.function` — use `tf.print()` / `tf.Variable`!
- **3. `GradientTape` Single-Use**: Frees resources after `.gradient()` — pass **`persistent=True`** (and `del tape`) for multiple calls; use **`tape.watch()`** for non-`Variable` tensors!
- **4. `from_logits=True` Trap**: Softmax followed by CCE risks `log(0)` NaN — output raw logits and fuse via **`from_logits=True`**!
- **5. Custom `call(..., training=False)`**: Forgetting to forward `training` silently breaks `Dropout` & `BatchNormalization`!
- **6. Frozen BatchNorm in Fine-Tuning**: Call **`base(x, training=False)`** during small-batch unfreezing so pretrained moving stats aren't corrupted!
- **7. `tf.data` Ordering Trap**: **`cache()` BEFORE random `.map(augment)`** and **`shuffle()` BEFORE `.batch()`**, ending with **`.prefetch(AUTOTUNE)`**!
- **8. Mixed Precision (`FP16` vs `BF16`)**: Keep final logits in **`dtype='float32'`**; FP16 needs **`LossScaleOptimizer`**, while **`bfloat16`** (same exponent range as FP32!) does **NOT**!
- **9. Distributed Loss Scaling**: Use `Reduction.NONE` + **`compute_average_loss(..., global_batch_size=GLOBAL_BS)`** — never average by per-replica batch!
- **10. `EarlyStopping` & AdamW**: **`restore_best_weights=True`** is **`False` by default**; **AdamW** decouples weight decay from adaptive gradient scaling!
