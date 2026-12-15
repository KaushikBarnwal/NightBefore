// Auto-generated from subjects/hld-prep.md - 100% Offline Zero-CORS safe
window.SYNAPSE_DATA = window.SYNAPSE_DATA || {};
window.SYNAPSE_DATA['hld'] = `---
markmap:
  colorFreezeLevel: 2
  initialExpandLevel: 2
  maxWidth: 360
---

# 🏗️ High-Level System Design (HLD)

## 1. Scalability Fundamentals & Back-of-the-Envelope Math
### Vertical vs Horizontal Scaling
- **Vertical Scaling (Scale-Up)**: Bigger CPU/RAM/NVMe on 1 machine; zero code changes, hits hardware ceiling & creates Single Point of Failure (SPOF)
- **Horizontal Scaling (Scale-Out)**: Add commodity nodes behind a Load Balancer; requires **stateless services** (move sessions to Redis) & distributed data partitioning
### Capacity Estimation Rules (Interview Math)
- **QPS & Peak Traffic**: $\\text{QPS} = \\frac{\\text{DAU} \\times \\text{Avg Requests/Day}}{86400}$; size servers for **Peak QPS = $2\\times$–$3\\times$ Avg QPS** (e.g., 10M DAU × 10 reqs = ~1,150 Avg QPS → ~3,500 Peak QPS)
- **Storage & Bandwidth Math**:
  - 1M users × 1 KB/day = **1 GB/day** $\\approx$ **365 GB/year** ($\\times 3$ replication = **~1.1 TB/year**)
  - Bandwidth: $\\text{Peak QPS} \\times \\text{Avg Payload Size}$ (e.g., 3,500 req/s × 10 KB = **35 MB/s** = **280 Mbps**)
- **Latency Numbers Every Engineer Should Know**:
  - L1 Cache (~1 ns) < RAM (~100 ns) < NVMe SSD (~100 µs) < Same-DC Network (~0.5 ms) < Cross-Region (~50–150 ms)

## 2. Networking, Edge, Proxies & Real-Time Protocols
### DNS, CDN & Proxies
- **DNS & Anycast**: Resolves domain to nearest healthy edge POP; weighted/geo-routing for active-active multi-region failover
- **CDN (Pull vs Push)**:
  - **Pull CDN**: Caches on first miss via \`Cache-Control\` / \`ETag\` / TTL; ideal for high-traffic static & edge-cached reads
  - **Push CDN**: Origin pre-uploads assets; ideal for rarely changing large media/binaries
- **Forward Proxy vs Reverse Proxy**:
  - **Forward Proxy**: Sits in front of *clients* (hides client identity, corporate firewall/VPN)
  - **Reverse Proxy / API Gateway**: Sits in front of *servers* (TLS termination, JWT auth, rate limiting, request aggregation, HTTP $\\rightarrow$ gRPC translation)
### Load Balancing (L4 vs L7)
- **L4 (Transport — TCP/UDP)**: Routes by IP + Port without inspecting HTTP payload; ultra-fast packet forwarding, handles millions of connections
- **L7 (Application — HTTP/gRPC)**: Inspects headers, cookies, URL paths (\`/api/*\` vs \`/static/*\`), terminates TLS; enables canary & sticky routing
- **LB Algorithms**: Round Robin, Weighted RR, **Least Connections** (best for uneven request duration like DB queries/LLM streams), **Consistent Hashing** (best for stateful caches)
- **Health Checks & Graceful Drain**: Active \`/healthz\` probes + connection draining on deploy so in-flight requests don't drop
### Real-Time Communication Matrix
- **Protocol Selection Table**:
  | Protocol | Direction | Best For | Trade-Off / Gotcha |
  | :--- | :--- | :--- | :--- |
  | **Short / Long Polling** | Client $\\rightarrow$ Server | Simple low-frequency status checks | Header overhead / holds open threads |
  | **SSE (Server-Sent Events)** | Server $\\rightarrow$ Client (HTTP) | LLM token streaming, live feeds, stock tickers | Unidirectional only; easy auto-reconnect |
  | **WebSockets** | Full-Duplex Bidirectional | Chat apps, multiplayer games, live collab | Stateful connections (needs sticky LB / Redis pubsub) |
  | **gRPC (HTTP/2)** | Bidirectional Binary (Protobuf) | Internal microservice-to-microservice RPC | Compact & fast, not directly browser-native without gRPC-Web |

## 3. Caching & Distributed Memory
### Caching Strategies (Read & Write)
- **Cache-Aside (Lazy Loading)**: App checks Redis $\\rightarrow$ on miss, reads DB $\\rightarrow$ writes Redis (most common; app survives cache outage)
- **Read-Through / Write-Through**: Cache sits inline in front of DB; synchronous writes keep cache strongly fresh at cost of higher write latency
- **Write-Behind (Write-Back)**: Writes to cache immediately and flushes to DB asynchronously in batches (ultra-fast writes for counters/analytics, **risk of data loss** if cache crashes before flush!)
### Eviction Policies & Production Failure Traps
- **Eviction Policies**: **LRU** (recency), **LFU** (frequency — avoids full-scan cache pollution), **TTL** (staleness upper bound)
- **Cache Stampede (Thundering Herd)**: Hot key expires $\\rightarrow$ 10k concurrent requests hit DB simultaneously
  - **Fix**: Singleflight / distributed mutex lock on miss, **probabilistic early expiration**, or stale-while-revalidate
- **Cache Penetration**: Queries for non-existent IDs (\`id = -999\`) always miss cache and hammer DB
  - **Fix**: Cache \`null\` sentinel with short TTL + **Bloom Filter** in front of DB ($O(1)$ bitset check with zero false negatives!)
- **Cache Avalanche**: Many keys share the same TTL and expire together $\\rightarrow$ add random **TTL jitter** (\`base_ttl + rand(0, 60s)\`)
- **Hot Key Problem**: Single viral celebrity key saturates 1 Redis shard $\\rightarrow$ **local L1 in-memory cache** (short 5s TTL) + read-replica key splitting (\`key#1..N\`)

## 4. Databases, Storage Engines, Replication & Sharding
### B+ Tree vs LSM Tree Storage Engines
- **B+ Tree (Postgres, MySQL InnoDB)**: Mutable fixed-size pages on disk; **ultra-fast reads** ($O(\\log N)$) & range scans, slower random writes (in-place page splits + WAL)
- **LSM Tree (Cassandra, RocksDB, DynamoDB)**: Appends to WAL + in-memory **MemTable** $\\rightarrow$ flushes immutable **SSTables** $\\rightarrow$ background **Compaction**; **ultra-fast writes**, slightly slower reads (mitigated by per-SSTable **Bloom Filters**)
### SQL vs NoSQL Selection Matrix
- **Relational (Postgres/MySQL)**: ACID transactions, complex joins, strict schema, financial/inventory ledgers
- **Wide-Column / KV (Cassandra/DynamoDB)**: Massive write throughput, predictable partition-key lookups, horizontal scale
- **Document (MongoDB)**: Flexible evolving schemas, nested product catalogs
- **Time-Series / Search**: TimescaleDB/InfluxDB (metrics) | Elasticsearch/OpenSearch (inverted index full-text search)
### CAP / PACELC Theorem
- **CAP**: Under network partition (\`P\`), choose **CP** (Consistency — refuse stale writes, e.g., ZooKeeper/etcd/HBase) or **AP** (Availability — serve potentially stale data, e.g., Dynamo/Cassandra)
- **PACELC**: Even when **not** partitioned (\`E\`), systems trade **Latency (\`L\`)** vs **Consistency (\`C\`)** (async vs sync replication)
### Replication & Sharding
- **Single-Leader (Primary-Replica)**: Writes go to Primary, reads scale across Replicas
  - **Replication Lag Traps**: Fix *read-your-own-writes* by routing user's own recent writes to Primary for ~5s
- **Multi-Leader**: Low-latency writes across regions, but requires **conflict resolution** (LWW timestamps, CRDTs)
- **Leaderless (Quorum — Dynamo)**: $W + R > N$ guarantees overlapping quorum reads always see at least 1 latest write!
- **Sharding Strategies**: Range-based (hotspot risk on monotonic timestamps!), Hash-based (\`hash(key) % N\`), Directory-based
- **Consistent Hashing**:
  - Maps servers & keys onto a $[0, 2^{32}-1]$ hash ring with **Virtual Nodes (vnodes)** so adding/removing a node only moves $\\frac{1}{N}$ keys instead of rehashing everything!
  - **Hotspot Mitigation**: Append random shard suffix to celebrity keys (\`user_123#0..9\`)

## 5. Asynchronous Processing, Queues & Distributed Consensus
### Message Queues vs Event Logs
- **Point-to-Point Queue (RabbitMQ / SQS)**: Competing consumers; messages deleted after \`ACK\` — ideal for independent background tasks (emails, thumbnails)
- **Append-Only Log (Kafka)**: Partitioned, replayable offset-based stream; multiple consumer groups read independently — ideal for CDC, analytics, event sourcing
  - **Ordering Guarantee**: Strict ordering holds **within a single Kafka partition** (partition by \`user_id\` / \`order_id\`), not across partitions!
### Delivery Guarantees, Idempotency & Outbox
- **At-Most-Once** vs **At-Least-Once** (retries on timeout $\\rightarrow$ requires **Idempotency Keys**!) vs **Exactly-Once** (Transactional Outbox / Kafka EOS)
- **Dead-Letter Queue (DLQ)**: Isolates poison-pill messages after $N$ failed retries so healthy traffic isn't blocked
- **Transactional Outbox Pattern**: Write business row + \`outbox_events\` row in the **same DB ACID transaction**, then CDC (Debezium) publishes to Kafka (prevents dual-write split-brain!)
### Distributed Locks, Consensus & Fault Tolerance
- **Distributed Locks & Fencing Tokens**:
  - Naive Redis \`SET lock val NX EX 30\` fails if Holder 1 hits a **35s GC pause**, lock expires, Holder 2 acquires lock, and Holder 1 wakes up and corrupts DB!
  - **Fix**: Monotonically increasing **Fencing Token** checked by storage layer (\`token > last_seen_token\`) + Raft/Paxos consensus (etcd / ZooKeeper) for strict correctness
- **Resilience Patterns**: **Circuit Breaker** (\`Closed\` $\\rightarrow$ \`Open\` fail-fast $\\rightarrow$ \`Half-Open\` probe), **Bulkhead** (isolated thread/conn pools per downstream), **Retry with Exponential Backoff + Jitter**
- **Saga Pattern (Distributed Transactions)**:
  - Replaces slow 2-Phase Commit (\`2PC\`) locks across microservices: sequence of local ACID transactions with **Compensating Actions** on failure (Choreography via events vs Orchestration via Temporal/orchestrator)

## 6. Rate Limiting, ID Generation & Observability
### Distributed Rate Limiter Algorithms
- **Comparison Matrix**:
  | Algorithm | Burst Handling | Memory | Accuracy |
  | :--- | :--- | :--- | :--- |
  | **Token Bucket** | Allows controlled bursts | Low (tokens + timestamp) | Smooth average rate |
  | **Leaky Bucket** | Smooths bursts to constant outflow | Queue size | Strict steady output |
  | **Fixed Window** | 2x spike at boundary edges | 1 counter/window | Boundary burst flaw |
  | **Sliding Window Log/Counter** | Accurate across boundaries | Medium / Low | Best accuracy vs RAM |
- **Atomic Redis Rate Limit (Lua)**:
  \`\`\`lua
  -- [KEY IDEA] Execute INCR + EXPIRE atomically inside Redis Lua so race conditions never leave orphan keys without TTL:
  local count = [hl]redis.call("INCR", KEYS[1])[/hl]
  if count == 1 then
      [hl]redis.call("EXPIRE", KEYS[1], ARGV[1])[/hl]
  end
  return count <= tonumber(ARGV[2]) and 1 or 0
  \`\`\`
### Distributed Unique IDs (Snowflake)
- **64-bit Snowflake ID**: \`1 bit sign\` + \`41 bits timestamp (~69 yrs)\` + \`10 bits machine/datacenter ID\` + \`12 bits sequence (4096 IDs/ms/node)\` — time-sortable (\`k\`-ordered), zero central DB bottleneck!
  - **Clock Skew Trap**: NTP backward clock jump can generate duplicate IDs (pause or fail fast if clock moves backward)
### Observability Pillars
- **Metrics (RED / USE)** + **Structured JSON Logs** + **Distributed Tracing** (\`traceparent\` / OpenTelemetry \`trace_id\` propagated across HTTP/Kafka headers)

## 7. Classic HLD Interview Blueprints
### 1. URL Shortener (TinyURL)
- **Scale**: Read-heavy (100:1); 62-char Base62 (\`[a-zA-Z0-9]\`), 7 chars = $62^7 \\approx 3.5$ trillion URLs
- **Architecture**: API $\\rightarrow$ Redis Cache (\`302\` Temporary redirect if click analytics needed, \`301\` Permanent for browser caching) $\\rightarrow$ Sharded NoSQL/SQL + Snowflake/KGS pre-generated unique codes
### 2. Real-Time Chat (WhatsApp / Slack)
- **Transport**: Persistent **WebSockets** to stateful Chat Gateway servers (connection map \`user_id\` $\\rightarrow$ \`gateway_ip\` in Redis)
- **Flow**: Sender $\\rightarrow$ Gateway $\\rightarrow$ Kafka/Message Service $\\rightarrow$ Recipient online? Push via WS; offline? Push Notification (APNs/FCM) + store in Cassandra/DynamoDB partitioned by \`(channel_id, message_id)\`
### 3. News Feed / Timeline (Twitter / Instagram)
- **Fan-Out on Write (Push)**: Pre-compute follower timelines in Redis on post (fast reads, slow for celebrities with 10M followers!)
- **Fan-Out on Read (Pull)**: Merge recent posts at read time
- **Hybrid Solution**: Push for normal users, **Pull at read time for celebrities**!
### 4. Notification System
- Priority queues (\`OTP\` high-priority vs \`Marketing\` bulk) $\\rightarrow$ Rate-limited workers per provider (Twilio/SES/FCM) $\\rightarrow$ Idempotency dedup + DLQ + user preference opt-out DB
### 5. Geospatial / Nearby Drivers (Uber / Yelp)
- **Spatial Indexing**: **Geohash** (base-32 prefix strings, watch boundary edge cases — query 8 neighbors!), **QuadTree** (adaptive in-memory density splitting), or **Google S2 / Uber H3** (uniform hexagonal cells)
- **Location Updates**: Drivers stream GPS every ~4s over UDP/WebSocket $\\rightarrow$ Redis Geo (\`GEOADD\` / \`GEOSEARCH\`) or in-memory sharded cell index
### 6. Video Streaming Platform (YouTube / Netflix)
- **Upload Pipeline**: Chunked upload $\\rightarrow$ Object Storage (S3) $\\rightarrow$ DAG Transcoding Workers (FFmpeg splits video into GOP segments & encodes \`360p\`/\`720p\`/\`1080p\`/\`4K\` + **HLS/DASH** manifests) $\\rightarrow$ Push/Pull **Adaptive Bitrate (ABR)** via Edge CDN
### 7. Distributed Web Crawler
- **Components**: URL Frontier (**Priority Queue** + **Politeness Queue** per host so 1 domain isn't DDoS'd) $\\rightarrow$ Async Fetchers + DNS Cache $\\rightarrow$ Content Deduplication (**SimHash** / **Bloom Filter** on URLs) $\\rightarrow$ Parser & Storage
`;
