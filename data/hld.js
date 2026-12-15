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
- **Vertical Scaling (Scale-Up)**: Bigger CPU/RAM on 1 machine; zero code changes, hits hardware ceiling & Single Point of Failure (SPOF)
- **Horizontal Scaling (Scale-Out)**: Add commodity nodes behind a Load Balancer; requires stateless services & distributed state
### Capacity Estimation Rules (Interview Math)
- **QPS & Peak Traffic**: $\\text{QPS} = \\frac{\\text{DAU} \\times \\text{Avg Requests}}{86400}$; plan Peak QPS as **$2\\times$–$3\\times$ Avg QPS**
- **Latency Numbers Every Engineer Should Know**:
  - L1 Cache (~1 ns) < RAM (~100 ns) < NVMe SSD (~100 µs) < Same-DC Network (~0.5 ms) < Cross-Region (~50–150 ms)
- **Storage Math**: 1M users × 1 KB/day = 1 GB/day $\\approx$ 365 GB/year (×3 for replication = ~1.1 TB/year)

## 2. Networking, DNS, CDN & Load Balancing
### Traffic Entry & Edge
- **DNS & Anycast**: Resolves domain to nearest healthy edge POP; weighted/geo-routing for multi-region failover
- **CDN (Push vs Pull)**:
  - **Pull CDN**: Caches on first miss (\`Cache-Control\` / TTL); best for dynamic/heavy traffic
  - **Push CDN**: Pre-uploads static assets; best for rarely changing large media
### Load Balancing (L4 vs L7)
- **L4 (Transport — TCP/UDP)**: Routes by IP + Port without inspecting HTTP payload; ultra-fast, supports millions of connections
- **L7 (Application — HTTP/gRPC)**: Inspects headers, cookies, URL paths (\`/api/*\` vs \`/static/*\`), terminates TLS; enables canary & sticky routing
- **Algorithms**: Round Robin, Weighted RR, Least Connections (best for uneven request duration), Consistent Hashing (best for stateful caches)
- **Health Checks & Graceful Drain**: Active \`/healthz\` probes + connection draining on deploy so in-flight requests don't drop

## 3. Caching & Distributed Memory
### Caching Strategies (Read & Write)
- **Cache-Aside (Lazy Loading)**: App reads cache $\\rightarrow$ on miss, reads DB $\\rightarrow$ writes cache (most common; resilient to cache crash)
- **Read-Through / Write-Through**: Cache sits inline in front of DB; synchronous writes keep cache fresh at cost of higher write latency
- **Write-Behind (Write-Back)**: Writes to cache immediately and flushes to DB asynchronously in batches (ultra-fast writes, risk of data loss if cache dies!)
### Eviction Policies & Production Traps
- **Eviction**: **LRU** (recency), **LFU** (frequency — avoids scan pollution), **TTL** (staleness bound)
- **Cache Stampede (Thundering Herd)**: Hot key expires $\\rightarrow$ 10k requests hit DB at once
  - **Fix**: Singleflight / distributed mutex lock on miss, **probabilistic early expiration**, or stale-while-revalidate
- **Cache Penetration**: Queries for non-existent IDs (\`id = -999\`) always miss cache and hammer DB
  - **Fix**: Cache \`null\` sentinel with short TTL + **Bloom Filter** in front of DB
- **Cache Avalanche**: Many keys expire simultaneously $\\rightarrow$ add random **TTL jitter** (\`base_ttl + rand(0, 60s)\`)

## 4. Databases, Replication & Sharding
### CAP / PACELC Theorem
- **CAP**: Under network partition (\`P\`), choose **CP** (Consistency — refuse stale writes, e.g., ZooKeeper/etcd/HBase) or **AP** (Availability — serve potentially stale data, e.g., Dynamo/Cassandra)
- **PACELC**: Even when **not** partitioned (\`E\`), systems trade **Latency (\`L\`)** vs **Consistency (\`C\`)** (e.g., async vs sync replication)
### Replication Patterns
- **Single-Leader (Primary-Replica)**: Writes go to Primary, reads scale across Replicas (watch out for **Replication Lag** — fix read-your-own-writes by reading user's own recent writes from Primary)
- **Multi-Leader**: Low-latency writes across regions, but requires **conflict resolution** (LWW timestamps, CRDTs)
- **Leaderless (Quorum — Dynamo)**: $W + R > N$ guarantees overlapping quorum reads see the latest write!
### Sharding & Consistent Hashing
- **Sharding Strategies**: Range-based (hotspot risk on timestamps!), Hash-based (\`hash(key) % N\`), Directory-based
- **Consistent Hashing**:
  - Maps servers & keys onto a $[0, 2^{32}-1]$ hash ring with **Virtual Nodes (vnodes)** so adding/removing a node only moves $\\frac{1}{N}$ keys instead of rehashing everything!
  - **Hotspot Mitigation**: Append random shard suffix to celebrity keys (\`user_123#0..9\`)

## 5. Asynchronous Processing, Queues & Streaming
### Message Queues vs Event Logs
- **Point-to-Point Queue (RabbitMQ / SQS)**: Competing consumers; messages deleted after \`ACK\` — great for background jobs (emails, video transcoding)
- **Append-Only Log (Kafka)**: Partitioned, replayable offset-based stream; multiple consumer groups read independently — great for CDC, analytics, event sourcing
### Delivery Guarantees & Backpressure
- **At-Most-Once** (fire & forget) vs **At-Least-Once** (retries on timeout $\\rightarrow$ requires **Idempotency Keys**!) vs **Exactly-Once** (transactional outbox / Kafka EOS)
- **Dead-Letter Queue (DLQ)**: Isolates poison-pill messages after $N$ failed retries so healthy traffic isn't blocked
- **Transactional Outbox Pattern**: Write business row + \`outbox_events\` row in the **same DB ACID transaction**, then CDC/poller publishes to Kafka (prevents dual-write split-brain!)

## 6. Rate Limiting, ID Generation & Search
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

## 7. Classic HLD Interview Blueprints
### 1. URL Shortener (TinyURL)
- **Scale**: Read-heavy (100:1); 62-char Base62 (\`[a-zA-Z0-9]\`), 7 chars = $62^7 \\approx 3.5$ trillion URLs
- **Architecture**: API $\\rightarrow$ Redis Cache (\`302\` Temporary redirect if analytics needed, \`301\` Permanent for browser caching) $\\rightarrow$ Sharded NoSQL/SQL + Snowflake/KGS pre-generated IDs
### 2. Real-Time Chat (WhatsApp / Slack)
- **Transport**: Persistent **WebSockets** to stateful Chat Gateway servers (connection map \`user_id\` $\\rightarrow$ \`gateway_ip\` in Redis)
- **Flow**: Sender $\\rightarrow$ Gateway $\\rightarrow$ Kafka/Message Service $\\rightarrow$ Recipient online? Push via WS; offline? Push Notification (APNs/FCM) + store in Cassandra/DynamoDB partitioned by \`(channel_id, message_id)\`
### 3. News Feed / Timeline (Twitter / Instagram)
- **Fan-Out on Write (Push)**: Pre-compute follower timelines in Redis on post (fast reads, slow for celebrities with 10M followers!)
- **Fan-Out on Read (Pull)**: Merge recent posts at read time
- **Hybrid Solution**: Push for normal users, **Pull at read time for celebrities**!
### 4. Notification System
- Priority queues (\`OTP\` high-priority vs \`Marketing\` bulk) $\\rightarrow$ Rate-limited workers per provider (Twilio/SES/FCM) $\\rightarrow$ Idempotency dedup + DLQ + user preference opt-out DB
`;
