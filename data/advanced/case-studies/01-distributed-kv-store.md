# Case Study — Distributed Key-Value Store (Dynamo / Cassandra style)

> **🎯 The challenge in one line:** Build a Dynamo or Cassandra-style store: consistent hashing for placement, N = 3 replicas with tunable quorums, hinted handoff and Merkle-tree repair for failures, gossip for membership, and LSM trees on disk.

## 🗺️ Architecture at a glance

```mermaid
flowchart LR
  CL["Client (token-aware)"] --> CO["Coordinator node"]
  CO -- "W of N" --> R1[("Replica 1<br/>commit log · memtable · SSTables")]
  CO --> R2[("Replica 2")]
  CO --> R3[("Replica 3")]
  R1 <-. "gossip + Merkle repair" .-> R2
  R2 <-.-> R3
  CO -. "hinted handoff if down" .-> HH[("Neighbour node")]
```

<p align="center"><img src="../../assets/consistent-hashing.svg" alt="Animated: consistent hashing ring with virtual placement of keys" width="100%"/></p>

<p align="center"><sub>🎬 consistent hashing ring with virtual placement of keys</sub></p>


## 1. Requirements
**Functional**: `put(key, value)`, `get(key)`, `delete(key)`; values up to ~1 MB.
**Non-functional**: horizontally scalable to PBs, always writable (high availability), tunable consistency, low latency (single-digit ms p99), automatic failure handling, multi-datacenter.

## 2. Design choices (and why)
| Concern | Choice |
|---------|--------|
| Partitioning | Consistent hashing with vnodes |
| Replication | N = 3 replicas on distinct physical nodes / racks / AZs (preference list) |
| Consistency | Tunable quorums (R, W); default R = W = 2 |
| Write availability | Sloppy quorum + hinted handoff |
| Conflict detection | Vector clocks (or LWW with HLC timestamps for simplicity) |
| Permanent failure repair | Anti-entropy with Merkle trees |
| Membership & failure detection | Gossip + phi accrual detector |
| Storage engine | LSM tree (commit log + memtable + SSTables + Bloom filters + compaction) |

## 3. Write path
```
Client → any node (coordinator) or token-aware client
Coordinator → hash(key) → preference list [A, B, C]
            → send write to all 3; wait for W acks
Each replica: append to commit log (fsync policy) → memtable → ack
            memtable full → flush SSTable → compaction later
```
## 4. Read path

<p align="center"><img src="../../assets/quorum.svg" alt="Animated: quorum write and read with read repair" width="100%"/></p>

<p align="center"><sub>🎬 quorum write and read with read repair</sub></p>

```
Coordinator → request from R replicas (or all, using fastest R + digest requests)
            → compare versions → return newest (or siblings if concurrent)
            → read repair stale replicas (async or blocking)
Replica: memtable → row cache → Bloom filters → SSTable index → data blocks
```

## 5. Failure handling
- **Temporary failure**: hinted handoff to next healthy node; hints replayed on recovery (bounded hint window).
- **Permanent failure / long outage**: Merkle-tree anti-entropy repair (`nodetool repair`) per token range.
- **Node add/remove**: vnodes stream token ranges from existing owners; gossip spreads new ring.
- **Datacenter failure**: NetworkTopologyStrategy with replicas per DC; `LOCAL_QUORUM` for latency; `EACH_QUORUM` for stronger guarantees.

## 6. Deletes
Tombstones with grace period (`gc_grace_seconds`) so a down replica doesn't resurrect data; tombstones purged at compaction after the grace period (repair must run within it).

## 7. Consistency options
- `W + R > N` for read-your-latest-acknowledged-write.
- Lightweight transactions (Paxos per partition) for compare-and-set (`INSERT ... IF NOT EXISTS`) — slower, use sparingly.

## 8. Operational aspects
- Compaction strategy per workload (STCS / LCS / TWCS).
- Monitoring: p99 latency per coordinator & replica, pending compactions, hints, dropped mutations, tombstone warnings, GC pauses.
- Hot partitions: partition key design; split large partitions.

## 9. ⚖️ Trade-offs
AP with tunable consistency vs CP (etcd-like) designs; vector clocks (correct, complex, sibling handling) vs LWW (simple, may lose writes); repair cost vs consistency.

---

[⬅️ All case studies](README.md) &nbsp;·&nbsp; [🏠 Index](../../README.md)

<!-- enriched:v1 -->
