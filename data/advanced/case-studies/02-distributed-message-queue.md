# Case Study — Distributed Message Queue / Log (Kafka-like)

> **🎯 The challenge in one line:** Build Kafka: topics split into replicated, append-only partition logs on disk, with leaders and in-sync replicas for durability, consumer groups tracking their own offsets, and a Raft-based controller for metadata.

## 🗺️ Architecture at a glance

```mermaid
flowchart LR
  P["Producers<br/>idempotent · batched"] --> L0["Broker 1<br/>P0 leader"]
  P --> L1["Broker 2<br/>P1 leader"]
  L0 -- "replicate (ISR)" --> F0["Broker 2/3<br/>P0 followers"]
  L1 --> F1["Broker 1/3<br/>P1 followers"]
  CTRL["🧭 KRaft controller quorum"] -. "leadership + metadata" .-> L0 & L1
  L0 & L1 --> CG["Consumer group<br/>offsets in __consumer_offsets"]
  L0 -. "old segments" .-> S3[("🪣 Tiered storage")]
```

<p align="center"><img src="../../assets/kafka-partitions.svg" alt="Animated: keyed messages appended to partitions while consumers advance their offsets" width="100%"/></p>

<p align="center"><sub>🎬 keyed messages appended to partitions while consumers advance their offsets</sub></p>


## 1. Requirements
**Functional**: producers publish to topics; consumers subscribe in consumer groups; messages retained for configured time; replay from offsets; ordering per partition.
**Non-functional**: very high throughput (millions msgs/s), durable (no loss of acknowledged messages), horizontally scalable, low latency (ms), fault tolerant.

## 2. Core abstractions
- **Topic** → **partitions** (ordered, append-only logs) → distributed across **brokers**.
- **Offset**: position of a message in a partition.
- **Consumer group**: each partition consumed by one member of the group; groups are independent.

## 3. Storage design
```
partition dir:
  00000000000000000000.log      (segment: messages appended)
  00000000000000000000.index    (sparse offset → file position)
  00000000000000000000.timeindex
  00000000000005367851.log      (next segment, rolled at 1 GB or time)
```
- Append-only sequential writes; rely on OS page cache; `sendfile` zero-copy to consumers.
- Batching + compression (lz4/zstd) per batch on producer side.
- Retention by time/size → delete whole old segments (cheap). **Compaction** retains latest per key.
- **Tiered storage**: old segments offloaded to object storage (S3) → cheap long retention.

## 4. Replication
- Each partition: leader + followers (replication factor 3).
- Followers fetch from the leader; **ISR** = replicas caught up within `replica.lag.time.max.ms`.
- **High watermark**: highest offset replicated to all ISR; consumers read only up to it.
- Producer `acks=all` + `min.insync.replicas=2` → acknowledged only when ≥2 replicas have it → survives one broker loss without data loss.
- Leader epochs prevent log divergence after failover; unclean leader election disabled to avoid data loss (trade availability).

## 5. Controller / metadata
- Cluster controller manages partition leadership, ISR changes, topic configs.
- Metadata log replicated via **Raft (KRaft)** among controller quorum (replaced ZooKeeper).
- Brokers cache metadata; clients fetch metadata to find partition leaders (smart clients).

## 6. Producer
- Partitioner: `hash(key) % partitions` (ordering per key) or sticky/round-robin for keyless.
- Batching (`linger.ms`, `batch.size`), retries.
- **Idempotent producer**: producer ID + per-partition sequence numbers → broker dedupes retries.
- **Transactions**: atomic writes across partitions + consumer offset commits (exactly-once read-process-write).

## 7. Consumer
- Pull model with long polling (`fetch.min.bytes`, `fetch.max.wait.ms`) → natural backpressure, batching.
- Offsets committed to an internal compacted topic (`__consumer_offsets`).
- **Group coordinator** handles membership and partition assignment; rebalances (cooperative incremental rebalancing reduces stop-the-world pauses; static membership avoids rebalances on restarts).

## 8. Scaling & operations
- Throughput scales with partitions & brokers; too many partitions increase metadata overhead and failover time.
- Partition reassignment to rebalance load (Cruise Control).
- Quotas per client to prevent noisy neighbors.
- Monitoring: under-replicated partitions, ISR shrinks, consumer lag, request latency, disk usage.
- Multi-DC: MirrorMaker 2 / Cluster Linking (async), or stretched clusters (sync, latency cost).

## 9. Delivery semantics summary
- At-most-once: commit offset before processing.
- At-least-once: commit after processing (default recommendation + idempotent consumer).
- Exactly-once: transactions + `read_committed` within Kafka, idempotent/transactional external sinks.

## 10. Comparison notes
- **Pulsar**: separates serving (brokers) from storage (BookKeeper) → easier scaling, built-in tiering, multi-tenancy.
- **RabbitMQ**: per-message acks & routing, not log replay oriented (streams added later).
- **SQS**: managed queue, no replay, per-message visibility timeouts.

---

[⬅️ All case studies](README.md) &nbsp;·&nbsp; [🏠 Index](../../README.md)

<!-- enriched:v1 -->
