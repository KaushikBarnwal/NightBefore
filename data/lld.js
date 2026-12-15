// Auto-generated from subjects/lld-prep.md - 100% Offline Zero-CORS safe
window.SYNAPSE_DATA = window.SYNAPSE_DATA || {};
window.SYNAPSE_DATA['lld'] = `---
markmap:
  colorFreezeLevel: 2
  initialExpandLevel: 2
  maxWidth: 360
---

# 🧩 Low-Level System Design (LLD)

## 1. OOP Foundations, UML & Design Thinking
### Core OOP Pillars in Machine Coding
- **Encapsulation**: Hide mutable internal state behind validated methods (\`balance\` mutated only via \`deposit()\` / \`withdraw()\`)
- **Abstraction**: Expose clean interfaces (\`PaymentProcessor.pay()\`) while hiding provider-specific SDKs
- **Polymorphism**: Runtime method dispatch (\`shape.area()\`) lets callers treat subtypes uniformly without \`instanceof\` / \`type()\` checks
- **Composition over Inheritance**: Favor \`has-a\` injected strategies (\`Car\` has \`Engine\`) over deep \`is-a\` trees that break when behaviors mix independently
### UML Class Relationships (Interview Essentials)
- **Association** (\`knows-a\`): Independent objects interacting (\`Doctor\` $\\leftrightarrow$ \`Patient\`)
- **Aggregation** (\`has-a\`, weak ownership): Container holds items that survive container deletion (\`Department\` $\\diamond\\rightarrow$ \`Teacher\`)
- **Composition** (\`owns-a\`, strong lifecycle): Child dies with parent (\`House\` $\\blacklozenge\\rightarrow$ \`Room\`)
- **Realization vs Generalization**: \`implements Interface\` (dashed arrow) vs \`extends BaseClass\` (solid arrow)
### LLD Interview 5-Step Framework
- **1. Clarify Requirements & Scope**: Core use cases, actors, edge cases, concurrency expectations
- **2. Identify Entities & Relationships**: Nouns $\\rightarrow$ Classes/Enums; Verbs $\\rightarrow$ Methods/Services
- **3. Apply SOLID & Patterns**: Decouple volatile rules (pricing, allocation, notifications) behind interfaces
- **4. Handle Concurrency & Exceptions**: Locks, atomic state transitions, custom domain exceptions
- **5. Walk Through Extensibility**: Prove adding a new vehicle type, split type, or payment method requires **zero** edits to existing classes

## 2. SOLID Principles (With Interview Traps)
### The 5 Principles & Violations
- **S — Single Responsibility (SRP)**: One class = one reason to change
  - *Violation*: \`Invoice\` calculating tax, saving to MySQL, AND emailing PDFs $\\rightarrow$ split into \`TaxCalculator\`, \`InvoiceRepository\`, \`InvoiceNotifier\`
- **O — Open/Closed (OCP)**: Open for extension, closed for modification
  - *Fix*: Replace growing \`if type == "VIP": ... elif type == "FESTIVAL": ...\` blocks with an injected \`DiscountStrategy\` interface
- **L — Liskov Substitution (LSP)**: Subtypes must honor parent contracts without surprising callers or throwing \`UnsupportedOperationException\`
  - *Classic Trap*: \`Square extends Rectangle\` — calling \`rect.setWidth(5); rect.setHeight(10); assert rect.area() == 50\` breaks if \`Square\` mutates both sides!
- **I — Interface Segregation (ISP)**: Split fat interfaces (\`Worker.work()\`, \`eat()\`) into focused roles (\`Workable\`, \`Feedable\`) so \`Robot\` isn't forced to implement \`eat()\`
- **D — Dependency Inversion (DIP)**: High-level business logic depends on abstractions (\`PaymentGateway\` interface), not low-level \`StripeClient\` — enables effortless unit testing with mocks!

## 3. Essential Design Patterns (With Code)
### Creational Patterns
- **Singleton (Thread-Safe Double-Checked Locking)**:
  \`\`\`java
  public class ConfigManager {
      // [KEY IDEA] volatile prevents instruction reordering so threads never observe a half-initialized object:
      private static [hl]volatile[/hl] ConfigManager instance;
      private ConfigManager() {}

      public static ConfigManager getInstance() {
          if (instance == null) {
              synchronized (ConfigManager.class) {
                  if (instance == null) {
                      [hl]instance = new ConfigManager();[/hl]
                  }
              }
          }
          return instance;
      }
  }
  \`\`\`
  - *Interview Gotcha*: Mention **Enum Singleton** in Java (prevents Reflection & Serialization attacks) and testability trade-offs of global singletons!
- **Factory & Abstract Factory**: Centralizes creation (\`NotificationFactory.create("SMS")\`); Abstract Factory creates families of matching objects (\`DarkThemeFactory\` $\\rightarrow$ \`DarkButton\` + \`DarkModal\`)
- **Builder Pattern**: Avoids telescoping constructors (\`new HttpRequest(a, null, null, 5, true, null)\`) via fluent chained setters + \`.build()\` validation
### Structural Patterns
- **Adapter**: Wraps an incompatible legacy/3rd-party interface (\`LegacyXmlApi\`) behind the interface your app expects (\`JsonDataProvider\`)
- **Decorator**: Stacks responsibilities dynamically at runtime (\`new BufferedReader(new FileReader(...))\`, \`MilkDecorator(Espresso)\`) without combinatorial subclass explosion
- **Facade**: Provides one clean unified entry point (\`OrderFacade.placeOrder()\`) over complex subsystems (Inventory + Payment + Shipping)
- **Proxy**: Controls access to a real object (Lazy virtual proxy, Auth protection proxy, Caching proxy)
### Behavioral Patterns
- **Strategy** *(Most Asked in LLD!)*: Swaps algorithms cleanly at runtime (\`PricingStrategy\`: \`HourlyPricing\` vs \`WeekendSurgePricing\`)
  \`\`\`python
  from abc import ABC, abstractmethod

  class PricingStrategy(ABC):
      @abstractmethod
      def calculate(self, hours: float) -> float: ...

  class HourlyPricing(PricingStrategy):
      def calculate(self, hours: float) -> float:
          return hours * 20.0

  class WeekendSurgePricing(PricingStrategy):
      def calculate(self, hours: float) -> float:
          return hours * 35.0

  class ParkingTicket:
      def __init__(self, strategy: [hl]PricingStrategy[/hl]):
          # [KEY IDEA] Inject strategy interface so new pricing rules require zero changes to ParkingTicket (OCP):
          self._strategy = strategy

      def checkout(self, hours: float) -> float:
          return [hl]self._strategy.calculate(hours)[/hl]
  \`\`\`
- **Observer (Pub/Sub)**: Subject maintains listener list and notifies subscribers on state changes (\`OrderStatus\` $\\rightarrow$ \`SmsListener\`, \`AnalyticsListener\`)
- **State Pattern**: Encapsulates state-specific behavior into separate classes (\`IdleState\`, \`HasCoinState\`, \`DispensingState\`) — eliminates giant \`switch(state)\` blocks!
- **Chain of Responsibility**: Passes request along handler pipeline until handled (Middleware auth $\\rightarrow$ rate limit $\\rightarrow$ validation; Logger \`INFO\` $\\rightarrow$ \`WARN\` $\\rightarrow$ \`ERROR\`)
- **Command**: Encapsulates actions as objects (\`execute()\`, \`undo()\`) for Undo/Redo stacks and job queues

## 4. Concurrency & Thread-Safe LLD
### Locking, Deadlocks & Optimistic Control
- **Fine-Grained Locking**: Lock per \`spot_id\` or \`account_id\` instead of 1 coarse global lock so unrelated bookings proceed in parallel
- **Deadlock Prevention (Lock Ordering)**: Transferring \`A\` $\\rightarrow$ \`B\` and \`B\` $\\rightarrow$ \`A\` concurrently deadlocks unless locks are acquired in canonical order (\`min(id1, id2)\` then \`max(id1, id2)\`)!
- **Optimistic Concurrency (CAS / Version Column)**:
  - Read \`(seat_status, version=3)\` $\\rightarrow$ \`UPDATE seats SET status='BOOKED', version=4 WHERE id=? AND version=3\` (zero long-held DB locks, retries on conflict)
- **Distributed Seat Hold (TTL Lease)**: Hold seat for 10 mins via Redis \`SET seat:A1 user_9 NX EX 600\` before payment confirmation
- **Producer-Consumer (\`BlockingQueue\`)**: Decouples fast event producers from bounded worker thread pools with built-in backpressure

## 5. Classic Machine Coding Blueprints
### 1. Thread-Safe LRU Cache ($O(1)$)
- **Data Structures**: **HashMap** (\`key\` $\\rightarrow$ \`Node\`) + **Doubly Linked List** (\`head\`/\`tail\` sentinels for $O(1)$ move-to-front & tail eviction)
- **Thread-Safe LRU Implementation**:
  \`\`\`python
  from collections import OrderedDict
  import threading

  class ThreadSafeLRUCache:
      def __init__(self, capacity: int):
          self.cap = capacity
          self.cache = OrderedDict()
          self.lock = threading.Lock()

      def get(self, key: str):
          with self.lock:
              if key not in self.cache:
                  return -1
              # [KEY IDEA] Move accessed key to MRU end in O(1) while holding mutex lock:
              [hl]self.cache.move_to_end(key)[/hl]
              return self.cache[key]

      def put(self, key: str, val: int) -> None:
          with self.lock:
              if key in self.cache:
                  [hl]self.cache.move_to_end(key)[/hl]
              self.cache[key] = val
              if len(self.cache) > self.cap:
                  # [KEY IDEA] Pop oldest (LRU) item from front in O(1):
                  [hl]self.cache.popitem(last=False)[/hl]
  \`\`\`
### 2. Parking Lot System
- **Entities**: \`ParkingLot\` (Singleton) $\\rightarrow$ \`Floor[]\` $\\rightarrow$ \`ParkingSpot\` (\`Compact\`, \`Large\`, \`EV\`) $\\rightarrow$ \`Ticket\`
- **Patterns**: **Strategy** (\`SpotAllocationStrategy\`: nearest-entry via Min-Heap; \`PricingStrategy\`), **Factory** (\`VehicleFactory\`)
- **Concurrency**: Lock per \`ParkingSpot\` or atomic CAS \`spot.tryOccupy()\` so two cars entering simultaneous gates never get the same spot
### 3. Splitwise (Expense Sharing)
- **Entities**: \`User\`, \`Group\`, \`Expense\`, \`Split\` (\`EqualSplit\`, \`ExactSplit\`, \`PercentSplit\`)
- **Patterns**: **Strategy** for split validation + balance graph (\`balance[u1][u2]\`)
- **Simplify Debts Algorithm**: Compute net balance per user $\\rightarrow$ greedily match largest creditor (\`Max-Heap\`) with largest debtor (\`Min-Heap\`) to minimize total transactions
### 4. Elevator System
- **Entities**: \`ElevatorController\`, \`ElevatorCar\`, \`Request\` (\`floor\`, \`direction\`), \`Door\`, \`Display\`
- **Scheduling Strategy**: **SCAN / LOOK Algorithm** (serve all requests in current direction before reversing) + **Dispatcher** selecting closest idle or same-direction car
### 5. Movie Ticket Booking (BookMyShow)
- **Entities**: \`City\`, \`Theatre\`, \`Screen\`, \`Show\`, \`ShowSeat\` (\`AVAILABLE\`, \`LOCKED\`, \`BOOKED\`), \`Booking\`, \`Payment\`
- **Concurrency**: Lock \`ShowSeat\` list in sorted \`seat_id\` order with **TTL lease** (\`10 mins\`); confirm payment $\\rightarrow$ transition \`LOCKED\` $\\rightarrow$ \`BOOKED\`, or auto-release on timeout
### 6. Vending Machine (State Pattern)
- **States**: \`IdleState\` $\\rightarrow$ \`HasMoneyState\` $\\rightarrow$ \`DispensingState\` $\\rightarrow$ \`OutOfStockState\`
- **Why State Pattern Wins**: Calling \`pressButton()\` in \`IdleState\` rejects cleanly, while \`pressButton()\` in \`HasMoneyState\` validates inventory, computes change, and transitions to \`DispensingState\`
### 7. Tic-Tac-Toe / Board Game ($O(1)$ Win Check)
- **Entities**: \`Board\`, \`Player\`, \`Piece\` (\`X\`/\`O\`), \`GameController\`
- **$O(1)$ Win Detection**: Maintain \`rows[N]\`, \`cols[N]\`, \`diag\`, \`antiDiag\` integer counters (\`+1\` for Player 1, \`-1\` for Player 2); a player wins immediately when \`abs(counter) == N\`!
### 8. Logging Framework (Chain + Observer + Singleton)
- **Patterns**: **Singleton** \`Logger\` + **Chain of Responsibility** (\`DebugHandler\` $\\rightarrow$ \`InfoHandler\` $\\rightarrow$ \`ErrorHandler\`) + **Observer** appenders (\`ConsoleAppender\`, \`FileAppender\`, \`AsyncQueueAppender\`)
`;
