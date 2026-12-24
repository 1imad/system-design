# System Design — End-to-End Knowledge Base

A complete, self-contained curriculum for learning system design, organized by level.
Each level builds on the previous one. Every topic file follows the same shape:

1. **🤔 Why it matters** – the problem the concept solves
2. **🧱 Core concepts** – definitions, mechanics, diagrams
3. **⚖️ Trade-offs** – when to use / when not to
4. **🌍 Real-world examples** – how well-known systems use it
5. **🎤 Interview tips & common pitfalls**
6. **🧠 Check yourself** – questions to test understanding

Every page opens with a **⚡ one-sentence summary** and a **🧩 real-life analogy**, contains **🎬 animated diagrams** of the key mechanisms, and ends with **🧠 quiz questions whose answers you can reveal by clicking**, plus ⬅️ ➡️ links to the previous and next topic.

<table>
<tr>
<td width="50%"><img src="assets/request-lifecycle.svg" alt="Animated request lifecycle" width="100%"/></td>
<td width="50%"><img src="assets/consistent-hashing.svg" alt="Animated consistent hashing" width="100%"/></td>
</tr>
<tr>
<td width="50%"><img src="assets/raft-election.svg" alt="Animated Raft leader election" width="100%"/></td>
<td width="50%"><img src="assets/circuit-breaker.svg" alt="Animated circuit breaker" width="100%"/></td>
</tr>
</table>

### 👀 How to view it

- **VS Code:** open any `.md` file and press `Cmd+Shift+V` (Mac) or `Ctrl+Shift+V` to open the preview. The animations play right away. For the 🗺️ architecture diagrams, install the recommended **Markdown Preview Mermaid Support** extension (`bierner.markdown-mermaid`). VS Code will offer it automatically when you open this folder.
- **GitHub:** the animations and Mermaid diagrams render natively. Nothing to install.
- **Prefer an app?** Run the learning site in [`../lms`](../lms) to track your progress, take the quizzes and search every lesson.

---

## Learning path

```
 BEGINNER                 INTERMEDIATE                 ADVANCED
 ────────                 ────────────                 ────────
 Networking, HTTP   ──►   Replication, Sharding  ──►   Consensus (Raft/Paxos)
 APIs                     Consistent hashing           Distributed transactions
 Databases 101            CAP / PACELC                 Clocks & ordering
 Scaling basics           Queues & streams             Storage engines (LSM/B-tree)
 Load balancers           Advanced caching             Stream processing
 Caching 101              Rate limiting                Event sourcing / CQRS
 CDN, Proxies             Microservices                Multi-region design
 Storage types            Gateways & discovery         Resilience engineering
 Estimation               Security / Auth              Probabilistic structures
 Availability             Observability                Coordination & locking
                          Search, Blob, Realtime       Performance & queueing theory
                          Idempotency & retries        Data platforms / OLAP
                          NoSQL data modeling          Security at scale
                          Interview framework          SRE & deployment
                                                       ML / LLM systems
                                                       Must-read papers
```

## Directory map

### [beginner/](beginner/)
| # | File | Topic |
|---|------|-------|
| 01 | [what-is-system-design](beginner/01-what-is-system-design.md) | Goals, functional vs non-functional requirements |
| 02 | [networking-basics](beginner/02-networking-basics.md) | IP, TCP/UDP, DNS, HTTP/1.1/2/3, TLS |
| 03 | [apis](beginner/03-apis.md) | REST, GraphQL, gRPC, WebHooks, versioning, pagination |
| 04 | [databases-fundamentals](beginner/04-databases-fundamentals.md) | SQL vs NoSQL, ACID, indexes, normalization |
| 05 | [scaling-basics](beginner/05-scaling-basics.md) | Vertical vs horizontal, stateless services |
| 06 | [load-balancing](beginner/06-load-balancing.md) | L4/L7, algorithms, health checks |
| 07 | [caching-basics](beginner/07-caching-basics.md) | Where to cache, TTLs, hit ratio |
| 08 | [cdn](beginner/08-cdn.md) | Edge caching, push vs pull |
| 09 | [proxies](beginner/09-proxies.md) | Forward / reverse proxy |
| 10 | [storage-types](beginner/10-storage-types.md) | Block, file, object storage |
| 11 | [back-of-envelope-estimation](beginner/11-back-of-envelope-estimation.md) | Latency numbers, QPS/storage math |
| 12 | [availability-reliability](beginner/12-availability-reliability.md) | Nines, SPOF, redundancy, failover |
| 13 | [glossary](beginner/13-glossary.md) | A–Z of terms |
| CS | [case-studies/](beginner/case-studies/) | URL shortener, Pastebin, Simple key-value cache |

### [intermediate/](intermediate/)
| # | File | Topic |
|---|------|-------|
| 01 | [database-replication](intermediate/01-database-replication.md) | Leader/follower, multi-leader, lag |
| 02 | [sharding-partitioning](intermediate/02-sharding-partitioning.md) | Range/hash/directory, hot spots, resharding |
| 03 | [consistent-hashing](intermediate/03-consistent-hashing.md) | Ring, virtual nodes, rendezvous, jump hash |
| 04 | [cap-pacelc-consistency](intermediate/04-cap-pacelc-consistency.md) | CAP, PACELC, consistency models |
| 05 | [message-queues-streaming](intermediate/05-message-queues-streaming.md) | Queues, pub/sub, Kafka, delivery semantics |
| 06 | [caching-advanced](intermediate/06-caching-advanced.md) | Patterns, eviction, stampede, invalidation |
| 07 | [rate-limiting](intermediate/07-rate-limiting.md) | Token bucket, leaky bucket, windows, distributed |
| 08 | [monolith-vs-microservices](intermediate/08-monolith-vs-microservices.md) | Decomposition, communication, data ownership |
| 09 | [api-gateway-service-discovery](intermediate/09-api-gateway-service-discovery.md) | Gateways, BFF, service mesh, discovery |
| 10 | [authn-authz-security](intermediate/10-authn-authz-security.md) | OAuth2, OIDC, JWT, sessions, RBAC/ABAC |
| 11 | [observability](intermediate/11-observability.md) | Logs, metrics, traces, alerting |
| 12 | [search-indexing](intermediate/12-search-indexing.md) | Inverted index, Elasticsearch, ranking |
| 13 | [blob-media-storage](intermediate/13-blob-media-storage.md) | Uploads, chunking, transcoding, presigned URLs |
| 14 | [realtime-communication](intermediate/14-realtime-communication.md) | Polling, long-polling, SSE, WebSockets, WebRTC |
| 15 | [idempotency-retries-timeouts](intermediate/15-idempotency-retries-timeouts.md) | Backoff, jitter, idempotency keys, deadlines |
| 16 | [nosql-data-modeling](intermediate/16-nosql-data-modeling.md) | Key-value, document, wide-column, graph |
| 17 | [interview-framework](intermediate/17-interview-framework.md) | Step-by-step approach, rubric, templates |
| CS | [case-studies/](intermediate/case-studies/) | News feed, Chat, Notifications, Web crawler, Typeahead, Video streaming, File sync, Ride sharing, Proximity service, Rate limiter service, Ticket/hotel booking |

### [advanced/](advanced/)
| # | File | Topic |
|---|------|-------|
| 01 | [distributed-consensus](advanced/01-distributed-consensus.md) | FLP, Paxos, Raft, ZAB, BFT |
| 02 | [distributed-transactions](advanced/02-distributed-transactions.md) | 2PC, 3PC, Sagas, Outbox, TCC |
| 03 | [time-clocks-ordering](advanced/03-time-clocks-ordering.md) | Lamport, vector clocks, HLC, TrueTime |
| 04 | [replication-deep-dive](advanced/04-replication-deep-dive.md) | Quorums, leaderless, CRDTs, anti-entropy |
| 05 | [storage-engines](advanced/05-storage-engines.md) | B-tree, LSM, WAL, MVCC, isolation levels |
| 06 | [stream-processing](advanced/06-stream-processing.md) | Windows, watermarks, exactly-once, CDC |
| 07 | [event-sourcing-cqrs](advanced/07-event-sourcing-cqrs.md) | Event store, projections, snapshots |
| 08 | [multi-region-design](advanced/08-multi-region-design.md) | Active-active, geo-partitioning, DR |
| 09 | [resilience-patterns](advanced/09-resilience-patterns.md) | Circuit breaker, bulkhead, backpressure, chaos |
| 10 | [probabilistic-data-structures](advanced/10-probabilistic-data-structures.md) | Bloom, Count-Min, HyperLogLog, t-digest |
| 11 | [distributed-coordination](advanced/11-distributed-coordination.md) | Locks, leases, fencing tokens, leader election |
| 12 | [performance-queueing-theory](advanced/12-performance-queueing-theory.md) | Little's law, tail latency, USL |
| 13 | [data-platforms-olap](advanced/13-data-platforms-olap.md) | Warehouse, lakehouse, columnar, batch |
| 14 | [security-at-scale](advanced/14-security-at-scale.md) | Zero trust, mTLS, secrets, multi-tenancy |
| 15 | [sre-deployment](advanced/15-sre-deployment.md) | SLO/SLI/error budgets, rollouts, k8s |
| 16 | [ml-llm-systems](advanced/16-ml-llm-systems.md) | Feature stores, serving, RAG, LLM inference |
| 17 | [papers-and-references](advanced/17-papers-and-references.md) | Must-read papers, books, blogs |
| CS | [case-studies/](advanced/case-studies/) | Distributed KV store, Distributed message queue, Payment system, Stock exchange, Collaborative editor, Ad click aggregation, Metrics/monitoring, Distributed job scheduler, Global database, Leaderboard / Top-K |

---

## How to use this
- **New to the subject?** Read `beginner/` in order, then do the beginner case studies on paper before reading the solutions.
- **Interview prep?** Read `intermediate/17-interview-framework.md` first, then practise every intermediate case study in 45 minutes.
- **Senior / staff level?** The `advanced/` folder covers what separates "it works" from "it works at scale, across regions, under failure."

---

**License:** this course content is licensed under [CC BY 4.0](LICENSE.md). **Disclaimer:** for learning only; figures are approximate and the case studies are illustrative. See [DISCLAIMER.md](../DISCLAIMER.md).
