# 04 — Database Fundamentals

> **⚡ In one sentence:** Databases store data durably and let you query it. SQL databases give you tables, joins and ACID transactions; NoSQL databases trade some of that for scale or flexibility. Indexes are what make queries fast.
>
> **🧩 Think of it like…** A database without an index is a book with no table of contents: to find "Paris" you read every page. An index is the alphabetical index at the back, which takes you to the right page in a few hops.


## 🤔 Why it matters
The database is usually the hardest component to scale and the most important to get
right: data outlives code.

## Relational databases (SQL)
Data in tables with rows and columns, related through keys; queried with SQL.
Examples: PostgreSQL, MySQL, SQL Server, Oracle, SQLite.

### ACID
| Property | Meaning |
|----------|---------|
| **Atomicity** | A transaction fully happens or not at all |
| **Consistency** | Transactions move DB from one valid state to another (constraints hold) |
| **Isolation** | Concurrent transactions don't interfere (to a defined degree) |
| **Durability** | Once committed, data survives crashes (write-ahead log, fsync) |

### Keys and relationships
- **Primary key**: unique row identifier.
- **Foreign key**: references another table's PK; enforces referential integrity.
- Relationships: one-to-one, one-to-many, many-to-many (via join table).

### Normalization
Removing redundancy so each fact is stored once.
- **1NF**: atomic values, no repeating groups.
- **2NF**: 1NF + no partial dependency on a composite key.
- **3NF**: 2NF + no transitive dependencies (non-key → non-key).
- **Denormalization**: intentionally duplicate data to speed up reads (at the cost of write complexity and possible inconsistency). Common at scale.

### Joins
`INNER`, `LEFT`, `RIGHT`, `FULL OUTER`, `CROSS`. Joins across shards are expensive — a big reason large systems denormalize.

## Indexes

<p align="center"><img src="../assets/db-index.svg" alt="Animated: full table scan checks 8 rows while a B-tree index finds the row in 3 hops" width="100%"/></p>

<p align="center"><sub>🎬 full table scan checks 8 rows while a B-tree index finds the row in 3 hops</sub></p>

An index is a data structure (usually a **B+ tree**) that lets the DB find rows without scanning the whole table.

- Lookups go from O(n) to O(log n).
- **Cost**: extra storage and slower writes (each index must be updated).
- **Composite index** `(country, city)` serves queries on `country` or `country+city`, not `city` alone (leftmost-prefix rule).
- **Covering index**: contains all columns a query needs → no table lookup.
- **Unique index**: enforces uniqueness.
- **Hash index**: O(1) equality lookups, no range queries.
- **Full-text index**: word search (or use a search engine).
- **Clustered index**: table rows physically ordered by the index (InnoDB PK).
- Use `EXPLAIN` to see query plans.

## NoSQL databases
"Not only SQL" — trade some relational features for scale, flexibility, or speed.

| Type | Model | Examples | Good for |
|------|-------|----------|----------|
| **Key-value** | `key → blob` | Redis, DynamoDB, Riak, etcd | Caching, sessions, simple lookups |
| **Document** | JSON-like documents | MongoDB, Couchbase, Firestore | Flexible schemas, nested objects, content |
| **Wide-column** | Rows with dynamic columns grouped in families | Cassandra, HBase, Bigtable, ScyllaDB | Massive write throughput, time series |
| **Graph** | Nodes + edges | Neo4j, Amazon Neptune, JanusGraph | Social graphs, recommendations, fraud |
| **Time-series** | Timestamped points | InfluxDB, TimescaleDB, Prometheus | Metrics, IoT |
| **Search** | Inverted index | Elasticsearch, OpenSearch, Solr | Full-text search, log analytics |
| **Vector** | Embeddings | pgvector, Pinecone, Milvus, Weaviate | Similarity search, RAG |

### BASE (typical NoSQL guarantees)
- **B**asically **A**vailable, **S**oft state, **E**ventual consistency.

## SQL vs NoSQL — how to choose
| Choose SQL when | Choose NoSQL when |
|-----------------|-------------------|
| Data is relational, needs joins | Access patterns are simple and known (key lookups) |
| Need strong transactions (money, inventory) | Massive scale / write throughput needed |
| Schema is stable | Schema varies or evolves rapidly |
| Complex ad-hoc queries/reporting | Low-latency at huge scale, horizontal scaling built-in |

Modern reality: the line is blurry. PostgreSQL has JSONB; DynamoDB and MongoDB support transactions; "NewSQL" (CockroachDB, Spanner, TiDB, YugabyteDB) gives SQL + horizontal scale. **Default to PostgreSQL unless you have a reason not to.**

## Transactions & concurrency basics
- **Isolation levels** (weakest → strongest): Read Uncommitted, Read Committed, Repeatable Read, Serializable (deep dive in advanced/05).
- **Anomalies**: dirty reads, non-repeatable reads, phantom reads, lost updates, write skew.
- **Pessimistic locking**: `SELECT ... FOR UPDATE` — lock before modify.
- **Optimistic locking**: version column; `UPDATE ... WHERE id=? AND version=?` — retry if 0 rows updated.

## Connection management
- DB connections are expensive (Postgres: one process per connection).
- Use **connection pools** (HikariCP, PgBouncer).

## 🎤 Interview tips & pitfalls
- Justify the database choice using **access patterns**, consistency needs, and scale.
- Mention indexes for your key queries.
- Pitfall: "use NoSQL because it scales" without explaining the data model.
- Pitfall: forgetting that every index slows writes.

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. Why does the composite index <code>(a, b)</code> not help <code>WHERE b = 5</code>?</b></summary>

The index is sorted by `a` first, then by `b` *within each `a`*. Rows with `b = 5` are scattered across every `a` group, so there's no single contiguous range to jump to. It's like a phone book sorted by last name, then first name: it can't help you find everyone named "John".

</details>

<details>
<summary><b>2. Give a scenario where denormalization is the right choice.</b></summary>

A social feed showing each post with the author's name and avatar. Joining `posts` to `users` for every feed read at 100k QPS is expensive, so you copy `author_name` and `author_avatar` into the post or feed record. Reads become one lookup; the cost is updating copies (often asynchronously) when a user changes their name.

</details>

<details>
<summary><b>3. What problem does optimistic locking solve, and when is it a bad fit?</b></summary>

It prevents **lost updates**: two users read version 7, both edit, and the second save silently overwrites the first. With `WHERE version = 7`, the second update matches 0 rows and must retry. It's a bad fit under **high contention** (hot inventory rows, counters), where most attempts conflict and retries waste work. Use atomic updates or pessimistic locks there.

</details>

---

[⬅️ APIs: REST, GraphQL, gRPC and Friends](03-apis.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Scaling Basics ➡️](05-scaling-basics.md)

<!-- enriched:v1 -->
