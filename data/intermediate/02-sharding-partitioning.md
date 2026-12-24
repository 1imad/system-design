# 02 — Sharding & Partitioning

> **⚡ In one sentence:** Sharding splits one big dataset across many machines by a key (like user_id), so each machine stores and serves only a slice. Choose the key well, or one shard ends up doing all the work.
>
> **🧩 Think of it like…** A library too big for one building is split across branches by the author's surname: A–F in branch 1, G–M in branch 2. Finding a book means first working out which branch, and a sudden craze for authors starting with 'S' overloads one branch (a hot shard).

<p align="center"><img src="../assets/sharding.svg" alt="Animated: keys are hashed by a router and land on one of three shards" width="100%"/></p>

<p align="center"><sub>🎬 keys are hashed by a router and land on one of three shards</sub></p>


## 🤔 Why it matters
When data or write volume exceeds one machine, split it across machines. Each piece is a
**partition** (a.k.a. shard, region in HBase, tablet in Bigtable, vnode in Cassandra).

## Vertical vs horizontal partitioning
- **Vertical partitioning**: split by columns/tables or by feature (users DB, orders DB, products DB). Simple first step; limited.
- **Horizontal partitioning (sharding)**: split rows across nodes by a **shard key**.

## Sharding strategies
| Strategy | How | Pros | Cons |
|----------|-----|------|------|
| **Range-based** | Key ranges: A–F → shard1, G–M → shard2; or by date | Efficient range scans | Hot spots (e.g., all today's writes hit one shard) |
| **Hash-based** | `hash(key) % N` | Even distribution | Range queries scatter; changing N moves almost everything |
| **Consistent hashing** | Hash ring with virtual nodes | Adding nodes moves ~1/N keys | Slightly more complex (see 03) |
| **Directory / lookup-based** | Lookup service maps key → shard | Flexible, can move individual tenants | Lookup service is a dependency/SPOF; extra hop |
| **Geo-based** | By region/country | Data locality, compliance | Uneven region sizes |
| **Entity/tenant-based** | Per customer | Isolation | Big tenants become hot |

## Choosing a shard key
Good shard keys have:
1. **High cardinality** (many distinct values).
2. **Even distribution** of reads/writes.
3. **Query alignment** — most queries contain the key so they hit one shard.

Examples:
- Chat app: shard messages by `conversation_id` (all messages in a chat on one shard).
- E-commerce orders: shard by `user_id` (user's order history is local); but merchant-side queries need a secondary index or separate copy.
- Time-series: compound key `(sensor_id, time_bucket)` to avoid "today" hotspot.

## Hot spots / celebrity problem
A single key (Justin Bieber's user ID) can overwhelm a shard.
- Add a random suffix to hot keys (`key#0..key#9`) and scatter writes; reads gather from all 10.
- Dedicated shard for big tenants.
- Cache hot reads aggressively.

## Secondary indexes in a sharded world
- **Local (document-partitioned) index**: each shard indexes its own data. Writes are local; reads by secondary key must **scatter-gather** to all shards. (MongoDB, Cassandra, Elasticsearch)
- **Global (term-partitioned) index**: index itself partitioned by the indexed term. Reads hit one index shard; writes update a remote index (usually async). (DynamoDB GSIs)

## Rebalancing
When adding nodes, data must move.
- **Don't use `hash % N`** — changing N remaps ~all keys.
- **Fixed number of partitions** (e.g., 1,000 partitions for 10 nodes, each node owns 100): move whole partitions to new nodes. Used by Elasticsearch, Riak, Couchbase, Kafka (partitions), Redis Cluster (16,384 hash slots).
- **Dynamic partitioning**: split partitions when they grow past a threshold, merge when small (HBase, Bigtable, MongoDB ranges, CockroachDB/TiKV ranges ~64–512 MB).
- **Proportional to nodes**: fixed number per node (Cassandra vnodes).
- Prefer automated-but-supervised rebalancing; fully automatic + failure detection can cascade.

## Request routing
How does a client find the right shard?
1. Any node accepts and forwards (Cassandra gossip).
2. Routing tier/proxy (Vitess VTGate, mongos, twemproxy).
3. Client is partition-aware (Redis Cluster clients, Kafka clients).
Metadata often stored in ZooKeeper/etcd.

## Problems sharding introduces
- **Cross-shard joins** → denormalize, application-level joins, or broadcast small tables.
- **Cross-shard transactions** → 2PC or sagas (advanced/02); design to avoid.
- **Global unique IDs** → Snowflake IDs, UUIDs (see below).
- **Aggregations** (counts, top-K) → scatter-gather or precompute.
- **Operational complexity** (backups, schema changes across shards).

## Unique ID generation
| Method | Notes |
|--------|-------|
| DB auto-increment | Doesn't work across shards (unless offset/step per shard) |
| UUID v4 | 128-bit random, no coordination; poor index locality |
| UUID v7 / ULID | Time-ordered + random — good index locality |
| **Twitter Snowflake** | 64-bit: 1 sign + 41 bits ms timestamp + 10 bits machine ID + 12 bits sequence → 4,096 IDs/ms/machine, sortable |
| Ticket server (Flickr) | Central DB(s) handing out IDs |
| Range allocation | Each server reserves a block from a coordinator |

## Tools
Vitess (MySQL, YouTube), Citus (Postgres), MongoDB sharding, Cassandra/Scylla, CockroachDB/TiDB/YugabyteDB/Spanner (auto-sharding NewSQL), Redis Cluster.

## 🎤 Interview tips & pitfalls
- Shard only when needed — replicas + caching + vertical scaling go a long way.
- Always state the shard key and justify it against the main queries.
- Pitfall: sharding by timestamp for write-heavy loads (hotspot).

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. Why is <code>hash(key) % N</code> bad when N changes?</b></summary>

The shard depends on N itself. Going from 4 to 5 shards changes `hash % 4` to `hash % 5` for about 80% of keys, so nearly all data must move and caches go cold at once. Consistent hashing or a fixed number of logical partitions avoids this.

</details>

<details>
<summary><b>2. Pick a shard key for a multi-tenant SaaS app and defend it.</b></summary>

Usually `tenant_id`. Almost every query is scoped to one tenant, so it stays on one shard (fast, transactional, easy isolation). Very large tenants can get dedicated shards, or a compound key `(tenant_id, entity_id)` to spread them. Avoid `created_at`, which hot-spots, and random IDs, which force cross-shard queries.

</details>

<details>
<summary><b>3. How do local vs global secondary indexes differ in read/write cost?</b></summary>

**Local index** (one per shard): writes stay on one shard and are cheap, but a query by the secondary attribute must ask *every* shard (scatter-gather). **Global index** (partitioned by the indexed value): the query goes to one index shard, but each write may update a remote index partition, usually asynchronously, so the index can lag.

</details>

---

[⬅️ Database Replication](01-database-replication.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Consistent Hashing ➡️](03-consistent-hashing.md)

<!-- enriched:v1 -->
