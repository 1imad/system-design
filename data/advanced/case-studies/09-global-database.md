# Case Study — Globally Distributed SQL Database (Spanner / CockroachDB-like)

> **🎯 The challenge in one line:** Give developers SQL with ACID transactions that scales out and survives region failures. Split the keyspace into ranges, replicate each range with Raft, and order transactions with HLC or TrueTime timestamps.

## 🗺️ Architecture at a glance

```mermaid
flowchart TB
  SQL["SQL layer<br/>parse · plan · distribute"] --> TXN["Transaction layer<br/>MVCC · intents · parallel commit"]
  TXN --> DIST["Distribution layer<br/>range directory"]
  DIST --> RA["Range [a–f)<br/>Raft group"]
  DIST --> RB["Range [f–p)<br/>Raft group"]
  DIST --> RC["Range [p–z)<br/>Raft group"]
  RA --> N1[("us-east")] & N2[("eu-west")] & N3[("ap-south")]
```


## 1. Requirements
SQL with ACID transactions (serializable / externally consistent), horizontal scalability, survive zone and region failures automatically, low-latency local reads, data placement controls for residency.

## 2. Architecture layers
```
SQL layer (parser, optimizer, distributed execution)
   ↓
Transaction layer (MVCC, timestamps, intents, 2PC across ranges)
   ↓
Distribution layer (keyspace split into ranges ~512 MB; range directory/meta ranges)
   ↓
Replication layer (one Raft/Paxos group per range, 3–5 replicas across zones/regions)
   ↓
Storage engine (LSM: RocksDB/Pebble) per node
```

## 3. Ranges & placement

<p align="center"><img src="../../assets/raft-election.svg" alt="Animated: Raft leader election — each range in a global DB is its own Raft group" width="100%"/></p>

<p align="center"><sub>🎬 Raft leader election — each range in a global DB is its own Raft group</sub></p>

- Sorted keyspace (table/index prefixes) split into ranges; auto-split on size/load; merge when small.
- Each range is a Raft group; **leaseholder** (usually Raft leader) serves consistent reads without consensus round trip.
- Placement policies: zone survival vs region survival; regional tables, regional-by-row (row's home region column), global tables (fast reads everywhere, slower writes).
- Rebalancing replicas & leases based on load and locality.

## 4. Transactions
- MVCC with timestamps from TrueTime (Spanner) or HLC (CockroachDB).
- Writes place **intents** (provisional values) + a transaction record; commit flips the record → intents resolved asynchronously.
- Multi-range transactions = 2PC where participants are Raft groups (no blocking on coordinator crash because the transaction record itself is replicated).
- **Parallel commits** (CockroachDB) reduce commit to one round of consensus latency.
- Conflict handling: write-write conflicts → wait/push/abort with priorities; read-write → timestamp push / read refresh; uncertainty intervals handle clock skew.
- Spanner read-only transactions at a timestamp are lock-free; stale reads (`AS OF SYSTEM TIME`) served by any replica (follower reads).

## 5. Latency model
- Write latency ≈ consensus round trip to nearest quorum. Region-survivable writes need cross-region quorum (~tens of ms+).
- Reads at leaseholder: local if leaseholder in your region; otherwise cross-region (use follower reads for bounded staleness, or place leaseholders near users).

## 6. Failure handling
- Node failure: Raft elects new leader for affected ranges (seconds); under-replicated ranges up-replicated elsewhere.
- Region failure: with region survival goal, ranges keep quorum in remaining regions.
- Clock skew beyond max offset → node self-terminates to protect consistency (CockroachDB).

## 7. ⚖️ Trade-offs
Strong consistency and SQL at global scale cost write latency; schema design must consider locality (avoid sequential keys → hot ranges; use hash-sharded indexes or UUIDs); operational complexity vs managed offerings.

---

[⬅️ All case studies](README.md) &nbsp;·&nbsp; [🏠 Index](../../README.md)

<!-- enriched:v1 -->
