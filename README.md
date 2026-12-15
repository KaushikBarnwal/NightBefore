# 🌙 NightBefore
### The Last Tab You Open Before a Tech Interview
*(Python • Java • DSA • Operating Systems • Computer Networking • SQL & Databases • Full-Stack Web • Docker & K8s • GenAI, RAG, LangChain & LangGraph)*

[![Live Demo](https://img.shields.io/badge/Live_Demo-GitHub_Pages-38bdf8?style=for-the-badge&logo=github)](https://kaushikbarnwal.github.io/SynapseFlow/)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-22c55e?style=for-the-badge)](index.html)
[![License: MIT](https://img.shields.io/badge/License-MIT-a855f7?style=for-the-badge)](LICENSE)

**NightBefore** is an interactive visual mindmap & active-recall engine designed to help you revise computer science fundamentals fast right before technical interviews. 

Instead of flipping through 50-page PDFs or flat Notion checklists, NightBefore turns dense engineering concepts into organic, expandable mindmaps with instant active-recall testing, multi-line syntax cheatsheets, and a dark-neon terminal aesthetic.

👉 **Try it live here:** [https://kaushikbarnwal.github.io/SynapseFlow/](https://kaushikbarnwal.github.io/SynapseFlow/)

---

## 💡 Why I Built This

When prepping for tech interviews across multiple domains (Python, Java, OS, Networks, Databases, DevOps & Tooling), I ran into three big frustrations:

1. **Information Overload**: Traditional docs are linear and flat. You lose sight of the big picture and forget how low-level OS memory maps to the JVM Heap or DB Buffer Pools.
2. **Passive Reading vs. Active Recall**: Staring at solved answers tricks your brain into thinking you know it. I needed a tool that hides the answers by default and forces me to explain the mechanics before expanding.
3. **Setup Friction**: I wanted an app that anyone (including interviewers or peers) can open with a single click—no `npm install`, no Docker containers, no CORS configuration, and 100% offline-ready.

So I engineered NightBefore.

---

## 🚀 How to Use NightBefore

I designed the project with two distinct workflows:

```mermaid
flowchart TD
    Start["🌙 NightBefore Knowledge Base"] --> OptionA["🌐 1. Live Web Studio (Instant & Zero-Setup)"]
    Start --> OptionB["💻 2. Inside VS Code (For Editing & Writing Notes)"]
    OptionA --> A1["Open index.html in any browser or visit GitHub Pages:
• Collapsible subject sidebar
• Instant search across all nodes ( / )
• Active Recall mode ( R )
• Vibrant syntax highlighter"]
    OptionB --> B1["Install 'Markmap' extension in VS Code:
• Open any file in subjects/
• Click 'Open as markmap' icon
• Edit notes with live graph rendering"]
```

### 1. 🌐 The Web Studio *(Best for Studying & Sharing)*
- **Live on GitHub Pages**: [https://kaushikbarnwal.github.io/SynapseFlow/](https://kaushikbarnwal.github.io/SynapseFlow/)
- **Run Locally**: Clone the repo and double-click **[`index.html`](index.html)** in any browser. It runs completely standalone with zero build steps or server setup.

### 2. 💻 Inside VS Code *(Best for Taking Notes)*
If you want to read or expand on my markdown roadmaps directly in your editor:
1. Install the **`Markmap`** extension in VS Code (`gerald.markmap`).
2. Open any subject file in [`subjects/`](subjects/) (e.g. [`subjects/sql-prep.md`](subjects/sql-prep.md)).
3. Click the **Open as markmap** button in the top-right corner of the tab.
4. You get an interactive visual tree right next to your code editor!

---

## 🛠️ My Tech Stack & Architectural Decisions

I intentionally kept the stack lightweight, robust, and dependency-free:

| Layer | Technology | Why I Chose It |
| :--- | :--- | :--- |
| **Core Web App** | **Vanilla JavaScript (ES6+) & HTML5** | I deliberately avoided React/Next.js. Since the mindmap requires direct SVG canvas manipulation via D3.js, skipping a virtual DOM keeps the bundle under 150KB and delivers native 60fps pan/zoom performance. |
| **Design System** | **Vanilla CSS3** | Custom dark-mode glassmorphism (`Plus Jakarta Sans`, `JetBrains Mono`, CSS variables, smooth cubic-bezier transitions, and glowing neon accents). |
| **Mindmap Engine** | **D3.js (v7) + Markmap** | Powers the dynamic vector layout, zoom/pan drag physics, and node expansion states. |
| **Custom Graph Math** | **[`markmap-view.js`](markmap-view.js)** | I patched the line-routing calculations so the branch curves connect symmetrically to the exact vertical center of node circles, preventing text uplift. |
| **Syntax Highlighting** | **Highlight.js (`hljs`)** | Custom neon palette for Python, Java, and SQL keywords, classes, functions, strings, and trap snippets. |
| **Data Architecture** | **Modular Offline Scripts (`data/*.js`)** | **Zero-CORS Scalable Architecture**: Curricula are decoupled into standalone data modules (`data/*.js`) compiled from raw Markdown. By loading via standard `<script>` tags, the studio functions 100% offline under `file:///` without CORS errors and scales smoothly to 30K+ LOC. |

---

## 📂 Project Structure

```text
SynapseFlow/
├── subjects/                     # 📚 Raw Markdown curricula (edit freely in VS Code!)
│   ├── java-prep.md              # Java internals, JVM memory, Concurrency & Collections
│   ├── python-prep.md            # Python data model, GIL, OOP, Generators & Memory
│   ├── os-prep.md                # Operating Systems, CPU scheduling, Virtual Memory & Locks
│   ├── networking-prep.md        # Computer Networks, OSI layers, TCP/UDP & Protocols
│   ├── sql-prep.md               # SQL, DDL/DML, Execution Order, Joins & PL/SQL
│   ├── dsa-prep.md               # Data Structures Theory (Basics, Moderate & Advanced)
│   ├── git-prep.md               # Git 3 Trees, Object Model, Fast-Forward/Rebase & Recovery
│   ├── docker-prep.md            # Docker Namespaces, Cgroups, Multi-Stage Builds & Compose
│   ├── k8s-prep.md               # Kubernetes Control Plane, Worker Nodes, Networking & Storage
│   ├── postman-prep.md           # Postman HTTP/REST, Auth, Token Chaining & Newman CI
│   ├── js-ts-prep.md             # JavaScript & TypeScript: V8, Event Loop, Closures & Type System
│   └── html-css-prep.md          # HTML5 & Modern CSS: Semantic Web, Box Model, Grid, Flexbox & CRP
├── data/                         # ⚡ Modular Offline Data Scripts (100% Zero-CORS safe)
│   ├── java.js                   # Compiled Java curriculum module
│   ├── python.js                 # Compiled Python curriculum module
│   ├── os.js                     # Compiled Operating Systems module
│   ├── networking.js             # Compiled Computer Networks module
│   ├── sql.js                    # Compiled Databases & SQL module
│   ├── dsa.js                    # Compiled Data Structures Theory module
│   ├── git.js                    # Compiled Git & GitHub module
│   ├── docker.js                 # Compiled Docker & Containers module
│   ├── k8s.js                    # Compiled Kubernetes module
│   ├── postman.js                # Compiled Postman & API Lifecycle module
│   ├── js-ts.js                  # Compiled JavaScript & TypeScript module
│   └── html-css.js               # Compiled HTML5 & Modern CSS module
├── sync-data.js                  # 🔄 Auto-compiler: syncs subjects/*.md -> data/*.js
├── index.html                    # 🎨 Standalone Web Studio (Double-click & run!)
├── markmap-view.js               # ⚡ Engine with my centered link-curve alignment patch
└── README.md                     # 📖 Project documentation & study guide
```

---

## 🗂️ What's Covered in the Curricula (`subjects/`)

| Subject | Source File | Core Topics & Syntax Traps Covered |
| :--- | :--- | :--- |
| **Python** | **[`subjects/python-prep.md`](subjects/python-prep.md)** | `==` vs `is`, Method types (`self`/`cls`/static), `__new__` vs `__init__`, Generators, Decorators, GIL, Concurrency models (`threading` vs `multiprocessing` vs `asyncio`), mutable default argument trap. |
| **Java & JVM** | **[`subjects/java-prep.md`](subjects/java-prep.md)** | `==` vs `.equals()`, Abstract Class vs Interface, Overload vs Override (`vtable`), JVM Memory (Heap/Stack/Metaspace), Garbage Collectors (G1/ZGC), Concurrency (`ReentrantLock`, `volatile`). |
| **Operating Systems** | **[`subjects/os-prep.md`](subjects/os-prep.md)** | Process vs Thread memory, CPU Scheduling (CFS, Round Robin), Virtual Memory, TLB, Page Fault mechanics, Deadlocks (Coffman conditions), Mutex vs Semaphore. |
| **Computer Networks** | **[`subjects/networking-prep.md`](subjects/networking-prep.md)** | OSI 7 Layers, Key Protocols (DNS, DHCP, ARP, TCP 3-Way Handshake, UDP, HTTP/1.1 vs HTTP/2 vs HTTP/3, WebSockets, TLS 1.3), CIDR Subnetting math. |
| **SQL & Databases** | **[`subjects/sql-prep.md`](subjects/sql-prep.md)** | DDL vs DML (`TRUNCATE` vs `DELETE`), Query Execution Order, All Joins & Anti-Joins, Normalization (1NF-BCNF, OLTP vs OLAP), PL/SQL (Procedures, Triggers, Cursors), B+ Trees, ACID & Isolation. |
| **Data Structures (Theory)** | **[`subjects/dsa-prep.md`](subjects/dsa-prep.md)** | Complexity Asymptotics, Cache Locality, Dynamic Arrays, Circular Deque, HashMap collisions & treeification, BST deletions, Heaps Floyd construction, Self-balancing (AVL & Red-Black), DSU, Tries, B/B+ Trees, LRU/LFU cache, Bloom Filters. |
| **Git & GitHub** | **[`subjects/git-prep.md`](subjects/git-prep.md)** | 3 Trees Architecture (Working, Staging, HEAD), Object Storage (Blob, Tree, Commit, Tag), Fast-Forward vs 3-Way Merge, Merge vs Rebase, Soft/Mixed/Hard Reset, `git reflog` disaster recovery, `git bisect`, Branch Protection & PR workflows. |
| **Docker & Containers** | **[`subjects/docker-prep.md`](subjects/docker-prep.md)** | Container vs VM, Linux Namespaces & Cgroups, UnionFS/Overlay2, Image layer caching, `CMD` vs `ENTRYPOINT`, `COPY` vs `ADD`, Multi-stage builds, Volumes vs Bind Mounts, Network drivers, Docker Compose orchestration, Security & non-root containers. |
| **Kubernetes (K8s)** | **[`subjects/k8s-prep.md`](subjects/k8s-prep.md)** | Control Plane (`kube-apiserver`, `etcd` Raft quorum, `kube-scheduler` 2-phase filtering/scoring, `controller-manager`), Worker nodes (`kubelet`, `kube-proxy` iptables/IPVS), Deployments vs StatefulSets vs DaemonSets, Probes, Services, Ingress, PV/PVC/StorageClasses, and Forensics (`CrashLoopBackOff`, `OOMKilled`). |
| **Postman & APIs** | **[`subjects/postman-prep.md`](subjects/postman-prep.md)** | REST Constraints, Idempotency & Safety (`PUT` vs `PATCH`), HTTP Status Code taxonomy, Bearer JWT & OAuth 2.0 PKCE, Pre-request & Chai.js Test scripts, Dynamic Token Chaining, Mock Servers, Newman CLI headless CI/CD automation, and CORS preflight forensics. |
| **JavaScript & TS** | **[`subjects/js-ts-prep.md`](subjects/js-ts-prep.md)** | V8 Engine pipeline (Ignition bytecode, TurboFan JIT, Hidden Classes & Inline Caching), Event Loop & Microtask Queue starvation, Execution Contexts & Temporal Dead Zone (TDZ), 4 Rules of `this` binding, Prototypal Inheritance & prototype chain lookups, Closures & Memory Leaks, Hand-written Polyfills (`debounce`, `throttle`, `deepClone`), TypeScript Type System (`infer`, Conditional Types, Mapped Types, Discriminated Unions), and Critical Rendering Path (CRP, Reflow vs Repaint). |
| **HTML5 & Modern CSS** | **[`subjects/html-css-prep.md`](subjects/html-css-prep.md)** | Semantic tags, Forms & accessible labels, WAI-ARIA & native `<dialog>`, `content-box` vs `border-box`, Margin Collapse rules, Block Formatting Context (BFC), Stacking Context (`z-index`), Specificity vector `(Inline, ID, Class, Element)`, `@layer` cascade layers, `:has()`, `:is()` vs `:where()`, Flexbox axis & sizing algorithm (`flex: 1` vs `flex: auto`), CSS Grid (`repeat(auto-fit, minmax(...))`, `subgrid`), Container Queries (`@container`), Fluid typography `clamp()`, Critical Rendering Path (CRP), Reflow vs Repaint vs Compositing, `will-change`, and `content-visibility`. |

---

## ⌨️ Studio Shortcuts (Built for Speed)

When studying in the web studio, navigate topics with quick hotkeys and modal chords:

| Key | Action |
| :---: | :--- |
| `1` → `A` / `B` | **Languages & Runtimes**: `1` then `A` for Java, `1` then `B` for Python |
| `2` → `A` / `B` / `C` | **CS Core Systems**: `2` then `A` for OS, `2` then `B` for Networks, `2` then `C` for SQL |
| `3` → `A` / `B` / `C` | **Data Structures & Algo**: `3` then `A` for DS Theory, `B` for Code *(Soon)*, `C` for Algo *(Soon)* |
| `4` → `A` / `B` / `C` / `D` | **Modern Tooling & Infra**: `4` then `A` for Git, `B` for Docker, `C` for K8s, `D` for Postman |
| `5` → `A` / `B` | **Full-Stack & Web Ecosystem**: `5` then `A` for JS/TS, `B` for HTML/CSS |
| `/` | Jump straight to the **Search Bar** |
| `R` | Toggle **Active Recall Mode** (collapses leaf answers for self-testing) |
| `F` | **Fit & Center** the mindmap to the screen |
| `Ctrl + B` | Toggle the **Subject Sidebar** |
| `Esc` | Disarm chord navigation or exit search |

---

## 🧠 My 3-Step Active Recall Study Routine

Here is the exact method I use to study and retain these concepts:

1. **Step 1 — The Macro Scaffold**: I start at depth `L1` or `L2` to absorb the bird's-eye view of how the domain is structured.
2. **Step 2 — Prompt & Self-Test**: I press `R` to turn on Active Recall. I look at a topic title (like *“`__new__` vs `__init__`”* or *“`TRUNCATE` vs `DELETE`”*), explain the internal mechanics out loud in 60 seconds, and then click the node to verify my answer.
3. **Step 3 — Cross-Domain Neural Linking**: I connect the dots across different subjects:
   - OS Virtual Memory ⟷ JVM Heap/Metaspace ⟷ DB Buffer Pool
   - OS Kernel Threads ⟷ Java Virtual Threads ⟷ Python GIL
   - OS Mutex/Semaphores ⟷ Java `synchronized` ⟷ SQL Row-Level Locks
   - Network Sockets ⟷ OS IPC ⟷ Python Asyncio Event Loop

---

## 👤 Author

**Kaushik Barnwal**  
- 🌐 Live Project: [https://kaushikbarnwal.github.io/SynapseFlow/](https://kaushikbarnwal.github.io/SynapseFlow/)
- ⭐ If you find this project helpful for your own interview preparation, feel free to star the repo!
