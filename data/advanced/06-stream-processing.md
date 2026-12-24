# 06 — Stream Processing

> **⚡ In one sentence:** Stream processors compute results continuously over endless event streams: counts per minute, joins, alerts. They handle late, out-of-order events with event-time windows and watermarks, and use checkpoints for exactly-once results.
>
> **🧩 Think of it like…** Counting votes as ballots arrive by post. You tally by the postmark date (event time), declare a day's result once you're fairly sure all its ballots are in (the watermark), and amend it if a late one turns up.


## 🤔 Why it matters
Fraud detection, realtime analytics, alerting, recommendations, and data pipelines need to
process unbounded event streams continuously with low latency and correct results.

## Batch vs stream
| | Batch | Stream |
|---|-------|--------|
| Input | Bounded dataset | Unbounded, continuous |
| Latency | Minutes–hours | Milliseconds–seconds |
| Tools | MapReduce, Spark, Hive, dbt | Flink, Kafka Streams, Spark Structured Streaming, Beam/Dataflow, Storm, Samza, RisingWave, Materialize |
| Correctness | Easy to recompute | Must handle late/out-of-order data, state, failures |

### Architectures
- **Lambda architecture**: batch layer (accurate, slow) + speed layer (approximate, fast) + serving layer merging both. Downside: two codebases.
- **Kappa architecture**: everything is a stream; reprocess by replaying the log (Kafka with long retention) through a new job version.
- Modern: unified engines (Flink, Beam) run the same code for batch and streaming.

## Time semantics
- **Event time**: when the event happened (in the payload).
- **Processing time**: when the system sees it.
- **Ingestion time**: when it entered the pipeline.
Use event time for correctness; events arrive **out of order** and **late** (mobile devices offline).

## Windows
| Window | Description |
|--------|-------------|
| **Tumbling** | Fixed, non-overlapping (every 1 min) |
| **Hopping / sliding** | Fixed size, overlapping (5-min window every 1 min) |
| **Session** | Activity separated by gaps of inactivity (30 min) |
| **Global** | All events, with custom triggers |

## Watermarks

<p align="center"><img src="../assets/stream-windows.svg" alt="Animated: events fall into per-minute windows; the watermark emits results; a late event updates window 1" width="100%"/></p>

<p align="center"><sub>🎬 events fall into per-minute windows; the watermark emits results; a late event updates window 1</sub></p>

A watermark W(t) asserts "no more events with event time < t are expected". When the watermark passes a window's end, the window can be emitted.
- Heuristic watermarks (e.g., max event time seen − 5 s).
- **Allowed lateness**: keep window state a while longer; emit updates (retractions/refinements) for late events.
- Late beyond that → side output / dead letter.
- Triggers: on watermark, early (speculative) firings, late firings (Dataflow model, Akidau et al. 2015).

## Stateful processing
- Operators keep state (counts, joins, ML features) in local state backends (RocksDB in Flink), partitioned by key.
- **Checkpointing**: Flink uses asynchronous barrier snapshots (Chandy–Lamport variant): barriers flow with the stream; each operator snapshots state when barriers align → consistent global snapshot to durable storage (S3).
- On failure: restore last checkpoint, rewind sources (Kafka offsets) → replay.

## Exactly-once processing
- **Internal exactly-once**: state + source offsets snapshotted atomically (Flink checkpoints, Kafka Streams with transactions).
- **End-to-end exactly-once** requires sinks that are:
  - **Idempotent** (upsert by key), or
  - **Transactional** (two-phase commit sink: pre-commit at checkpoint, commit when checkpoint completes — Flink's TwoPhaseCommitSinkFunction with Kafka transactions).
- Kafka: idempotent producer (producer ID + sequence numbers dedupe) + transactions (atomic writes across partitions + offset commit) + `read_committed` consumers.

## Stream joins
- **Stream–stream join** (windowed): click events joined with impression events within 1 hour.
- **Stream–table join** (enrichment): event joined with latest user profile (table materialized from a changelog/CDC topic).
- **Table–table join**: materialized views maintained incrementally.
- Temporal joins: join with the table version valid at event time.

## Change Data Capture (CDC)
- Read the DB's replication log (Postgres logical decoding/WAL, MySQL binlog, MongoDB oplog, DynamoDB Streams) → publish row changes to Kafka.
- Tools: **Debezium**, Maxwell, AWS DMS, Fivetran.
- Uses: cache invalidation, search indexing, data warehouse sync, microservice data replication, outbox relay, audit logs.
- Initial snapshot + streaming; schema changes need handling (Schema Registry).

## Backpressure & scaling
- Pull-based consumption (Kafka) naturally buffers; Flink credit-based flow control propagates backpressure upstream.
- Scale by partitions/parallelism; key skew → hot subtasks (pre-aggregate with random salt, then combine).
- Monitor consumer lag, checkpoint duration, watermark delay.

## 🚧 Common pitfalls
- Using processing time for business metrics (wrong results on replays/backlogs).
- Unbounded state growth (set TTLs on state).
- Non-deterministic processing breaking replays.
- Ignoring reprocessing strategy (how do you fix a bug and recompute last month?).

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. What problem do watermarks solve, and what is the trade-off in choosing their delay?</b></summary>

Events arrive out of order, so the system never *knows* when a window is complete. A watermark is a heuristic declaration that events older than T are probably done, so the window can be emitted. A short delay gives fast but less complete results (more late events). A long delay gives more complete but slower results and more state held in memory.

</details>

<details>
<summary><b>2. How does Flink achieve exactly-once with Kafka as source and sink?</b></summary>

Flink periodically injects checkpoint barriers. Each operator snapshots its state, and the Kafka source records its offsets in the same snapshot. The Kafka sink writes within a Kafka transaction that's only committed when the checkpoint completes (two-phase commit). On failure everything rewinds to the last checkpoint, and uncommitted output is discarded, so each event affects the output exactly once.

</details>

<details>
<summary><b>3. Lambda vs Kappa architecture — when would you still choose Lambda?</b></summary>

When the batch layer's job is something the stream engine can't easily replicate, for example heavy ML feature backfills, complex joins over years of history, or when billing requires a fully recomputed, auditable batch result that reconciles and corrects the fast approximate stream.

</details>

---

[⬅️ Storage Engines, MVCC & Isolation Levels](05-storage-engines.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Event Sourcing & CQRS ➡️](07-event-sourcing-cqrs.md)

<!-- enriched:v1 -->
