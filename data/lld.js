// Auto-generated from subjects/lld-prep.md - 100% Offline Zero-CORS safe
window.SYNAPSE_DATA = window.SYNAPSE_DATA || {};
window.SYNAPSE_DATA['lld'] = `---
markmap:
  colorFreezeLevel: 2
  initialExpandLevel: 2
  maxWidth: 360
---

# 🧩 Low-Level System Design (LLD)

## 1. OOP Foundations & Design Thinking
### Core OOP Pillars in Machine Coding
- **Encapsulation**: Hide mutable internal state behind validated methods (\`balance\` mutated only via \`deposit()\` / \`withdraw()\`)
- **Abstraction**: Expose clean interfaces (\`PaymentProcessor.pay()\`) while hiding provider-specific SDKs
- **Composition over Inheritance**: Favor \`has-a\` injected strategies (\`Car\` has \`Engine\`) over deep inheritance trees that break when requirements diverge
### LLD Interview 5-Step Framework
- **1. Clarify Requirements & Entities**: Actors, core use cases, edge cases, concurrency needs
- **2. Identify Core Classes & Interfaces**: Nouns $\\rightarrow$ Classes; Verbs $\\rightarrow$ Methods
- **3. Apply Patterns & SOLID**: Decouple volatile rules (pricing, notifications, eviction) via interfaces
- **4. Handle Concurrency & State**: Locks, atomic transitions, thread-safe collections
- **5. Walk Through Extensibility**: Show how adding a new payment mode or vehicle type needs **zero** edits to existing code

## 2. SOLID Principles (With Interview Traps)
### The 5 Principles
- **S — Single Responsibility (SRP)**: One class = one reason to change (separate \`OrderValidator\`, \`OrderRepository\`, \`EmailNotifier\`)
- **O — Open/Closed (OCP)**: Open for extension, closed for modification — add new discount rules via a \`DiscountStrategy\` interface instead of growing \`if/elif\` chains
- **L — Liskov Substitution (LSP)**: Subtypes must honor parent contracts without throwing unexpected exceptions (\`Square\` inheriting \`Rectangle.setWidth()\` violates LSP!)
- **I — Interface Segregation (ISP)**: Split fat interfaces (\`Worker.work()\`, \`eat()\`) into focused roles (\`Workable\`, \`Feedable\`) so \`Robot\` isn't forced to implement \`eat()\`
- **D — Dependency Inversion (DIP)**: High-level business logic depends on abstractions (\`PaymentGateway\` interface), not concrete \`StripeClient\`

## 3. Essential Design Patterns
### Creational Patterns
- **Singleton (Thread-Safe Double-Checked Locking)**: Ensures 1 shared config/pool instance; beware global hidden state in unit tests!
- **Factory / Abstract Factory**: Centralizes object creation (\`NotificationFactory.create("SMS")\`) so callers stay decoupled from concrete classes
- **Builder**: Constructs complex objects with many optional parameters cleanly (\`HttpRequest.builder().url(...).timeout(5).build()\`)
### Structural Patterns
- **Adapter**: Bridges incompatible interfaces (wrapping legacy \`OldXmlParser\` behind \`JsonParser\`)
- **Decorator**: Dynamically wraps objects to stack behaviors (\`BufferedReader(FileReader(...))\`, Coffee + Milk + Sugar) without subclass explosion
- **Facade / Proxy**: Facade simplifies a complex subsystem; Proxy adds lazy loading, caching, or access control transparently
### Behavioral Patterns
- **Strategy** *(Most Asked in LLD!)*: Swaps algorithms at runtime (\`PricingStrategy\`: \`HourlyPricing\` vs \`SurgePricing\` vs \`WeekendPricing\`)
- **Observer (Pub/Sub)**: Decouples state changes from listeners (Stock ticker notifying \`MobileAlert\` & \`DashboardUI\`)
- **State**: Models finite state machines cleanly (Vending Machine / Order lifecycle: \`Idle\` $\\rightarrow$ \`HasMoney\` $\\rightarrow$ \`Dispensing\`) — eliminates giant \`switch(state)\` blocks
- **Command**: Encapsulates actions as objects (\`execute()\`, \`undo()\`) for Undo/Redo stacks and job queues
- **Strategy + Factory Pattern in Python**:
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

## 4. Concurrency & Thread-Safe LLD
### Locking & Synchronization
- **Fine-Grained Locking**: Lock per \`slot_id\` or \`account_id\` (ordered by ID to prevent **deadlocks**) instead of 1 coarse global lock
- **Optimistic Concurrency (CAS / Version Column)**: Read \`(seat_status, version=3)\` $\\rightarrow$ \`UPDATE seats SET status='BOOKED', version=4 WHERE id=? AND version=3\` — ideal for Ticketmaster/BookMyShow seat locking!
- **TTL / Distributed Lease**: Hold seat for 10 mins with Redis \`SET key val NX EX 600\` before confirming payment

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
### 3. Splitwise (Expense Sharing)
- **Entities**: \`User\`, \`Group\`, \`Expense\`, \`Split\` (\`EqualSplit\`, \`ExactSplit\`, \`PercentSplit\`)
- **Patterns**: **Strategy** for split validation + balance sheet graph (\`balance[u1][u2]\`); **Simplify Debts** via Min-Heap / Max-Heap greedy matching of net positive vs net negative balances
### 4. Elevator System
- **Entities**: \`ElevatorController\`, \`ElevatorCar\`, \`Request\` (\`floor\`, \`direction\`), \`Door\`, \`Display\`
- **Scheduling Strategy**: **SCAN / LOOK Algorithm** (serve all requests in current direction before reversing) + **Dispatcher** selecting closest idle/same-direction car
### 5. Rate Limiter Library (In-Process)
- **Patterns**: **Strategy** (\`TokenBucket\` vs \`SlidingWindowCounter\`) + **Factory** + per-user \`ReentrantLock\` / \`AtomicReference\` for thread safety
`;
