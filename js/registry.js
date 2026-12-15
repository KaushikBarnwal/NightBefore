/**
 * NightBefore Curriculum Registry
 * Single source of truth for all divisions, subjects, SVG icons, chord keys, and HUD labels.
 * Adding a new subject only requires adding an entry here + creating subjects/<id>-prep.md.
 */
window.SYNAPSE_REGISTRY = [
  {
    id: 'languages',
    key: '1',
    title: 'Languages & Runtimes',
    tooltip: 'Languages & Runtimes (Press 1)',
    defaultOpen: true,
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <polyline points="16 18 22 12 16 6" stroke="#38bdf8"/>
      <polyline points="8 6 2 12 8 18" stroke="#38bdf8"/>
    </svg>`,
    subjects: [
      {
        id: 'java',
        key: 'A',
        name: 'Java & JVM',
        desc: 'OOP, JVM & Concurrency',
        tooltip: 'Java: OOP, JVM, Concurrency (Press 1 then A)',
        hudLabel: 'Java & JVM Ecosystem Roadmap',
        icon: `<svg viewBox="18 0 92 128" xmlns="http://www.w3.org/2000/svg">
          <path fill="#f97316" d="M69.802 61.271c6.025 6.935-1.58 13.17-1.58 13.17s15.289-7.891 8.269-17.777c-6.559-9.215-11.587-13.792 15.635-29.58 0 .001-42.731 10.67-22.324 34.187z"/>
          <path fill="#ef4444" d="M76.491 1.587S89.459 14.563 64.188 34.51c-20.266 16.006-4.621 25.13-.007 35.559-11.831-10.673-20.509-20.07-14.688-28.815C58.041 28.42 81.722 22.195 76.491 1.587z"/>
          <path fill="#38bdf8" d="M47.617 98.12s-4.767 2.774 3.397 3.71c9.892 1.13 14.947.968 25.845-1.092 0 0 2.871 1.795 6.873 3.351-24.439 10.47-55.308-.607-36.115-5.969zm-2.988-13.665s-5.348 3.959 2.823 4.805c10.567 1.091 18.91 1.18 33.354-1.6 0 0 1.993 2.025 5.132 3.131-29.542 8.64-62.446.68-41.309-6.336z"/>
          <path fill="#0284c7" d="M102.123 108.229s3.529 2.91-3.888 5.159c-14.102 4.272-58.706 5.56-71.094.171-4.451-1.938 3.899-4.625 6.526-5.192 2.739-.593 4.303-.485 4.303-.485-4.953-3.487-32.013 6.85-13.743 9.815 49.821 8.076 90.817-3.637 77.896-9.468zM49.912 70.294s-22.686 5.389-8.033 7.348c6.188.828 18.518.638 30.011-.326 9.39-.789 18.813-2.474 18.813-2.474s-3.308 1.419-5.704 3.053c-23.042 6.061-67.544 3.238-54.731-2.958 10.832-5.239 19.644-4.643 19.644-4.643zm40.697 22.747c23.421-12.167 12.591-23.86 5.032-22.285-1.848.385-2.677.72-2.677.72s.688-1.079 2-1.543c14.953-5.255 26.451 15.503-4.823 23.725 0-.002.359-.327.468-.617z"/>
          <path fill="#38bdf8" d="M52.214 126.021c22.476 1.437 57-.8 57.817-11.436 0 0-1.571 4.032-18.577 7.231-19.186 3.612-42.854 3.191-56.887.874 0 .001 2.875 2.381 17.647 3.331z"/>
        </svg>`
      },
      {
        id: 'python',
        key: 'B',
        name: 'Python & CPython',
        desc: 'Internals, GIL & Traps',
        tooltip: 'Python: Internals, GIL, Traps (Press 1 then B)',
        hudLabel: 'Python & CPython Internals Roadmap',
        icon: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M11.9 2c-3.3 0-5.2.4-5.2 2.4v2.5h5.3v.8H4.8C2.6 7.7 1.5 9.2 1.5 12.3c0 3.2 1.4 4.6 3.6 4.6h1.8v-2.3c0-2.3 2.1-4.3 4.5-4.3h5.4c2 0 3.6-1.5 3.6-3.4V4.4C20.4 2.5 16.3 2 11.9 2zm-2.9 1.7a1 1 0 1 1 0 2 1 1 0 0 1 0-2z" fill="#387EB8"/>
          <path d="M12.1 22c3.3 0 5.2-.4 5.2-2.4v-2.5h-5.3v-.8h7.2c2.2 0 3.3-1.5 3.3-4.6 0-3.2-1.4-4.6-3.6-4.6h-1.8v2.3c0 2.3-2.1 4.3-4.5 4.3H7.2c-2 0-3.6 1.5-3.6 3.4v2.5C3.6 21.5 7.7 22 12.1 22zm2.9-1.7a1 1 0 1 1 0-2 1 1 0 0 1 0 2z" fill="#FFE052"/>
        </svg>`
      },
      {
        id: 'cpp',
        key: 'C',
        name: 'C & C++ Systems',
        desc: 'Pointers, Memory & STL',
        tooltip: 'C & C++: Pointers, Memory & STL (Coming Soon)',
        soon: true,
        soonShort: 'C/C++',
        soonMessage: 'C & C++ Systems Programming module is coming soon!',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M16 8h4m-2-2v4m2 4h4m-2-2v4" stroke="#38bdf8"/>
          <path d="M10 9a4 4 0 0 0-8 0v6a4 4 0 0 0 8 0" stroke="#0284c7" stroke-width="2.2"/>
        </svg>`
      },
      {
        id: 'php',
        key: 'D',
        name: 'PHP & Zend Engine',
        desc: 'OPcache, Lifecycle & PSR',
        tooltip: 'PHP: OPcache, Lifecycle & PSR (Coming Soon)',
        soon: true,
        soonShort: 'PHP',
        soonMessage: 'PHP & Zend Engine module is coming soon!',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <ellipse cx="12" cy="12" rx="10" ry="6" stroke="#818cf8"/>
          <path d="M7 10v4m0-2h2a1 1 0 0 0 1-1v0a1 1 0 0 0-1-1H7zm5-2v4m0-1h1.5a1 1 0 0 0 1-1v0a1 1 0 0 0-1-1H12zm4 2v4" stroke="#a5b4fc"/>
        </svg>`
      }
    ]
  },
  {
    id: 'cscore',
    key: '2',
    title: 'CS Core Systems',
    tooltip: 'CS Core Systems (Press 2)',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <rect x="2" y="3" width="20" height="7" rx="1.5" stroke="#a855f7"/>
      <rect x="2" y="14" width="20" height="7" rx="1.5" stroke="#a855f7"/>
      <line x1="6" y1="6.5" x2="6.01" y2="6.5" stroke="#a855f7" stroke-width="2.5"/>
      <line x1="6" y1="17.5" x2="6.01" y2="17.5" stroke="#a855f7" stroke-width="2.5"/>
    </svg>`,
    subjects: [
      {
        id: 'os',
        key: 'A',
        name: 'Operating Systems',
        desc: 'Processes, Memory & TLB',
        tooltip: 'Operating Systems: Processes, TLB, Deadlocks (Press 2 then A)',
        hudLabel: 'Operating Systems & Kernel Roadmap',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="4" y="4" width="16" height="16" rx="2" stroke="#38bdf8"/>
          <rect x="8.5" y="8.5" width="7" height="7" rx="1" fill="rgba(56,189,248,0.25)" stroke="#38bdf8"/>
          <path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 15h3M1 9h3M1 15h3" stroke="#94a3b8"/>
        </svg>`
      },
      {
        id: 'networking',
        key: 'B',
        name: 'Computer Networks',
        desc: 'OSI, TCP/UDP & Protocols',
        tooltip: 'Networking: OSI, TCP/UDP, Protocols (Press 2 then B)',
        hudLabel: 'Computer Networks & Protocols Roadmap',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="4.5" r="2.5" stroke="#a855f7" fill="rgba(168,85,247,0.25)"/>
          <circle cx="4.5" cy="18" r="2.5" stroke="#a855f7" fill="rgba(168,85,247,0.25)"/>
          <circle cx="19.5" cy="18" r="2.5" stroke="#a855f7" fill="rgba(168,85,247,0.25)"/>
          <path d="M12 7v4.5m-2.2 2.2l-3.8 2.8m8.2-5l3.8 2.8" stroke="#c084fc"/>
          <circle cx="12" cy="13" r="1.5" fill="#a855f7"/>
        </svg>`
      },
      {
        id: 'sql',
        key: 'C',
        name: 'Databases & SQL',
        desc: 'B+ Trees, Joins & ACID',
        tooltip: 'SQL & Databases: B+ Trees, Joins, ACID (Press 2 then C)',
        hudLabel: 'SQL & Database Systems Roadmap',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <ellipse cx="12" cy="5" rx="8" ry="3" stroke="#38bdf8" fill="rgba(56,189,248,0.25)"/>
          <path d="M4 5v5c0 1.66 3.58 3 8 3s8-1.34 8-3V5" stroke="#38bdf8"/>
          <path d="M4 10v5c0 1.66 3.58 3 8 3s8-1.34 8-3v-5" stroke="#38bdf8"/>
          <path d="M4 15v4c0 1.66 3.58 3 8 3s8-1.34 8-3v-4" stroke="#38bdf8"/>
        </svg>`
      },
      {
        id: 'mongodb',
        key: 'D',
        name: 'MongoDB & NoSQL',
        desc: 'BSON, Aggregations & Shards',
        tooltip: 'MongoDB: BSON, Aggregations & Sharding (Press 2 then D)',
        hudLabel: 'MongoDB & NoSQL Internals Roadmap',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 2s-6 6-6 11c0 3.3 2.7 6 6 6s6-2.7 6-6c0-5-6-11-6-11z" stroke="#22c55e" fill="rgba(34,197,94,0.15)"/>
          <path d="M12 2v17" stroke="#4ade80"/>
        </svg>`
      },
      {
        id: 'postgres',
        key: 'E',
        name: 'PostgreSQL Engine',
        desc: 'MVCC, WAL, VACUUM & GIN',
        tooltip: 'PostgreSQL: MVCC, WAL, VACUUM & GIN (Press 2 then E)',
        hudLabel: 'PostgreSQL Engine Internals Roadmap',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 2C6.5 2 2 6.5 2 12c0 3.5 1.8 6.6 4.5 8.4V17c0-2.2 1.8-4 4-4h3c2.2 0 4 1.8 4 4v3.4c2.7-1.8 4.5-4.9 4.5-8.4 0-5.5-4.5-10-10-10z" stroke="#38bdf8"/>
          <circle cx="9" cy="9" r="1.5" fill="#38bdf8"/>
          <circle cx="15" cy="9" r="1.5" fill="#38bdf8"/>
        </svg>`
      },
      {
        id: 'mysql',
        key: 'F',
        name: 'MySQL & InnoDB',
        desc: 'Locking, Binlogs & Indexing',
        tooltip: 'MySQL: Locking, Binlogs & B+ Trees (Press 2 then F)',
        hudLabel: 'MySQL & InnoDB Internals Roadmap',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M3 13c3-3 7-4 10-2 2 1 3 4 5 4 1 0 2-1 3-2" stroke="#f59e0b"/>
          <path d="M13 11c1-2 3-3 5-3 2 0 3 1 3 3" stroke="#ea580c"/>
          <circle cx="7" cy="12" r="1" fill="#f59e0b"/>
        </svg>`
      }
    ]
  },
  {
    id: 'dsa',
    key: '3',
    title: 'Data Structures & Algo',
    tooltip: 'Data Structures & Algorithms (Press 3)',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="5" r="2.5" stroke="#22c55e"/>
      <circle cx="6" cy="18" r="2.5" stroke="#22c55e"/>
      <circle cx="18" cy="18" r="2.5" stroke="#22c55e"/>
      <path d="M10.5 7L7.5 15.5m6-8.5l3 8.5" stroke="#22c55e"/>
    </svg>`,
    subjects: [
      {
        id: 'dsa',
        key: 'A',
        name: 'DS Theory & Blueprint',
        desc: 'Basics, Moderate & Advanced',
        tooltip: 'DS Theory: Basics, Moderate & Advanced (Press 3 then A)',
        hudLabel: 'Data Structures (Theory & Blueprint) Roadmap',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="4" r="2.5" stroke="#22c55e" fill="rgba(34,197,94,0.25)"/>
          <circle cx="6" cy="12" r="2.5" stroke="#22c55e" fill="rgba(34,197,94,0.25)"/>
          <circle cx="18" cy="12" r="2.5" stroke="#22c55e" fill="rgba(34,197,94,0.25)"/>
          <circle cx="6" cy="20" r="2" stroke="#4ade80"/>
          <circle cx="18" cy="20" r="2" stroke="#4ade80"/>
          <path d="M12 6.5l-4.5 3.5m4.5-3.5l4.5 3.5M6 14.5v3.5M18 14.5v3.5" stroke="#4ade80"/>
        </svg>`
      },
      {
        id: 'dsa-code',
        key: 'B',
        name: 'DS Code & Operations',
        desc: 'Python, C++, Java & JS',
        tooltip: 'Data Structures: Code & Operations in Python, C++, Java, JS/TS (Press 3 then B)',
        defaultVariant: 'python',
        variants: {
          python: {
            dataId: 'dsa-code-python',
            label: 'Python',
            hudLabel: 'Data Structures: Code & Operations Roadmap in Python (Linear & Non-Linear)'
          },
          cpp: {
            dataId: 'dsa-code-cpp',
            label: 'C++',
            hudLabel: 'Data Structures: Code & Operations Roadmap in C++ (Linear & Non-Linear)'
          },
          java: {
            dataId: 'dsa-code-java',
            label: 'Java',
            hudLabel: 'Data Structures: Code & Operations Roadmap in Java (Linear & Non-Linear)'
          },
          js: {
            dataId: 'dsa-code-js',
            label: 'JS / TS',
            hudLabel: 'Data Structures: Code & Operations Roadmap in JavaScript / TS (Linear & Non-Linear)'
          }
        },
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="16 18 22 12 16 6" stroke="#facc15"/>
          <polyline points="8 6 2 12 8 18" stroke="#facc15"/>
          <line x1="14" y1="4" x2="10" y2="20" stroke="#94a3b8"/>
        </svg>`
      },
      {
        id: 'dsa-algo',
        key: 'C',
        name: 'Algorithm Design',
        desc: 'Python & Java Patterns',
        tooltip: 'Algorithm Design & Patterns in Python / Java (Press 3 then C)',
        defaultVariant: 'python',
        variants: {
          python: {
            dataId: 'dsa-algo-python',
            label: 'Python',
            hudLabel: 'Algorithm Design & Problem-Solving Patterns Roadmap (Python)'
          },
          java: {
            dataId: 'dsa-algo-java',
            label: 'Java',
            hudLabel: 'Algorithm Design & Problem-Solving Patterns Roadmap (Java)'
          }
        },
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" stroke="#facc15" fill="rgba(250,204,21,0.25)"/>
        </svg>`
      }
    ]
  },
  {
    id: 'tooling',
    key: '4',
    title: 'Modern Tooling & Infra',
    tooltip: 'Modern Tooling & Infrastructure (Press 4)',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" stroke="#f97316"/>
    </svg>`,
    subjects: [
      {
        id: 'git',
        key: 'A',
        name: 'Git & GitHub',
        desc: 'Architecture & CLI Mastery',
        tooltip: 'Git & GitHub: Architecture, Commands & Interviews (Press 4 then A)',
        hudLabel: 'Git & GitHub Architecture & CLI Roadmap',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="18" cy="18" r="3" stroke="#f97316" fill="rgba(249,115,22,0.2)"/>
          <circle cx="6" cy="6" r="3" stroke="#f97316" fill="rgba(249,115,22,0.2)"/>
          <circle cx="6" cy="18" r="3" stroke="#f97316" fill="rgba(249,115,22,0.2)"/>
          <path d="M6 9v6m8.5 3h.5m-3-1.5L6 12" stroke="#fb923c"/>
          <path d="M18 15V9a9 9 0 0 0-9-9" stroke="#f97316"/>
        </svg>`
      },
      {
        id: 'docker',
        key: 'B',
        name: 'Docker & Containers',
        desc: 'Images, Layers & Compose',
        tooltip: 'Docker: Architecture, Images & Compose (Press 4 then B)',
        hudLabel: 'Docker & Containerization Ecosystem Roadmap',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M22 13c-.5-1-1.5-1.5-3-1.5-1 0-2 .5-2.5 1.5-1.5-.5-3.5-.5-5 1-1-.5-2-.5-3 0-1.5-.5-3 0-4 1.5C3 16 5 20 12 20c7 0 9.5-3 10-7z" stroke="#38bdf8"/>
          <rect x="5" y="8" width="2.5" height="2" stroke="#38bdf8"/>
          <rect x="8.5" y="8" width="2.5" height="2" stroke="#38bdf8"/>
          <rect x="12" y="8" width="2.5" height="2" stroke="#38bdf8"/>
          <rect x="8.5" y="5" width="2.5" height="2" stroke="#38bdf8"/>
        </svg>`
      },
      {
        id: 'k8s',
        key: 'C',
        name: 'Kubernetes (K8s)',
        desc: 'Pods, Services & Clusters',
        tooltip: 'Kubernetes: Pods, Services & Control Plane (Press 4 then C)',
        hudLabel: 'Kubernetes (K8s) Architecture & Operations Roadmap',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="8" stroke="#3b82f6"/>
          <path d="M12 4v4m0 8v4M4 12h4m8 0h4" stroke="#60a5fa"/>
          <circle cx="12" cy="12" r="3" stroke="#3b82f6" fill="rgba(59,130,246,0.2)"/>
        </svg>`
      },
      {
        id: 'postman',
        key: 'D',
        name: 'Postman & APIs',
        desc: 'REST, Mocking & CI Tests',
        tooltip: 'Postman: REST, Token Chaining & Newman CI (Press 4 then D)',
        hudLabel: 'Postman & API Lifecycle Engineering Roadmap',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" stroke="#f97316"/>
          <line x1="4" y1="22" x2="4" y2="15" stroke="#f97316"/>
        </svg>`
      }
    ]
  },
  {
    id: 'web',
    key: '5',
    title: 'Full-Stack & Web',
    chordTitle: 'Full-Stack & Web Ecosystem',
    tooltip: 'Full-Stack & Web Ecosystem (Press 5)',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <rect x="2" y="3" width="20" height="14" rx="2" stroke="#38bdf8"/>
      <line x1="8" y1="21" x2="16" y2="21" stroke="#38bdf8"/>
      <line x1="12" y1="17" x2="12" y2="21" stroke="#38bdf8"/>
    </svg>`,
    subjects: [
      {
        id: 'js-ts',
        key: 'A',
        name: 'JavaScript & TS',
        desc: 'V8, Event Loop & Closures',
        tooltip: 'JavaScript & TypeScript: V8, Event Loop & Generics (Press 5 then A)',
        hudLabel: 'JavaScript & TypeScript Internals Roadmap',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="2" stroke="#facc15" fill="rgba(250,204,21,0.15)"/>
          <path d="M14 10v6m4-3a2 2 0 0 0-2-2h-1v5h1a2 2 0 0 0 2-2z" stroke="#facc15"/>
        </svg>`
      },
      {
        id: 'html-css',
        key: 'B',
        name: 'HTML5 & Modern CSS',
        desc: 'Flexbox, Grid & Layouts',
        tooltip: 'HTML5 & Modern CSS: Flexbox, Grid & Layouts (Press 5 then B)',
        hudLabel: 'HTML5 & Modern CSS Architecture Roadmap',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M4 3l2 15 6 3 6-3 2-15H4z" stroke="#f97316"/>
          <path d="M8 8h8M8 12h7l-.5 4-3.5 1-3.5-1" stroke="#38bdf8"/>
        </svg>`
      },
      {
        id: 'react',
        key: 'C',
        name: 'React Ecosystem',
        desc: 'Virtual DOM, Fiber & Hooks',
        tooltip: 'React: Virtual DOM, Fiber & Hooks (Press 5 then C)',
        hudLabel: 'React Ecosystem: Virtual DOM, Fiber, Hooks & Architecture Roadmap',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <ellipse cx="12" cy="12" rx="3" ry="9" stroke="#38bdf8"/>
          <ellipse cx="12" cy="12" rx="3" ry="9" transform="rotate(60 12 12)" stroke="#38bdf8"/>
          <ellipse cx="12" cy="12" rx="3" ry="9" transform="rotate(120 12 12)" stroke="#38bdf8"/>
          <circle cx="12" cy="12" r="1.5" fill="#38bdf8"/>
        </svg>`
      },
      {
        id: 'nextjs',
        key: 'D',
        name: 'Next.js & Full-Stack',
        desc: 'RSC, App Router & SSR',
        tooltip: 'Next.js: RSC, App Router & SSR (Coming Soon)',
        soon: true,
        soonShort: 'Next',
        soonMessage: 'Next.js Full-Stack module is coming soon!',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="9" stroke="#f8fafc"/>
          <path d="M9 16V8l8 9.5" stroke="#f8fafc"/>
          <path d="M15 8v4" stroke="#f8fafc"/>
        </svg>`
      },
      {
        id: 'vue',
        key: 'E',
        name: 'Vue.js Framework',
        desc: 'Reactivity, Pinia & Vue 3',
        tooltip: 'Vue.js: Reactivity, Pinia & Vue 3 (Press 5 then E)',
        hudLabel: 'Vue.js 3: Reactivity, Composition API, Pinia & Compiler Roadmap',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M2 3h4l6 10 6-10h4L12 21 2 3z" stroke="#22c55e"/>
          <path d="M6.5 3L12 12.5 17.5 3h-3L12 7.5 9.5 3h-3z" stroke="#10b981"/>
        </svg>`
      },
      {
        id: 'node',
        key: 'F',
        name: 'Node.js & Express',
        desc: 'Event-Driven I/O & REST',
        tooltip: 'Node.js & Express: Runtime, Event Loop & REST (Press 5 then F)',
        hudLabel: 'Node.js & Express: Runtime, Event Loop, Streams & Web Architecture Roadmap',
        icon: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 2.2L20.5 7.1V16.9L12 21.8L3.5 16.9V7.1L12 2.2Z" stroke="#22c55e" stroke-width="2" fill="rgba(34, 197, 94, 0.16)" stroke-linejoin="round"/>
          <path d="M12 6.5V17.5" stroke="#4ade80" stroke-width="2" stroke-linecap="round"/>
          <path d="M7.8 9.2L12 11.6L16.2 9.2" stroke="#86efac" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M7.8 14.8L12 12.4L16.2 14.8" stroke="#4ade80" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`
      },
      {
        id: 'django',
        key: 'G',
        name: 'Django & DRF',
        desc: 'MVT, ORM, Auth & APIs',
        tooltip: 'Django: MVT, ORM, Auth & DRF (Press 5 then G)',
        hudLabel: 'Django & DRF: MVT, ORM Optimization, Auth & APIs Roadmap',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="2" stroke="#10b981" fill="rgba(16,185,129,0.15)"/>
          <path d="M11 7v7a3 3 0 0 1-3 3M15 7v10" stroke="#10b981" stroke-width="2.2"/>
        </svg>`
      }
    ]
  },
  {
    id: 'ai',
    key: '6',
    title: 'Data Science & AI',
    chordTitle: 'Data Science, ML & AI',
    tooltip: 'Data Science, ML & AI (Press 6)',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 2a9 9 0 0 1 9 9c0 3.5-2 6.5-5 8v3H8v-3c-3-1.5-5-4.5-5-8a9 9 0 0 1 9-9z" stroke="#ec4899"/>
      <path d="M9 10h.01M15 10h.01M10 14h4" stroke="#f472b6"/>
    </svg>`,
    subjects: [
      {
        id: 'numpy',
        key: 'A',
        name: 'NumPy Computing',
        desc: 'Arrays, Broadcasting & Math',
        tooltip: 'NumPy: Arrays, Broadcasting & Math (Coming Soon)',
        soon: true,
        soonShort: 'NumPy',
        soonMessage: 'NumPy Numerical Computing module is coming soon!',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="4" y="4" width="7" height="7" stroke="#38bdf8"/>
          <rect x="13" y="4" width="7" height="7" stroke="#38bdf8"/>
          <rect x="4" y="13" width="7" height="7" stroke="#38bdf8"/>
          <rect x="13" y="13" width="7" height="7" stroke="#38bdf8"/>
        </svg>`
      },
      {
        id: 'pandas',
        key: 'B',
        name: 'Pandas DataFrames',
        desc: 'Indexing, GroupBy & Series',
        tooltip: 'Pandas: Indexing, GroupBy & Series (Coming Soon)',
        soon: true,
        soonShort: 'Pandas',
        soonMessage: 'Pandas Data Analysis module is coming soon!',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="2" stroke="#f43f5e"/>
          <line x1="3" y1="9" x2="21" y2="9" stroke="#f43f5e"/>
          <line x1="9" y1="3" x2="9" y2="21" stroke="#f43f5e"/>
        </svg>`
      },
      {
        id: 'viz',
        key: 'C',
        name: 'Matplotlib & Seaborn',
        desc: 'Statistical Plots & Heatmaps',
        tooltip: 'Matplotlib & Seaborn: Statistical Plots & Heatmaps (Coming Soon)',
        soon: true,
        soonShort: 'Viz',
        soonMessage: 'Matplotlib & Seaborn Visualization module is coming soon!',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <line x1="18" y1="20" x2="18" y2="10" stroke="#3b82f6" stroke-width="2.5"/>
          <line x1="12" y1="20" x2="12" y2="4" stroke="#06b6d4" stroke-width="2.5"/>
          <line x1="6" y1="20" x2="6" y2="14" stroke="#3b82f6" stroke-width="2.5"/>
        </svg>`
      },
      {
        id: 'sklearn',
        key: 'D',
        name: 'Scikit-Learn (ML)',
        desc: 'Pipelines, Trees & Metrics',
        tooltip: 'Scikit-Learn: Pipelines, Trees & Metrics (Coming Soon)',
        soon: true,
        soonShort: 'Sklearn',
        soonMessage: 'Scikit-Learn Machine Learning module is coming soon!',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="6" cy="6" r="3" stroke="#f59e0b"/>
          <circle cx="18" cy="18" r="3" stroke="#f59e0b"/>
          <path d="M8.5 8.5l7 7" stroke="#fbbf24"/>
          <circle cx="18" cy="6" r="2" stroke="#f59e0b"/>
        </svg>`
      },
      {
        id: 'tensorflow',
        key: 'E',
        name: 'TensorFlow & Keras',
        desc: 'Neural Nets & Backprop',
        tooltip: 'TensorFlow: Neural Nets, Backprop & Tensors (Coming Soon)',
        soon: true,
        soonShort: 'TensorFlow',
        soonMessage: 'TensorFlow & Deep Learning module is coming soon!',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 2l7 4v12l-7 4-7-4V6l7-4z" stroke="#ea580c"/>
          <path d="M12 6v12M5 8l7 4 7-4" stroke="#f97316"/>
        </svg>`
      }
    ]
  },
  {
    id: 'genai',
    key: '7',
    title: 'GenAI & Agentic AI',
    chordTitle: 'GenAI, RAG & Agentic AI',
    tooltip: 'GenAI & Agentic AI (Press 7)',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" stroke="#a855f7" fill="rgba(168,85,247,0.18)"/>
      <circle cx="19" cy="19" r="2" stroke="#38bdf8"/>
      <circle cx="5" cy="5" r="1.5" stroke="#ec4899"/>
    </svg>`,
    subjects: [
      {
        id: 'rag',
        key: 'A',
        name: 'RAG & Vector Search',
        desc: 'Embeddings, Chunking & Rerank',
        tooltip: 'RAG: Chunking, Vector DBs, Hybrid Search & Evals (Press 7 then A)',
        hudLabel: 'RAG & Vector Search Architecture Roadmap',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="10.5" cy="10.5" r="6" stroke="#38bdf8"/>
          <path d="M20 20l-4.2-4.2" stroke="#38bdf8"/>
          <path d="M8 10.5h5M10.5 8v5" stroke="#7dd3fc"/>
        </svg>`
      },
      {
        id: 'langchain',
        key: 'B',
        name: 'LangChain & LCEL',
        desc: 'Runnables, Tools & Memory',
        tooltip: 'LangChain: LCEL Pipes, Structured Output, Tools & Memory (Press 7 then B)',
        hudLabel: 'LangChain & LCEL Architecture Roadmap',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" stroke="#22c55e"/>
          <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" stroke="#4ade80"/>
        </svg>`
      },
      {
        id: 'langgraph',
        key: 'C',
        name: 'LangGraph & Agents',
        desc: 'StateGraph, Cycles & HITL',
        tooltip: 'LangGraph: Stateful Workflows, Checkpointing & Multi-Agent (Press 7 then C)',
        hudLabel: 'LangGraph & Stateful Agents Roadmap',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="6" cy="6" r="2.5" stroke="#a855f7" fill="rgba(168,85,247,0.2)"/>
          <circle cx="18" cy="6" r="2.5" stroke="#38bdf8" fill="rgba(56,189,248,0.2)"/>
          <circle cx="12" cy="18" r="2.5" stroke="#22c55e" fill="rgba(34,197,94,0.2)"/>
          <path d="M8.5 6h7M7 8.2l3.8 7.5M17 8.2l-3.8 7.5" stroke="#c084fc"/>
        </svg>`
      },
      {
        id: 'langsmith',
        key: 'D',
        name: 'LangSmith & LLMOps',
        desc: 'Tracing, Evals & Datasets',
        tooltip: 'LangSmith: Trace Trees, LLM-as-a-Judge & Monitoring (Coming Soon)',
        soon: true,
        soonShort: 'LangSmith',
        soonMessage: 'LangSmith & LLMOps Observability module is coming soon!',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" stroke="#f59e0b"/>
        </svg>`
      }
    ]
  },
  {
    id: 'sysdesign',
    key: '8',
    title: 'System Design',
    chordTitle: 'System Design (HLD & LLD)',
    tooltip: 'System Design: HLD & LLD (Press 8)',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <rect x="2" y="3" width="7" height="5" rx="1" stroke="#38bdf8"/>
      <rect x="15" y="3" width="7" height="5" rx="1" stroke="#a855f7"/>
      <rect x="8.5" y="16" width="7" height="5" rx="1" stroke="#22c55e"/>
      <path d="M5.5 8v3.5h13V8M12 11.5V16" stroke="#94a3b8"/>
    </svg>`,
    subjects: [
      {
        id: 'hld',
        key: 'A',
        name: 'High-Level Design',
        desc: 'Caching, Sharding & Queues',
        tooltip: 'HLD: Load Balancers, Redis, Sharding, Kafka & Blueprints (Press 8 then A)',
        hudLabel: 'High-Level System Design (HLD) Roadmap',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="5" r="2.5" stroke="#38bdf8"/>
          <circle cx="5" cy="18" r="2.5" stroke="#a855f7"/>
          <circle cx="19" cy="18" r="2.5" stroke="#22c55e"/>
          <path d="M12 7.5v3.5m-5.5 4.5L12 11l5.5 4.5" stroke="#7dd3fc"/>
        </svg>`
      },
      {
        id: 'lld',
        key: 'B',
        name: 'Low-Level Design',
        desc: 'SOLID, Patterns & Machine Coding',
        tooltip: 'LLD: SOLID, Design Patterns, Concurrency & Machine Coding (Press 8 then B)',
        hudLabel: 'Low-Level System Design (LLD) Roadmap',
        icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="3" width="8" height="8" rx="1.5" stroke="#a855f7"/>
          <rect x="13" y="13" width="8" height="8" rx="1.5" stroke="#38bdf8"/>
          <path d="M11 7h6v6" stroke="#c084fc"/>
        </svg>`
      }
    ]
  }
];
