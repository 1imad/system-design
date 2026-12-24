# Advanced Case Studies

These go beyond interview basics into the internals of infrastructure and correctness-critical systems.

| # | System | Key concepts |
|---|--------|--------------|
| 01 | [Distributed KV store](01-distributed-kv-store.md) | Consistent hashing, quorums, hinted handoff, Merkle trees, gossip, LSM |
| 02 | [Distributed message queue (Kafka)](02-distributed-message-queue.md) | Partitioned logs, ISR, high watermark, KRaft, idempotent producer |
| 03 | [Payment system](03-payment-system.md) | State machines, idempotency, double-entry ledger, reconciliation, PCI |
| 04 | [Stock exchange](04-stock-exchange.md) | Order book, sequencer, deterministic replay, low latency |
| 05 | [Collaborative editor](05-collaborative-editor.md) | OT vs CRDTs, session ownership, snapshots + op logs |
| 06 | [Ad click aggregation](06-ad-click-aggregation.md) | Event-time windows, dedup, exactly-once, reconciliation |
| 07 | [Metrics & monitoring](07-metrics-monitoring-system.md) | TSDB, Gorilla compression, cardinality, alerting |
| 08 | [Distributed job scheduler](08-distributed-job-scheduler.md) | Leases, SKIP LOCKED, timing wheels, durable execution |
| 09 | [Global SQL database](09-global-database.md) | Ranges, Raft groups, HLC/TrueTime, parallel commits |
| 10 | [Leaderboard & Top-K](10-leaderboard-top-k.md) | Redis sorted sets, Count-Min Sketch, mergeable summaries |
