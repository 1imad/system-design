# 05 — Message Queues, Pub/Sub & Event Streaming

> **⚡ In one sentence:** A queue lets one service drop off work and walk away; another picks it up when ready. Producers and consumers become decoupled, spikes get absorbed, and failures can be retried.
>
> **🧩 Think of it like…** A restaurant's ticket rail: waiters clip orders up and go back to the tables; cooks take tickets when they're free. A rush of orders just makes the rail longer, and the dining room doesn't freeze.

<p align="center"><img src="../assets/message-queue.svg" alt="Animated: a producer streams messages through a queue to two workers" width="100%"/></p>

<p align="center"><sub>🎬 a producer streams messages through a queue to two workers</sub></p>


## 🤔 Why it matters
Asynchronous messaging decouples producers from consumers in time and space: it absorbs
traffic spikes, enables retries, lets services evolve independently, and moves slow work off
the request path.

## Models
### Point-to-point queue
Each message is consumed by **one** consumer (competing consumers). Work distribution.
```
Producer ─► [ queue ] ─► Worker A
                     └─► Worker B   (each message to one worker)
```
Examples: RabbitMQ queues, Amazon SQS, ActiveMQ, Celery/Sidekiq (on Redis).

### Publish/subscribe
Each message goes to **all** subscribers of a topic.
```
Publisher ─► [ topic ] ─► Email service
                       ├─► Analytics
                       └─► Search indexer
```
Examples: Amazon SNS, Google Pub/Sub, Redis Pub/Sub, RabbitMQ fanout exchanges.

### Log-based streaming
An append-only, partitioned, replicated **log**. Consumers track their own offset; messages are retained (days or forever) and can be replayed. Consumer groups give queue-like load sharing *and* pub/sub fan-out.
Examples: **Apache Kafka**, Amazon Kinesis, Apache Pulsar, Redpanda, Azure Event Hubs.

## Kafka essentials

<p align="center"><img src="../assets/kafka-partitions.svg" alt="Animated: keyed messages appended to Kafka partitions with consumers reading offsets" width="100%"/></p>

<p align="center"><sub>🎬 keyed messages appended to Kafka partitions with consumers reading offsets</sub></p>

```
Topic "orders"
  Partition 0: [0][1][2][3][4][5] ...  ← leader on broker 1, followers on 2,3
  Partition 1: [0][1][2][3] ...
  Partition 2: [0][1][2][3][4] ...
Consumer group "billing": C1 ← P0, C2 ← P1,P2
Consumer group "analytics": C3 ← P0,P1,P2   (independent offsets)
```
- **Ordering** is guaranteed **only within a partition**. Use a key (e.g., `order_id`) to route related events to the same partition.
- **Parallelism** = number of partitions (max one consumer per partition per group).
- **Replication**: each partition has a leader + followers; ISR (in-sync replicas); `acks=all` + `min.insync.replicas=2` for durability.
- **Retention**: by time/size, or **log compaction** (keep latest value per key — great for changelogs/state).
- **Offsets** committed by consumer → at-least-once (commit after processing) or at-most-once (commit before).
- Metadata/coordination: ZooKeeper historically, now **KRaft** (Raft-based).
- Sequential disk I/O + zero-copy + batching → very high throughput.

## RabbitMQ vs Kafka vs SQS
| | RabbitMQ | Kafka | SQS |
|---|----------|-------|-----|
| Model | Smart broker, push to consumers, routing via exchanges | Dumb broker, smart consumers pull from log | Managed queue, pull |
| Retention | Until acked | Configurable, replayable | Up to 14 days, until deleted |
| Ordering | Per queue (with single consumer) | Per partition | FIFO queues only |
| Throughput | Tens of thousands msgs/s | Millions msgs/s | Effectively unlimited (standard) |
| Best for | Task queues, complex routing, RPC | Event streaming, CDC, analytics pipelines, event sourcing | Simple decoupling on AWS |

## Delivery semantics
| Semantics | Meaning | How |
|-----------|---------|-----|
| **At-most-once** | May lose, never duplicates | Ack before processing |
| **At-least-once** | Never lose, may duplicate | Ack after processing; retries |
| **Exactly-once** | Effect happens once | At-least-once + **idempotent consumers** or transactional processing (Kafka transactions: idempotent producer + atomic offset commits) |

> In practice: **design for at-least-once and make consumers idempotent** (dedupe by message ID, upserts, conditional writes).

## Important patterns
- **Dead letter queue (DLQ)**: after N failed attempts, park the message for inspection.
- **Retry with backoff**: delay queues / retry topics (`orders.retry.1m`, `orders.retry.10m`).
- **Poison message** handling: don't block a partition forever on one bad message.
- **Visibility timeout** (SQS): message invisible while being processed; reappears if not deleted.
- **Backpressure**: consumers pull at their own pace; monitor **consumer lag**.
- **Transactional outbox**: write the event to an `outbox` table in the same DB transaction as the state change; a relay publishes it → avoids dual-write inconsistency (advanced/02).
- **Fan-out**: SNS → multiple SQS queues; or Kafka topic → multiple consumer groups.
- **Priority queues**: separate queues per priority.
- **Delayed/scheduled messages**: SQS delay, RabbitMQ delayed exchange, or a scheduler service.
- **Message schema**: Avro/Protobuf + Schema Registry; evolve compatibly.

## Event-driven architecture
- **Event notification**: "OrderPlaced {id}" — consumers fetch details if needed.
- **Event-carried state transfer**: event contains full data → consumers don't call back.
- **Event sourcing**: events are the source of truth (advanced/07).
- **Choreography** (services react to events) vs **orchestration** (central coordinator) — see sagas.

## ⚖️ Trade-offs
- ✅ Decoupling, resilience, smoothing spikes, scalability.
- ❌ Eventual consistency, harder debugging/tracing, duplicate/out-of-order handling, operational overhead, ordering limits.

## 🎤 Interview tips & pitfalls
- Use a queue whenever work is slow, spiky, or can fail and be retried (emails, video processing, notifications).
- Pick the Kafka partition key deliberately to preserve needed ordering.
- Pitfall: claiming "exactly-once delivery" without idempotency.

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. How does Kafka provide both queue and pub/sub semantics?</b></summary>

Within one **consumer group**, each partition is assigned to only one member, so the members *share* the work like a queue. Different groups each track their own offsets and *each* receive every message, like pub/sub. Retention means a new group can even replay history.

</details>

<details>
<summary><b>2. Why is ordering only guaranteed per partition?</b></summary>

Each partition is an independent log on a different broker, appended in parallel. Total order across partitions would require global coordination of every write, which kills throughput. Instead you choose a key (like `order_id`) so that the events which need ordering share a partition.

</details>

<details>
<summary><b>3. Describe how you'd make a payment consumer idempotent.</b></summary>

Give every message a unique ID (for example the payment intent ID). In the same database transaction that records the charge, insert that ID into a `processed_messages` table with a unique constraint, or apply the charge with an upsert keyed by it. A redelivered message hits the constraint and is skipped. Also pass an idempotency key to the payment provider.

</details>

---

[⬅️ CAP, PACELC & Consistency Models](04-cap-pacelc-consistency.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Advanced Caching ➡️](06-caching-advanced.md)

<!-- enriched:v1 -->
