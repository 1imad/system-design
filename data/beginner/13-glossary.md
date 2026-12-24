# 13 — Glossary (A–Z)

> **⚡ In one sentence:** Every term used across this knowledge base in one alphabetical list. Use Ctrl/⌘+F to find a word, then follow it into the relevant chapter.
>
> **🧩 Think of it like…** It's the phrasebook you keep in your pocket while travelling through the rest of the material.


**ACID** – Atomicity, Consistency, Isolation, Durability: transaction guarantees.
**Active-active / active-passive** – Redundancy modes: all nodes serve vs standby waits.
**Anycast** – Same IP advertised from many locations; network routes to the nearest.
**API Gateway** – Entry point for APIs handling auth, routing, rate limits.
**Availability zone (AZ)** – Isolated datacenter(s) within a cloud region.
**Backpressure** – Mechanism for a slow consumer to signal producers to slow down.
**BASE** – Basically Available, Soft state, Eventually consistent.
**Batch processing** – Processing large bounded datasets periodically (MapReduce, Spark).
**Bloom filter** – Probabilistic set: "definitely not in" or "probably in".
**Blue-green deployment** – Two identical environments; switch traffic all at once.
**CAP theorem** – During a network partition, choose consistency or availability.
**Canary release** – Roll out to a small percentage first, watch metrics.
**Cache-aside** – App checks cache, on miss loads from DB and populates cache.
**CDC (Change Data Capture)** – Streaming DB changes (from the log) to other systems.
**CDN** – Network of edge servers caching content near users.
**Circuit breaker** – Stop calling a failing dependency for a while; fail fast.
**Consensus** – Nodes agreeing on a value despite failures (Raft, Paxos).
**Consistent hashing** – Hashing scheme where adding/removing nodes moves few keys.
**CQRS** – Command Query Responsibility Segregation: separate write and read models.
**CRDT** – Conflict-free Replicated Data Type: merges concurrent updates automatically.
**Dead letter queue (DLQ)** – Where messages go after repeated processing failures.
**Denormalization** – Duplicating data to speed up reads.
**DNS** – Translates domain names to IP addresses.
**Durability** – Committed data isn't lost.
**Eventual consistency** – Replicas converge if updates stop.
**Event sourcing** – Store state as an append-only log of events.
**Exactly-once** – Each message's effect happens once (usually = at-least-once + idempotency).
**Failover** – Switching to a standby when the primary fails.
**Fallacies of distributed computing** – The network is reliable; latency is zero; bandwidth is infinite; the network is secure; topology doesn't change; there is one administrator; transport cost is zero; the network is homogeneous. (All false.)
**Fan-out** – One event delivered to many recipients (e.g., a post to all followers).
**Fencing token** – Monotonic number that prevents stale lock holders from writing.
**Gossip protocol** – Nodes randomly exchange state to spread information.
**gRPC** – RPC framework using HTTP/2 and Protocol Buffers.
**Hot spot / hot key** – A shard or key receiving disproportionate traffic.
**Idempotency** – Doing an operation multiple times has the same effect as once.
**Index** – Data structure for fast lookups in a DB.
**Jitter** – Randomness added to retry delays to avoid synchronized retries.
**JWT** – JSON Web Token: signed, self-contained auth token.
**Kafka** – Distributed, partitioned, replicated commit log for streaming.
**L4 / L7** – Transport vs application layer (load balancers).
**Latency** – Time to complete one operation; p50/p95/p99 percentiles.
**Leader election** – Choosing one node to coordinate.
**Lease** – Time-limited lock/ownership.
**LSM tree** – Log-structured merge tree; write-optimized storage engine.
**Microservices** – Architecture of small, independently deployable services.
**MVCC** – Multi-version concurrency control: readers see snapshots, don't block writers.
**NoSQL** – Non-relational databases (key-value, document, wide-column, graph).
**Object storage** – Flat, HTTP-accessed blob storage (S3).
**OLTP / OLAP** – Transactional vs analytical workloads.
**p99** – 99th percentile latency: 1% of requests are slower.
**Partition (network)** – Nodes can't communicate with each other.
**Partition (data) / Shard** – Subset of data stored on one node.
**PACELC** – If Partition: A vs C; Else: Latency vs Consistency.
**Pub/Sub** – Publishers send to topics; all subscribers receive.
**QPS / RPS / TPS** – Queries / requests / transactions per second.
**Quorum** – Minimum number of nodes that must agree (e.g., majority; R + W > N).
**Rate limiting** – Restricting how many requests a client can make.
**Read replica** – A copy of the DB serving reads.
**Replication lag** – Delay before a replica reflects the leader's writes.
**Reverse proxy** – Server-side intermediary (Nginx, Envoy).
**RPO / RTO** – Acceptable data loss / acceptable downtime.
**Saga** – Sequence of local transactions with compensations, replacing a distributed transaction.
**Service discovery** – How services find each other's addresses.
**Service mesh** – Sidecar proxies handling service-to-service networking.
**Sharding** – Horizontally partitioning data across nodes.
**SLA / SLO / SLI** – Agreement (contract) / objective (target) / indicator (measurement).
**SPOF** – Single point of failure.
**Split brain** – Two nodes both believing they're the leader.
**Sticky session** – Routing a user to the same server.
**Strong consistency / Linearizability** – Reads always see the latest write; system behaves like a single copy.
**Throughput** – Operations per unit time.
**Thundering herd / cache stampede** – Many requests simultaneously hit the backend after a cache miss.
**TTL** – Time-to-live for cached data or DNS records.
**Two-phase commit (2PC)** – Atomic commit protocol across participants.
**Vector clock** – Logical clock to detect concurrent updates.
**WAL** – Write-ahead log: log changes before applying for durability.
**WebSocket** – Full-duplex persistent connection over TCP.
**Write-through / write-behind** – Cache write strategies: synchronous vs asynchronous DB write.

---

[⬅️ Availability & Reliability Basics](12-availability-reliability.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [🧪 Case studies ➡️](case-studies/README.md)

<!-- enriched:v1 -->
