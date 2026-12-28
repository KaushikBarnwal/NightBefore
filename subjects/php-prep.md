---
markmap:
  colorFreezeLevel: 2
  initialExpandLevel: 2
  maxWidth: 360
---

# 🐘 PHP 8.x & Zend Engine Internals

## 1. Execution Model, Zend Engine & Request Lifecycle
### Share-Nothing Request Lifecycle
- **Per-Request Pipeline**: Nginx $\rightarrow$ FastCGI $\rightarrow$ **PHP-FPM Worker Pool** $\rightarrow$ Lexing / Parsing / AST $\rightarrow$ Zend Opcodes $\rightarrow$ Execute $\rightarrow$ **Full Memory Teardown**
- **Why PHP Is Resilient (Yet Boot-Heavy)**: A memory leak or crash in 1 request never corrupts the next worker request — trade-off is bootstrapping the framework per request unless cached!
### OPcache & PHP 8.x JIT Internals
- **OPcache**: Caches compiled Zend opcodes in shared RAM across requests (eliminates repeated lex/parse/compile)
  - **Production Settings**: `opcache.validate_timestamps=0` (skip disk `stat()` calls; reload FPM on deploy!) + **Preloading** (`opcache.preload`) to load hot framework classes once at server start
- **JIT (PHP 8.0+ — Function vs Tracing JIT)**: Compiles hot opcodes into native x86/ARM machine code — huge speedup on CPU-bound math/loops, minimal gain on typical DB/network-bound CRUD apps!
### PHP-FPM vs Long-Running Runtimes
- **PHP-FPM Tuning**: `pm = static | dynamic | ondemand`; size **`pm.max_children`** via $\frac{\text{Available RAM}}{\text{Avg Worker RSS}}$ (plus `pm.max_requests=500` to recycle workers and guard against C-extension leaks!)
- **`php.ini` Production Limits**: Tune `memory_limit`, `max_execution_time`, `upload_max_filesize`, `post_max_size` (`>= upload_max_filesize`), and FPM **`request_terminate_timeout`** (kills hung requests before workers starve the pool!)
- **Runtime Comparison Matrix**:
  | Dimension | Classic PHP-FPM | Long-Running (Octane / Swoole / FrankenPHP) |
  | :--- | :--- | :--- |
  | **Bootstrap Cost** | Re-boots app every request | **Boots once in RAM** (ultra-low TTFB!) |
  | **Memory Isolation** | Fresh teardown every request | **Shared worker** across requests |
  | **Biggest Trap** | High CPU boot overhead at scale | **Static/singleton state leaks across users!** |
  | **Concurrency** | 1 request per worker process | Async fibers/coroutines/event loop |

## 2. Zend Memory Internals: `zval`, CoW & Arrays
### `zval`, Reference Counting & Copy-on-Write (CoW)
- **`zval` Struct (16 bytes in PHP 7/8)**: Stores scalar values inline + type flags, OR a pointer to a refcounted heap payload (`zend_string`, `zend_array`, `zend_object`)
- **Copy-on-Write (CoW)**: `$b = $a;` shares the underlying buffer (`refcount = 2`) with **zero copy** until one variable is mutated (`$b[] = 1;` triggers copy/separation!)
- **Cyclic Garbage Collector (`gc_collect_cycles`)**: Handles circular object/array references that pure refcounting can never free!
### PHP Arrays Are Ordered HashTables (`zend_array`)
- Both indexed lists and associative maps use **ordered hash tables** (PHP 7/8 optimizes sequential integer arrays into compact **packed arrays** — use `SplFixedArray` for dense memory-critical buffers!)
### `foreach ($arr as &$v)` Dangling Reference Trap
- **Silent Overwrite Bug *(Top PHP Interview Question!)***:
  ```php
  $nums = [1, 2, 3];
  foreach ($nums as &$v) {
      $v *= 2;  // $nums is now [2, 4, 6]
  }
  // [KEY IDEA] $v STILL references $nums[2] after the loop! Always unset($v) or next foreach overwrites it:
  [hl]unset($v);[/hl]
  foreach ($nums as $v) {
      echo $v;  // Safe! Without unset($v), $nums becomes [2, 4, 4]
  }
  ```

## 3. Modern PHP 8.x Type System & Core Traps
### Strict Types & Loose Comparison Traps
- **`declare(strict_types=1);`**: Enforces strict argument/return types — **applies to the CALLER file**, NOT the file defining the function!
- **PHP 8.0 Comparison Fix**: `0 == 'foobar'` and `0 == ""` are now **`false`** (both were `true` in PHP 7!), while numeric strings still compare numerically (`0 == '0'` is `true`)
- **Classic `strpos()` & `in_array()` Traps**:
  - `strpos('abc', 'a')` returns **`0`** (falsy!) — **always check `!== false`** (or use PHP 8 **`str_contains()`**!)
  - `in_array($val, $arr, true)` — 3rd argument enables strict `===` comparison (without it, `'abc'` matches `0` in PHP 7!)
### `isset()` vs `empty()` vs `array_key_exists()` vs `??`
- **Truthiness Comparison Matrix**:
  | Expression | `$a = null` | `$a = ""` | `$a = "0"` | Missing key |
  | :--- | :--- | :--- | :--- | :--- |
  | **`isset($a)`** | `false` | `true` | `true` | `false` (no warning) |
  | **`empty($a)`** | `true` | `true` | **`true`!** | `true` (no warning) |
  | **`array_key_exists('k', $arr)`** | **`true`** | `true` | `true` | `false` |
  | **`$a ?? 'default'`** | `'default'` | `""` | `"0"` | `'default'` |
### Modern PHP 8.0–8.4 Highlights
- **Modern Feature Showcase**:
  ```php
  enum Role: string { case Admin = 'admin'; case User = 'user'; }

  readonly class UserDTO {  // PHP 8.2+ (readonly properties: 8.1+)
      // [KEY IDEA] Constructor Property Promotion + readonly eliminates boilerplate and enforces immutability:
      public function __construct(
          public int $id,
          public Role $role,
          public string $email,
      ) {}
  }
  // [KEY IDEA] match() uses strict === comparison, returns a value, and throws UnhandledMatchError if unmatched:
  $label = [hl]match ($user->role)[/hl] {
      Role::Admin => 'Full Access',
      Role::User  => 'Standard',
  };
  ```
- **More PHP 8.x Features**: Union/Intersection/DNF types (`(A&B)|null`), Named Arguments, Attributes (`#[Route('/api')]`), `str_contains` / `str_starts_with` / `str_ends_with`, **PHP 8.4 Property Hooks & Asymmetric Visibility** (`public private(set) string $name`)
- **UTF-8 & Array Gotchas**:
  - Use **`mb_strlen()`** (not byte-counting `strlen()`) for UTF-8; **`array_filter()` preserves numeric keys** (wrap with `array_values()` before `json_encode()` or it outputs `{}` instead of `[]`!)
  - **`array_merge()` vs `+` Union Trap**: `array_merge($a, $b)` **reindexes integer keys** and overwrites duplicate string keys from `$b`; `$a + $b` **keeps `$a`'s values** for duplicate keys (use PHP 8.1 **`array_is_list($arr)`** to check `0..n-1` lists!)

## 4. OOP, Traits, Late Static Binding & Generators
### Abstract Class vs Interface vs Trait
- **Comparison Matrix**:
  | Construct | Multiple Allowed? | Properties / State | Use Case |
  | :--- | :--- | :--- | :--- |
  | **Abstract Class** | Single (`extends`) | Yes + concrete methods | Shared base identity (`BaseController`) |
  | **Interface** | **Multiple (`implements`)** | Constants only (hooks in 8.4) | Strict contracts for DI / mocking |
  | **Trait** | **Multiple (`use`)** | Yes (horizontal copy-paste!) | Sharing utility methods (`SoftDeletes`) |
- **Trait Collisions**: Resolve conflicting method names explicitly with `insteadof` and alias with `as`
### Late Static Binding (`self::` vs `static::`)
- **Classic Factory / ActiveRecord Inheritance Trap**:
  ```php
  class BaseModel {
      protected static string $table = 'base';
      // [KEY IDEA] self:: binds at compile-time (BaseModel); static:: resolves at runtime (UserModel):
      public static function getTableSelf(): string   { return self::$table; }    // 'base'
      public static function getTableStatic(): string { return [hl]static::$table;[/hl] }  // 'users'
  }
  class UserModel extends BaseModel {
      protected static string $table = 'users';
  }
  ```
### Magic Methods, Closures, Generators & Fibers
- **Magic Methods**: `__construct`/`__destruct`, `__get`/`__set`, `__call`/`__callStatic`, `__invoke` (callable objects), `__toString`, `__serialize`/`__unserialize` (replaces insecure `Serializable`!)
- **Closures vs Arrow Functions (`fn`)**:
  - Classic `function ($x) use ($factor)` captures explicitly **by value** (use `&$factor` for reference)
  - Arrow **`fn($x) => $x * $factor`** auto-captures outer variables **by value** (cannot mutate outer var!)
- **Generators (`yield`) — $O(1)$ RAM Streaming**:
  ```php
  function readCsvRows(string $path): Generator {
      $fp = fopen($path, 'r');
      if ($fp === false) {
          throw new RuntimeException("Cannot open $path");
      }
      try {
          // PHP 8.4+ requires explicit $escape param in fgetcsv() to avoid deprecation warnings:
          while (($row = fgetcsv($fp, 0, ',', '"', '')) !== false) {
              // [KEY IDEA] yield pauses execution per row so multi-GB CSVs stream in O(1) RAM:
              [hl]yield $row;[/hl]
          }
      } finally {
          fclose($fp);  // Closes handle even if caller breaks out of foreach early!
      }
  }
  ```
- **Fibers (PHP 8.1)**: Lightweight cooperative stackful coroutines enabling async non-blocking I/O libraries (ReactPHP, Amp, Revolt)

## 5. Error Handling & `Throwable` Hierarchy
### `Throwable` vs `Exception` Trap
- **Hierarchy**: `Throwable` $\rightarrow$ **`Error`** (`TypeError`, `ParseError`, `DivisionByZeroError`) & **`Exception`** (`RuntimeException`, `InvalidArgumentException`)
- **Classic PHP 8 Trap**: `catch (Exception $e)` **MISSES `TypeError`!** Always catch specific exceptions or **`Throwable`** at top-level error handlers!
- **`finally` & Production Hygiene**: `finally` executes **even if `try`/`catch` hits `return`**; in prod always set `display_errors=Off`, `log_errors=On` (never leak stack traces or DB creds!)

## 6. Composer, Autoloading & PSR Standards
### Composer Production Mastery
- **`composer.json` vs `composer.lock`**: Always commit `composer.lock` for applications (guarantees identical prod/dev installs via `composer install` — never run `composer update` blindly in prod!)
- **Production Docker Optimization**: **`composer install --no-dev --optimize-autoloader --classmap-authoritative`** (eliminates runtime filesystem `file_exists()` lookups!)
### Key PSR Standards Matrix
- **Exact Standards Table**:
  | PSR | Standard | Example / Purpose |
  | :--- | :--- | :--- |
  | **PSR-1 / PSR-12** | Coding style (PER-CS) | Uniform formatting across teams |
  | **PSR-3** | Logger Interface | `Monolog` (`$logger->error(...)`) |
  | **PSR-4** | **Autoloading** | Maps PHP namespaces $\rightarrow$ directory paths |
  | **PSR-7 / 15 / 17** | Immutable HTTP & Middleware | `ServerRequestInterface` pipelines |
  | **PSR-11** | DI Container Interface | `ContainerInterface::get($id)` |
  | **PSR-16 / 18** | SimpleCache & HTTP Client | Swappable cache & Guzzle adapters |
- **Dependency Injection (DI)**: Prefer **constructor injection** over Service Locator / global singletons for clean testability and explicit dependencies

## 7. Database Access, PDO & Transactions
### PDO vs `mysqli` & True Prepared Statements
- **PDO Advantage**: Database-agnostic API (MySQL, Postgres, SQLite) with named parameters (`:email`) and exceptions (`PDO::ERRMODE_EXCEPTION`)
- **Critical `ATTR_EMULATE_PREPARES` Trap**:
  ```php
  $pdo = new PDO($dsn, $user, $pass, [
      PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,  // Default in PHP 8.0+
      // [KEY IDEA] Disable emulated prepares so SQL and params travel separately to the DB engine (true SQLi safety):
      [hl]PDO::ATTR_EMULATE_PREPARES   => false,[/hl]
  ]);
  $pdo->beginTransaction();
  try {
      $stmt = $pdo->prepare('UPDATE accounts SET balance = balance - :amt WHERE id = :id');
      $stmt->execute(['amt' => 100, 'id' => 42]);
      $pdo->commit();
  } catch (Throwable $e) {
      $pdo->rollBack();
      throw $e;
  }
  ```
- **Placeholder Reuse Trap (`SQLSTATE[HY093]`)**: With `ATTR_EMULATE_PREPARES => false` on MySQL PDO, reusing the same named placeholder twice (`WHERE a = :q OR b = :q`) throws **`HY093: Invalid parameter number`** — use distinct names (`:q1`, `:q2`)!
- **Row Locking, DDL & N+1 Queries**: Use `SELECT ... FOR UPDATE` inside transactions for balance updates (note: MySQL DDL like `ALTER`/`TRUNCATE` triggers an **implicit commit**!); fix N+1 loops with `JOIN`s or Eloquent **eager loading (`with('orders')`)**!

## 8. Security & OWASP Defense *(High-Yield PHP Round!)*
### Core Defenses Checklist
- **SQL Injection**: Native PDO prepared statements (`ATTR_EMULATE_PREPARES => false`); allowlist dynamic `ORDER BY` / column names (placeholders don't work for identifiers!)
- **XSS**: Context-aware escaping via **`htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8')`** + `Content-Security-Policy` headers
- **CSRF**: Synchronizer tokens compared with timing-safe **`hash_equals($expected, $actual)`** (never `===` on secrets!) + `SameSite=Lax|Strict` cookies
- **Password Hashing**: **`password_hash($pw, PASSWORD_ARGON2ID)`** (or `PASSWORD_BCRYPT`) + **`password_verify()`** — never `md5`, `sha1`, or static salts!
- **Session Security**: Enable `HttpOnly`, `Secure`, `SameSite`, and call **`session_regenerate_id(true)`** on login/privilege change (blocks **Session Fixation**!)
- **Unsafe Deserialization, LFI & File Uploads**: **NEVER** pass user input to `unserialize()` (**POP gadget RCE!** — use `json_decode()` or `['allowed_classes' => false]`) or `include`/`require` (LFI/RFI); validate uploads via `finfo` MIME check, rename with random UUID, store outside webroot!
- **`header()` Redirect Trap**: Emit headers **before any output/whitespace/BOM** (else `headers already sent`), and **always call `exit;`** after `header('Location: /login')` so protected code below never executes!

## 9. Framework Ecosystem (Laravel / Symfony) & Tooling
### Laravel vs Symfony Architecture Matrix
- **Comparison Table**:
  | Dimension | Laravel | Symfony |
  | :--- | :--- | :--- |
  | **ORM Pattern** | **Eloquent (Active Record)** | **Doctrine (Data Mapper)** |
  | **Core Strength** | Rapid developer velocity & batteries included | Strict enterprise modularity & components |
  | **Key Concepts** | Service Container, Providers, Facades, Horizon | Bundles, EventDispatcher, Twig, Messenger |
- **Laravel Facades Trap**: Facades look like static calls (`Cache::get('k')`) but are actually **static proxies resolving instances from the Service Container** — fully mockable in tests (`Cache::shouldReceive(...)`)!
- **Testing & Static Analysis**: **PHPUnit / Pest** for unit/feature tests + **PHPStan (levels 0–10) / Psalm (8–1 max)** to catch null/type bugs before runtime!

## 10. Top 10 Interview Traps Quick-Check
### Rapid-Fire Recall Sheet
- **1. `foreach ($arr as &$v)` Trap**: Dangling reference overwrites last item in next loop — always **`unset($v)`**!
- **2. `strpos()` & `in_array()`**: Check **`!== false`** (`0` is falsy!); pass **`true`** as 3rd arg to `in_array`!
- **3. `empty("0")` & `isset()`**: `empty("0")` is **`true`**; `isset` is `false` for `null` (use `array_key_exists`!)
- **4. `self::` vs `static::`**: `self::` = compile-time class; **`static::`** = runtime child class (Late Static Binding)
- **5. `Throwable` vs `Exception`**: `catch (Exception $e)` **misses `TypeError`** in PHP 8!
- **6. `strict_types=1`**: Applies to the **caller file**, NOT the callee file
- **7. `ATTR_EMULATE_PREPARES => false`**: Required for true native server-side PDO prepared statements
- **8. `password_hash` & `hash_equals`**: Use **`PASSWORD_ARGON2ID`** and timing-safe **`hash_equals()`** for tokens
- **9. `unserialize()` RCE Risk**: Never unserialize untrusted input — use **`json_decode()`**!
- **10. `array_filter()` & Octane State Leak**: Wrap `array_filter()` in `array_values()` before `json_encode()`; avoid mutable static state in Swoole/Octane!
