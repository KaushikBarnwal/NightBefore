---
markmap:
  colorFreezeLevel: 2
  initialExpandLevel: 2
  maxWidth: 360
---

# ⚙️ C & C++ Systems Programming & Internals

## 1. Compilation Pipeline, Linkage & Memory Layout
### 4-Stage Build Pipeline
- **1. Preprocessing (`.i`)**: Expands `#include`, `#define` macros, and `#ifdef` guards into a single translation unit
- **2. Compilation (`.s`)**: Translates C/C++ into target assembly (AST $\rightarrow$ IR optimizations $\rightarrow$ ASM)
- **3. Assembly (`.o`)**: Produces relocatable object files containing machine code + unresolved symbol tables
- **4. Linking (Executable / `.so` / `.dll`)**: Resolves cross-file symbols and merges libraries (**Static `.a`/`.lib`** baked in vs **Dynamic `.so`/`.dll`** loaded at runtime)
### Linkage, Name Mangling & Keywords
- **Name Mangling & `extern "C"`**: C++ encodes parameter types into symbol names for overloading; wrap C headers in **`extern "C" { ... }`** so C++ linker finds unmangled C symbols!
- **Include Guards vs `#pragma once`**, **ODR (One Definition Rule)** (one definition across the program; `inline` functions exempt!), **`constexpr`** (can evaluate at compile time) vs **`consteval`** (C++20: *must* evaluate at compile time!)
- **3 Meanings of `static`**: File scope (internal linkage to current `.cpp`), Function local (persists across calls in `.data`/`.bss` — **thread-safe "magic static" init since C++11**, fixes **Static Initialization Order Fiasco** / Meyers' Singleton!), Class member (shared across all instances, no `this` pointer)
- **Endianness (Byte Order)**: **Little-Endian** (x86/ARM default: LSB at lowest address) vs **Big-Endian** (network byte order — convert via `htons()` / `ntohl()`)
### Process Memory Segments & Struct Padding
- **5 Segments**: `.text` (read-only executable code) | `.data` (initialized globals/statics) | **`.bss`** (zero-initialized globals, takes 0 bytes on disk!) | **Heap** (grows up, `malloc`/`new`) | **Stack** (grows down, automatic call frames)
- **Struct Alignment & Padding *(Classic Interview Question!)***:
  ```c
  #include <stddef.h>

  struct Bad  { char a; int b; char c; };  // 1 + [3 pad] + 4 + 1 + [3 pad] = 12 bytes
  // [KEY IDEA] Sort members from largest alignment to smallest to eliminate wasted padding bytes:
  struct Good { int b; char a; char c; };  // 4 + 1 + 1 + [2 pad] = [hl]8 bytes[/hl]
  ```

## 2. C Fundamentals: Pointers, Memory & Undefined Behavior
### Pointers vs References (`*` vs `&`)
- **Comparison Matrix**:
  | Property | Pointer (`T*`) | Reference (`T&`) |
  | :--- | :--- | :--- |
  | **Can Be Null?** | **Yes (`nullptr` / `NULL`)** | No (must bind to valid object) |
  | **Reseatable?** | **Yes** (can point elsewhere) | No (bound for lifetime) |
  | **Pointer Arithmetic** | Yes (`p + 1` steps `sizeof(T)`) | No |
  | **Indirection Levels** | Multi-level (`T**`, `T***`) | Single alias only |
### Array Decay, `const` Rule & Function Pointers
- **Array Decay Trap**: Passing `int arr[10]` into `void f(int arr[])` **decays to `int*`** — `sizeof(arr)` inside `f` returns **`8` bytes** (pointer size), NOT `40`! Always pass `(const int* arr, size_t n)`.
- **`const` Reading Rule (Right-to-Left)**:
  - `const int* p` (pointer to const int: can move `p`, cannot modify `*p`)
  - `int* const p` (const pointer to int: cannot move `p`, can modify `*p`)
  - `const int* const p` (both locked!)
- **Function Pointers & `void*`**: Used for callbacks (`qsort` comparator) and type-erased C APIs; `int**` double pointer lets a function reseat the caller's pointer
### `malloc`/`free` vs `new`/`delete`
- **Allocation Matrix**:
  | Feature | `malloc` / `calloc` / `free` (C) | `new` / `delete` (C++) |
  | :--- | :--- | :--- |
  | **Constructors / Destructors** | **No** (raw bytes only!) | **Yes** (constructs & destroys objects) |
  | **Failure Behavior** | Returns `NULL` | Throws `std::bad_alloc` (`nothrow` returns `nullptr`) |
  | **Return Type** | `void*` (cast in C++, not C) | Strongly typed `T*` |
  | **Zero-Init** | `calloc` zeroes bytes; `malloc` garbage | `new T()` value-inits; `new T` uninit |
- **Cardinal Rule**: **Never mix** `malloc` with `delete`, or `new[]` with `delete` (always match `new[]` $\leftrightarrow$ `delete[]`!)
- **Placement `new`**: `new (buf) T(args)` constructs an object inside pre-allocated arena/pool memory (zero heap syscall!) — requires manual **`obj->~T()`** destructor call!
### Undefined Behavior (UB) & C String Traps
- **High-Frequency UB List**: Dangling pointer / **Use-After-Free (UAF)**, **Double Free**, Buffer Overflow, **Signed Integer Overflow** (unsigned wraps cleanly modulo $2^n$; signed is UB!), uninitialized local read, dereferencing `nullptr`, **Strict Aliasing violation** (use `std::memcpy` / `std::bit_cast` for type punning!)
- **`restrict` (C99)**: Promises compiler two pointers do not alias so it can safely vectorize loops
- **C String Traps**: Always reserve `+1` byte for `'\0'`; `strlen` is $O(n)$ (excludes `'\0'`) vs `sizeof`; **`strncpy` does NOT guarantee null termination** on truncation $\rightarrow$ prefer **`snprintf`**!

## 3. OOP C++ & Virtual Dispatch (`vtable` / `vptr`)
### How `virtual` Works Under the Hood
- **Static vs Dynamic Polymorphism**: Function/operator overloading & templates resolve at **compile time** (zero overhead) vs `virtual` resolved at **runtime**
- **`vptr` & `vtable` Layout**:
  - Every class with $\ge 1$ `virtual` function has 1 per-class **`vtable`** (array of function pointers in read-only memory)
  - Every **instance** stores a hidden **`vptr`** (+`8` bytes to `sizeof(obj)` on 64-bit!) pointing to its class's `vtable`
  - **Call Cost**: Extra pointer dereference + potential instruction-cache miss (blocks inlining unless devirtualized!)
- **`sizeof(Empty) == 1` & EBO**: An empty class takes `1` byte so distinct instances have unique addresses; **Empty Base Optimization** (and C++20 `[[no_unique_address]]`) collapses stateless members/deleters to `0` bytes!
### Virtual Destructor, Slicing & Constructor Traps
- **Virtual Destructor Trap *(Top C++ Interview Question!)***:
  ```cpp
  class Base {
  public:
      // [KEY IDEA] Without virtual ~Base(), deleting Derived through Base* skips ~Derived() (UB + memory leak!):
      [hl]virtual ~Base() = default;[/hl]
  };
  class Derived : public Base {
      int* data = new int[100];
  public:
      ~Derived() override { delete[] data; }
  };
  Base* p = new Derived();
  delete p;  // Safe ONLY because ~Base() is virtual!
  ```
- **Virtual Calls in Constructors / Destructors**: Inside `Base()`, the `vptr` still points to **`Base`'s `vtable`** (`Derived` isn't constructed yet!) — so virtual calls dispatch to `Base`, NOT `Derived`!
- **Object Slicing**: Passing `Derived` **by value** to `void f(Base b)` copies *only* the `Base` subobject and slices off derived fields — always pass by **`const Base&`** or pointer!
- **Diamond Problem**: Multiple inheritance (`B`, `C` inheriting `A`) duplicates `A` inside `D` unless both use **`virtual public A`** (virtual inheritance)!
### C++ Named Casts vs C-Style Casts
- **`static_cast`**: Compile-time safe conversions (numeric, up/down inheritance without runtime check)
- **`dynamic_cast`**: Runtime **RTTI** check on polymorphic types (`nullptr` on pointer fail, `std::bad_cast` on ref fail!)
- **`const_cast`**: Adds/removes `const` (**UB** if you mutate an object originally declared `const`!)
- **`reinterpret_cast`**: Low-level bit/pointer reinterpretation (respect strict aliasing!) — never use brittle C-style `(T)x` casts!

## 4. RAII, Rule of 0/3/5 & Move Semantics
### RAII & Rule of Zero / Three / Five
- **RAII (Resource Acquisition Is Initialization)**: Acquire heap, locks (`std::lock_guard`), sockets, or file handles in constructor; release in destructor $\rightarrow$ **guaranteed exception-safe cleanup** on stack unwinding!
- **Rule of Zero**: Prefer standard RAII members (`std::string`, `std::vector`, `std::unique_ptr`) so you write **0** special member functions!
- **Rule of Five**: If you manually manage a raw resource, define (or `= delete`) all 5: **Destructor, Copy Ctor, Copy Assign, Move Ctor, Move Assign**
  - **Copy-and-Swap Idiom**: `T& operator=(T other) noexcept { swap(*this, other); return *this; }` — gives **strong exception safety** and handles self-assignment automatically!
### Value Categories & Move Semantics
- **Value Categories Table**:
  | Category | Has Identity (Addressable)? | Movable? | Example |
  | :--- | :--- | :--- | :--- |
  | **`lvalue`** | Yes | No (copy) | Named variable `x`, `*ptr`, `s` |
  | **`xvalue`** | Yes (expiring) | **Yes** | `std::move(x)`, `static_cast<T&&>(x)` |
  | **`prvalue`** | No (pure temp) | **Yes** (elided!) | `42`, `MyObj()`, `a + b` |
- **`std::move` Myth *(Classic Trap!)***: `std::move(x)` generates **ZERO runtime instructions** — it is purely a compile-time `static_cast<std::remove_reference_t<T>&&>(x)`! (Moving a `const T` silently **COPIES** because `const T&&` binds to `const T&`!)
- **`noexcept` Move Constructor Trap**:
  ```cpp
  class Buffer {
      int* data; size_t n;
  public:
      // [KEY IDEA] Mark move ctor noexcept or std::vector falls back to COPYING during reallocation (strong guarantee!):
      Buffer(Buffer&& other) [hl]noexcept[/hl]
          : data(other.data), n(other.n) {
          other.data = nullptr; other.n = 0;  // Leave moved-from object valid & destructible
      }
  };
  ```
- **Perfect Forwarding (`T&&` + `std::forward<T>`)**: Inside a deduced template `template<class T> void f(T&& x)`, `T&&` is a **forwarding (universal) reference**; `std::forward<T>(x)` preserves lvalue/rvalue-ness!
- **Guaranteed Copy Elision (C++17)**: Returning a `prvalue` directly constructs in caller's slot (zero copy, zero move); never write `return std::move(local);` — it **breaks NRVO**!

## 5. Smart Pointers & Ownership Semantics
### Smart Pointer Comparison Matrix
- **Exact Ownership Table**:
  | Smart Pointer | Ownership | Size (64-bit) | Overhead | Use Case |
  | :--- | :--- | :--- | :--- | :--- |
  | **`std::unique_ptr<T>`** | Exclusive (move-only) | **`8 B`** (default deleter) | **Zero** vs raw ptr | Default choice for heap objects |
  | **`std::shared_ptr<T>`** | Shared (ref-counted) | `16 B` (obj + control ptr) | **Atomic** inc/dec | True shared ownership |
  | **`std::weak_ptr<T>`** | Non-owning observer | `16 B` | Control block ref | **Break cycles**, caches |
### Control Block Traps & Breaking Cycles
- **Breaking `shared_ptr` Cyclic Memory Leaks with `weak_ptr`**:
  ```cpp
  #include <memory>

  struct Node {
      std::shared_ptr<Node> next;
      // [KEY IDEA] Use weak_ptr for back-edges so ref-count hits 0 and avoids cyclic memory leaks:
      [hl]std::weak_ptr<Node> prev;[/hl]
  };
  if (auto locked = node->prev.[hl]lock()[/hl]) {  // Atomically promotes to shared_ptr if alive!
      // safe to use `locked`
  }
  ```
- **Double-Free Raw Pointer Trap**: **Never** wrap the same raw `T* p` in two separate `shared_ptr` constructors (creates 2 independent control blocks $\rightarrow$ double free!) — inherit **`std::enable_shared_from_this<T>`** if a class needs a `shared_ptr` to `this`
- **`make_shared` vs `shared_ptr(new T)`**: `make_shared` fuses object + control block into **1 heap allocation** (better cache locality + exception-safe pre-C++17), **trade-off**: the memory block stays allocated until *all* `weak_ptr`s die too!
- **Custom Deleters**: `std::unique_ptr<FILE, decltype(&fclose)> fp(fopen("a.txt", "r"), &fclose);` *(Note: function-pointer deleter increases `unique_ptr` size to `16 B` vs `8 B` for stateless functor!)*

## 6. STL Containers, Internals & Iterator Invalidation
### Container Internals & Complexity Matrix
- **Exact Data Structure Table**:
  | Container | Internal Structure | Random Access | Insert/Erase | Key Caveat |
  | :--- | :--- | :--- | :--- | :--- |
  | **`std::vector`** | Contiguous dynamic array (1.5–2x growth) | **$O(1)$** | Back amort. $O(1)$; mid $O(n)$ | **Best cache locality!** |
  | **`std::deque`** | Chunked fixed-size blocks | $O(1)$ | Front & back $O(1)$ | Not strictly contiguous |
  | **`std::list`** | Doubly linked nodes | $O(n)$ | $O(1)$ at iterator | **Terrible cache misses** |
  | **`std::map` / `set`** | **Red-Black Tree** (balanced BST) | N/A | **$O(\log n)$** | Sorted; stable iterators |
  | **`std::unordered_map`** | Hash table (separate chaining) | N/A | Avg $O(1)$, **worst $O(n)$** | Rehashes past `max_load_factor` |
  | **`std::priority_queue`** | Binary heap over `vector` | Top $O(1)$ | Push/Pop $O(\log n)$ | Max-heap by default! |
### Iterator Invalidation & Key Container Traps
- **`std::vector` Reallocation Trap**: `push_back` when `size() == capacity()` allocates a new buffer and **invalidates ALL iterators, pointers, and references**! Call **`reserve(N)`** upfront when size is known (`reserve` allocates capacity; `resize` constructs elements!)
- **Erasing Inside a Loop**: Always assign **`it = v.erase(it);`** (never `v.erase(it); ++it;` — UB!)
- **Erase-Remove Idiom**: `std::remove()` only shifts kept elements forward and **does NOT shrink `v.size()`** — pair with `v.erase(...)`, or use C++20 **`std::erase(v, val)` / `std::erase_if`**!
- **`push_back` vs `emplace_back`**: `emplace_back` constructs the object **directly in-place** inside the container's buffer (avoids temporary + move!)
- **`unordered_map::operator[]` Trap**: Reading `m[missing_key]` **silently inserts a default-constructed entry**! Use **`.find()`** or **`.at()`** for read-only lookups!
- **`std::string` SSO & `std::string_view`**:
  - **SSO (Small String Optimization)**: Strings $\le$ ~15–22 bytes live inline inside the `std::string` object (**0 heap allocations!**)
  - **`std::string_view` (C++17)**: Zero-copy `(ptr, len)` view — **NEVER return a `string_view` to a local/temporary `std::string`** (dangling UB!)

## 7. Templates, Lambdas & Modern C++ (11–20)
### Templates, CRTP & Concepts
- **CRTP (Curiously Recurring Template Pattern)**: `class Derived : public Base<Derived>` — achieves **static polymorphism with zero `vtable` overhead**!
- **SFINAE (`std::enable_if`) vs C++20 `concepts` / `requires`**: Concepts give readable compiler errors and clean template constraints (`template<std::integral T>`)
### Lambdas & Capture Traps
- **Capture Modes**: `[=]` (by value copy), `[&]` (by reference), `[this]`, C++14 **init-capture** `[p = std::move(ptr)]` (moves unique resources into lambda!), `mutable` (allows modifying value-captured copies)
- **Dangling Reference Capture Trap**: Never return a lambda capturing local variables by `[&]`! (Also beware `[=]` implicitly capturing raw `this` in C++17 — use `[*this]`!)
### Modern C++17 / 20 Vocabulary Types
- **`std::optional<T>`** (no sentinel `-1`/`nullptr`), **`std::variant<A, B>`** (type-safe tagged union + `std::visit`), `std::any`, **`std::span<T>`** (C++20 zero-copy view over contiguous arrays/vectors)
- **Quality-of-Life**: Structured Bindings (`auto [k, v] = pair;`), `if constexpr` (compile-time branching), fold expressions, three-way spaceship operator `<=>`, `std::ranges` lazy views

## 8. Concurrency, Atomics & C++ Memory Model
### Threads & Deadlock-Free Locking
- **`std::thread` vs `std::jthread` (C++20)**: Destroying a joinable `std::thread` (without `.join()` or `.detach()`) calls **`std::terminate()`**! **`std::jthread`** auto-joins on destruction and supports cooperative `std::stop_token`!
- **Mutex Guards**: `std::lock_guard` (minimal RAII) | `std::unique_lock` (unlock/relock, required for `condition_variable`) | **`std::scoped_lock` (C++17: locks 2+ mutexes deadlock-free!)** | `std::shared_mutex` (readers-writer)
- **Spurious Wakeup & Deadlock-Free Lock Pattern**:
  ```cpp
  #include <mutex>
  #include <condition_variable>

  void transfer(std::mutex& m1, std::mutex& m2) {
      // [KEY IDEA] scoped_lock acquires multiple mutexes with deadlock-avoidance algorithm (C++17):
      [hl]std::scoped_lock lock(m1, m2);[/hl]
  }
  void wait_ready(std::mutex& m, std::condition_variable& cv, bool& ready) {
      std::unique_lock<std::mutex> ulk(m);
      // [KEY IDEA] Always pass a predicate lambda to cv.wait() to survive spurious OS wakeups:
      [hl]cv.wait(ulk, [&] { return ready; });[/hl]
  }
  ```
### `volatile` Myth, Atomics & False Sharing
- **`volatile` Is NOT Thread-Safe in C++ *(Top Systems Trap!)***: `volatile` only stops compiler dead-store/register caching for **MMIO/hardware registers** — it provides **ZERO atomicity and ZERO memory ordering** across CPU cores! Always use **`std::atomic<T>`**!
- **Memory Ordering**:
  - `memory_order_relaxed`: Atomic read/write only (counters/stats, zero sync barrier)
  - **`memory_order_acquire` / `release`**: Establishes **happens-before** for lock-free producer-consumer flags/SPSC queues
  - `memory_order_seq_cst` (default): Strongest global total order (highest fence cost on ARM/POWER)
- **False Sharing**: Two threads modifying *different* atomics sitting on the **same 64-byte CPU cache line** cause constant L1 cache invalidation ping-pong! Fix with **`alignas(64)`** padding!

## 9. Low-Latency Optimization, Sanitizers & Tooling
### Cache-Friendly Design & Zero-Cost Abstractions
- **AoS vs SoA (Struct of Arrays)**: Storing hot fields contiguously (`float x[N], y[N]`) maximizes SIMD vectorization and L1 cache utilization!
- **Why `std::vector` Beats `std::list`**: Even for mid-array insert/erase on thousands of elements, CPU cache prefetching makes contiguous `vector` faster in practice!
- **Hints & Flags**: `[[likely]]` / `[[unlikely]]` (C++20 branch hints), `-O2` / `-O3`, `-Wall -Wextra -Werror`
### Sanitizers & Profiling Stack
- **ASan (`-fsanitize=address`)**: Catches Use-After-Free, heap/stack buffer overflows, and leaks (LeakSanitizer) at ~2x overhead
- **TSan (`-fsanitize=thread`)**: Detects **data races** and lock-order inversions
- **UBSan (`-fsanitize=undefined`)**: Catches signed overflow, null deref, misalignment, and invalid shifts
- **Tools**: `gdb`, `valgrind`, `perf`, Compiler Explorer (`godbolt.org`), CMake (`target_link_libraries` modern target-based style)

## 10. Top 10 Interview Traps Quick-Check
### Rapid-Fire Recall Sheet
- **1. Missing `virtual ~Base()`**: Deleting `Derived` via `Base*` causes **UB + memory leak**
- **2. `std::move` & `noexcept`**: `std::move` is a compile-time cast; move ctor **must be `noexcept`** so `vector` moves instead of copying!
- **3. `volatile` ≠ Thread-Safe**: Use **`std::atomic<T>`** for concurrency — `volatile` is strictly for MMIO/hardware registers
- **4. Array Decay & Padding**: `sizeof(arr)` inside a function returns `8 B` pointer size; reorder struct fields largest-first!
- **5. `shared_ptr` Cycles**: Break back-edges with **`std::weak_ptr`** + `.lock()`; never double-wrap raw `T*`
- **6. `malloc`/`free` vs `new`/`delete`**: Never mix allocators; match `new[]` $\leftrightarrow$ `delete[]`
- **7. `vector` Invalidation & Loop Erase**: `push_back` realloc invalidates all iterators; erase via **`it = v.erase(it)`**
- **8. `unordered_map[key]` & `string_view`**: `m[missing]` silently inserts default value; never return `string_view` to a local string
- **9. `std::thread` Destructor**: Joinable `thread` destroyed without `join()` calls **`std::terminate()`** (use `std::jthread`)
- **10. Spurious Wakeups & False Sharing**: Use **`cv.wait(lk, pred)`** and **`alignas(64)`** to separate hot cross-thread atomics
