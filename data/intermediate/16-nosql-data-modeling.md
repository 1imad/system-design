# 16 — NoSQL Data Modeling

> **⚡ In one sentence:** In SQL you model the data and query it any way later. In NoSQL you list your queries first, then shape the data so each query is a single fast lookup, duplicating data where needed.
>
> **🧩 Think of it like…** SQL is a well-organised filing cabinet you can search any way you like. NoSQL is a set of labelled grab-and-go boxes packed for specific trips: perfect for the trips you planned, awkward for one you didn't.


## Core principle
SQL: model the **entities**, then write any query. NoSQL: start from the **access patterns**,
then design the data so each query is a single efficient lookup.

## Key-value (Redis, DynamoDB, etcd)
- Key design is everything: `user:42:profile`, `session:abc123`, `rate:user:42:202612241905`.
- Redis structures: hash (object fields), list (queue, timeline), set (followers), sorted set (leaderboards, time-ordered feeds, rate-limit logs), stream (log), bitmap (daily active flags), HyperLogLog (unique counts), geo (nearby search).

## Document (MongoDB, Firestore, Couchbase)
- **Embed** when data is read together, bounded in size, and owned by the parent (order with its line items).
- **Reference** when data is shared, unbounded, or updated independently (user referenced by many posts).
- Watch document size limits (MongoDB 16 MB) and unbounded arrays.
```json
{ "_id": "order_9", "user_id": "u42", "status": "paid",
  "items": [{"sku": "A1", "qty": 2, "price": 9.99}],
  "shipping": {"city": "Austin", "zip": "78701"} }
```

## Wide-column (Cassandra, ScyllaDB, HBase, Bigtable)
- Table has a **partition key** (which node) and **clustering columns** (sort order within partition).
- Design **one table per query**; duplicate data freely (writes are cheap).
- Keep partitions bounded (< ~100 MB, < ~100k rows); use time buckets.
```sql
-- Query: messages in a conversation, newest first
CREATE TABLE messages_by_conversation (
  conversation_id uuid,
  bucket int,               -- e.g., month, to bound partition size
  message_id timeuuid,
  sender_id uuid,
  body text,
  PRIMARY KEY ((conversation_id, bucket), message_id)
) WITH CLUSTERING ORDER BY (message_id DESC);
```
- No joins, limited secondary indexes; avoid `ALLOW FILTERING`.
- Tunable consistency, LWW conflict resolution, tombstones on delete (beware tombstone-heavy reads).

## DynamoDB single-table design
- Primary key = partition key (PK) + optional sort key (SK). Overload generic attribute names to store multiple entity types in one table.
```
PK            SK                     attributes
USER#42       PROFILE                name, email
USER#42       ORDER#2026-12-01#9     total, status
USER#42       ORDER#2026-12-20#13    total, status
ORDER#9       ITEM#A1                qty, price
```
- "Get user + recent orders" = one `Query(PK=USER#42, SK begins_with ORDER#)`.
- **GSIs** (global secondary indexes) for alternate access patterns (eventually consistent); **LSIs** share partition key.
- Capacity modes: on-demand vs provisioned; avoid hot partitions (each partition ~3,000 RCU / 1,000 WCU).
- DynamoDB Streams for CDC; TTL attribute for expiry; transactions up to 100 items.

## Graph (Neo4j, Neptune, TigerGraph)
- Nodes, relationships, properties. Query languages: Cypher, Gremlin, SPARQL, GQL.
- Excels at multi-hop traversals: friends-of-friends, fraud rings, recommendation paths, knowledge graphs.
- Large social graphs at big tech are often stored in sharded KV/SQL with graph APIs (Facebook TAO).

## Time-series (InfluxDB, TimescaleDB, Prometheus, ClickHouse)
- Append-heavy, time-ordered, queries by time range + tags.
- Downsampling, retention policies, compression (delta-of-delta, Gorilla encoding).

## Modeling checklist
1. List every access pattern with expected QPS and latency.
2. Choose partition keys for even distribution.
3. Choose sort keys to serve range queries.
4. Decide denormalization & how duplicates stay in sync (transactions, streams, batch repair).
5. Estimate partition sizes and growth.
6. Plan for hot keys.

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. Design a Cassandra table for "latest 50 readings for a sensor".</b></summary>

```sql
CREATE TABLE readings_by_sensor (
  sensor_id uuid, day date, ts timestamp, value double,
  PRIMARY KEY ((sensor_id, day), ts)
) WITH CLUSTERING ORDER BY (ts DESC);
-- SELECT * FROM readings_by_sensor WHERE sensor_id=? AND day=? LIMIT 50;
```
The partition `(sensor_id, day)` keeps partitions bounded, and the newest-first clustering makes "latest 50" a single sequential read.

</details>

<details>
<summary><b>2. When would you embed vs reference in MongoDB?</b></summary>

**Embed** when the child data is read together with the parent, is bounded in size, and belongs only to it (an order's line items, a user's addresses). **Reference** when it's shared by many parents, grows without bound, or changes independently (the product catalogue an order points to, a user's millions of posts).

</details>

<details>
<summary><b>3. Why is single-table design popular in DynamoDB?</b></summary>

DynamoDB has no joins, and each request costs latency and capacity. Storing related items under the same partition key with different sort keys (user profile + orders + addresses) lets one `Query` return a whole object graph in a single round trip, with predictable performance at any scale.

</details>

---

[⬅️ Idempotency, Retries, Timeouts](15-idempotency-retries-timeouts.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [The System Design Interview Framework ➡️](17-interview-framework.md)

<!-- enriched:v1 -->
