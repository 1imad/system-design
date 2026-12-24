# 05 — Storage Engines, MVCC & Isolation Levels

> **⚡ In one sentence:** B-trees update data in place and are great for reads. LSM trees append writes to memory and sorted files, then merge them later, which makes writes very fast. MVCC and isolation levels decide what concurrent transactions are allowed to see.
>
> **🧩 Think of it like…** A B-tree is a tidy filing cabinet where you file each paper in its exact folder right away. An LSM tree is an in-tray: you drop papers in instantly, and at night you sort the tray and merge it into the archive.


## 🤔 Why it matters
Understanding how data is laid out on disk explains why some databases excel at writes,
others at reads, and how to tune them.

## Two families
### B-Trees / B+Trees (update-in-place)
- Balanced tree of fixed-size pages (4–16 KB); internal nodes hold keys + child pointers; leaves hold data (or pointers) and are linked for range scans.
- Depth ~3–4 for billions of keys (branching factor hundreds).
- Writes modify pages in place → **WAL** (write-ahead log) for crash safety; random I/O.
- Page splits; fragmentation; latches for concurrency.
- Used by: PostgreSQL, MySQL InnoDB, SQL Server, Oracle, SQLite, LMDB (copy-on-write B-tree), BoltDB.

### LSM-Trees (Log-Structured Merge, O'Neil 1996; Bigtable 2006)

<p align="center"><img src="../assets/lsm-tree.svg" alt="Animated: writes fill a MemTable, flush to SSTables, then compact into a merged level" width="100%"/></p>

<p align="center"><sub>🎬 writes fill a MemTable, flush to SSTables, then compact into a merged level</sub></p>

```
write → WAL (append) + MemTable (sorted, in memory, e.g., skip list)
MemTable full → flush to immutable SSTable (Sorted String Table) on disk (L0)
Background compaction merges SSTables into larger sorted levels (L1, L2, ...)
read → MemTable → (Bloom filter check) → SSTables newest to oldest
```
- Sequential writes → very high write throughput; good compression.
- Deletes are **tombstones** removed during compaction.
- Reads may check several files → mitigated with **Bloom filters**, block caches, sparse indexes, fence pointers.
- **Compaction strategies**:
  - *Size-tiered* (STCS): merge similarly sized tables — good write throughput, higher space & read amplification.
  - *Leveled* (LCS): each level 10× previous, non-overlapping ranges — better reads & space, more write amplification.
  - *Time-window* (TWCS): for time-series with TTLs.
- Used by: RocksDB, LevelDB, Cassandra, ScyllaDB, HBase, Bigtable, InfluxDB, CockroachDB (Pebble), TiKV, Kafka-ish logs, DynamoDB (internally various).

### Amplification trade-offs (RUM conjecture: Read, Update, Memory — optimize two at the cost of the third)
| | B-Tree | LSM |
|---|-------|-----|
| Write amplification | Moderate (page rewrites + WAL) | Can be high (compaction rewrites) but sequential |
| Read amplification | Low (one path) | Higher (multiple levels) |
| Space amplification | Fragmentation | Obsolete versions until compaction |
| Best for | Read-heavy, transactional | Write-heavy, ingestion |

## Other structures
- **Hash index** (Bitcask): in-memory hash → offset in append-only log. Super-fast point lookups; keys must fit in RAM; no range scans.
- **Column stores** (see advanced/13): store each column separately → compression, vectorized scans.
- **Inverted indexes** (search), **R-trees** (spatial), **skip lists** (memtables, Redis sorted sets), **fractal trees / Bε-trees** (TokuDB), **WiscKey** (separate keys from values to reduce LSM write amp).

## Durability mechanics
- **WAL**: append the change and `fsync` before acknowledging; replay on crash. Group commit batches fsyncs.
- **Checkpoints**: flush dirty pages so WAL can be truncated.
- **Double-write buffer** (InnoDB) / full-page writes (Postgres) to survive torn pages.
- **ARIES** recovery: analysis, redo, undo.
- Beware disk caches lying about fsync, and `fsync` error handling ("fsyncgate" 2018).

## MVCC (Multi-Version Concurrency Control)
- Keep multiple versions of each row tagged with transaction IDs/timestamps. Readers see a consistent **snapshot** without blocking writers.
- PostgreSQL: new tuple version per update; `xmin/xmax`; **VACUUM** removes dead tuples (bloat, transaction ID wraparound).
- InnoDB: undo logs reconstruct old versions; purge thread.
- Spanner/CockroachDB: versions keyed by timestamp; GC after TTL.

## Isolation levels & anomalies
| Anomaly | Description |
|---------|-------------|
| Dirty read | See uncommitted data |
| Dirty write | Overwrite uncommitted data |
| Non-repeatable read (read skew) | Re-read row, different value |
| Phantom read | Re-run range query, new rows appear |
| Lost update | Two read-modify-write cycles; one overwrites the other |
| **Write skew** | Two transactions read overlapping data, write disjoint rows, violating an invariant (two doctors both go off call) |

| Level | Prevents | Notes |
|-------|----------|-------|
| Read Uncommitted | Dirty writes | Rarely used |
| Read Committed | + dirty reads | Default in Postgres, Oracle, SQL Server |
| Repeatable Read / **Snapshot Isolation** | + non-repeatable reads (SI also mostly phantoms) | MySQL default (RR); Postgres RR = SI. Allows write skew |
| **Serializable** | All of the above | Implemented by 2PL, SSI, or actual serial execution |

**Serializable implementations**
- **Actual serial execution**: single-threaded, in-memory, stored procedures (VoltDB, Redis scripts, H-Store).
- **Two-Phase Locking (2PL)**: shared/exclusive locks held until commit; predicate/index-range locks for phantoms; deadlock detection. Pessimistic; lower throughput.
- **Serializable Snapshot Isolation (SSI)**: optimistic; track read/write dependencies, abort on dangerous structures (Postgres SERIALIZABLE, CockroachDB).

Fixes for lost update/write skew below serializable: atomic updates (`SET x = x + 1`), `SELECT ... FOR UPDATE`, compare-and-set, materializing conflicts (lock rows representing the constraint).

## 🎤 Interview tips
- Write-heavy time-series or event ingestion → LSM-based store; mixed OLTP → B-tree RDBMS.
- Mention write skew when discussing booking/on-call invariants.

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. Why are LSM writes faster than B-tree writes?</b></summary>

An LSM write is an append to the WAL plus an insert into an in-memory sorted structure, with no random disk I/O on the write path. Disk writes happen later as large sequential flushes and compactions. A B-tree must find and modify the right on-disk page (random I/O, page splits) and log it.

</details>

<details>
<summary><b>2. What role do Bloom filters play in an LSM read?</b></summary>

A key could be in any of many SSTables. Each SSTable has a small in-memory Bloom filter; if it says "definitely not here", the read skips that file without touching disk. Only files that might contain the key are actually searched, which turns many potential disk reads into usually one or two.

</details>

<details>
<summary><b>3. Give an example of write skew and how serializable isolation prevents it.</b></summary>

Rule: at least one doctor must be on call. Alice and Bob are both on call. Each, in a separate transaction, checks "is someone else on call?" (yes, the other), then removes themselves. Under snapshot isolation both commit, leaving nobody on call. Serializable isolation detects the read/write dependency (or locks the rows read) and aborts one of them.

</details>

---

[⬅️ Replication Deep Dive: Quorums, Leaderless, CRDTs, Anti-Entropy](04-replication-deep-dive.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Stream Processing ➡️](06-stream-processing.md)

<!-- enriched:v1 -->
