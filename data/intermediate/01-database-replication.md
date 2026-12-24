# 01 — Database Replication

> **⚡ In one sentence:** Replication keeps copies of the same data on several machines, so you survive crashes and can serve more reads. The catch: copies update a little late (lag), and when several copies accept writes they can disagree.
>
> **🧩 Think of it like…** A teacher (the leader) writes on the board and students (followers) copy it into notebooks. Students who write slowly are briefly out of date. If two teachers write on two different boards at once, someone has to reconcile them.

<p align="center"><img src="../assets/replication-lag.svg" alt="Animated: write goes to the leader, a slow follower serves a stale read until it catches up" width="100%"/></p>

<p align="center"><sub>🎬 write goes to the leader, a slow follower serves a stale read until it catches up</sub></p>


## 🤔 Why it matters
Replication keeps copies of data on multiple nodes for **availability** (survive node loss),
**read scalability** (serve reads from replicas), and **latency** (copies near users).

## Single-leader (primary/replica, master/slave)
```
Writes ──► Leader ──(replication log)──► Follower 1 ──► reads
                         └──────────────► Follower 2 ──► reads
```
- All writes go to the leader; followers apply the leader's log in order.
- Used by PostgreSQL, MySQL, MongoDB (replica sets), Redis, SQL Server.

### Synchronous vs asynchronous
| | Synchronous | Asynchronous | Semi-sync |
|---|------------|--------------|-----------|
| Leader waits for follower ack? | Yes | No | Waits for ≥1 follower |
| Durability on leader crash | No data loss | Can lose recent writes | No loss if 1 replica acked |
| Write latency | Higher | Lowest | Moderate |
| Availability | Leader blocks if follower is down | High | Good |

### Replication log formats
- **Statement-based**: ship SQL statements (problems: `NOW()`, `RAND()`, triggers).
- **WAL shipping / physical**: ship storage engine bytes (tied to version).
- **Logical (row-based)**: ship row-level changes — decoupled, enables CDC (Debezium).
- **Trigger-based**: custom app-level replication.

### Failover
1. Detect leader failure (heartbeat timeout).
2. Choose new leader (most up-to-date replica; via consensus or orchestrator like Patroni/Orchestrator).
3. Reconfigure clients/other replicas to use the new leader.

**Pitfalls**: lost async writes, **split brain** (two leaders — use fencing/STONITH), choosing the timeout (too short → unnecessary failovers; too long → longer outage), conflicts with external systems (e.g., reused auto-increment IDs leaked to Redis — GitHub 2012 incident).

## Replication lag problems & fixes
Async replicas are **eventually consistent**; lag can be ms to minutes.

| Anomaly | Example | Fix |
|---------|---------|-----|
| **Read-your-writes** | User updates profile, refreshes, sees old version | Read own data from leader for X seconds after write; track write timestamp/LSN and read from replica only if caught up |
| **Monotonic reads** | User sees a comment, refreshes, comment disappears (hit a staler replica) | Pin a user to one replica (hash user ID) |
| **Consistent prefix reads** | See an answer before its question (partitioned data) | Write causally related data to the same partition; causal tracking |

## Multi-leader replication
Several nodes accept writes, replicating to each other.
- Use cases: multi-datacenter writes, offline clients (each device is a "leader": calendars, notes), collaborative editing.
- **Problem: write conflicts.** Resolution strategies:
  - Last-write-wins (LWW) by timestamp — simple, loses data.
  - Higher replica ID wins.
  - Merge values (e.g., union of sets).
  - Record conflicts and let app/user resolve.
  - CRDTs / operational transform (advanced/04).
- Topologies: circular, star, all-to-all (all-to-all most robust but ordering issues).

## Leaderless replication (Dynamo-style)

<p align="center"><img src="../assets/quorum.svg" alt="Animated: quorum write to 2 of 3 replicas, quorum read overlaps and repairs the stale replica" width="100%"/></p>

<p align="center"><sub>🎬 quorum write to 2 of 3 replicas, quorum read overlaps and repairs the stale replica</sub></p>

Any replica accepts writes; clients write to/read from several nodes. Cassandra, Riak, DynamoDB (internally), ScyllaDB, Voldemort.
- **Quorums**: N replicas, write to W, read from R. If **R + W > N**, read and write sets overlap → reads see the latest write (usually).
  - Typical N=3, W=2, R=2.
  - W=N, R=1 → fast reads, slow/fragile writes.
- **Read repair**: on read, update stale replicas.
- **Anti-entropy**: background Merkle-tree comparison syncs replicas.
- **Sloppy quorum & hinted handoff**: if home nodes are down, write to other nodes temporarily, hand off later (more available, weaker guarantees).
- Detecting concurrent writes: version vectors (advanced/03).

## Comparison
| | Single-leader | Multi-leader | Leaderless |
|---|--------------|--------------|-----------|
| Write availability | Leader is bottleneck/SPOF until failover | High | High |
| Conflicts | None | Yes | Yes |
| Consistency | Strong on leader, eventual on followers | Eventual | Tunable |
| Complexity | Low | High | Medium–high |

## 🎤 Interview tips & pitfalls
- "Add read replicas" is a fine answer for read-heavy loads — but mention replication lag and read-your-writes.
- Pitfall: assuming replicas help write throughput (they don't with single leader).

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. Why does R + W &gt; N give overlapping quorums?</b></summary>

With N replicas, a write touches W of them and a read touches R. If R + W > N, the two sets together contain more members than exist, so by the pigeonhole principle at least one replica is in both and holds the newest version. Example: N = 3, W = 2, R = 2, and 2 + 2 > 3.

</details>

<details>
<summary><b>2. How would you implement read-your-writes with async replicas?</b></summary>

After a user writes, remember the write's log position or timestamp (in their session or cookie). For their next reads, either read from the leader for a few seconds, or pick a replica only if it has replayed at least that position. Alternatively, always read the user's *own* profile from the leader and everything else from replicas.

</details>

<details>
<summary><b>3. What causes split brain and how is it prevented?</b></summary>

A network partition or a slow leader makes followers think the leader is dead. They elect a new one while the old leader keeps accepting writes, so now there are two leaders. Prevent it with majority-based election (only one side of a partition can have a quorum), fencing tokens or epochs so storage rejects the old leader, and STONITH (forcibly shutting down the old node).

</details>

---

⬅️ _start of level_ &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Sharding & Partitioning ➡️](02-sharding-partitioning.md)

<!-- enriched:v1 -->
