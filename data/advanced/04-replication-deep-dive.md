# 04 — Replication Deep Dive: Quorums, Leaderless, CRDTs, Anti-Entropy

> **⚡ In one sentence:** Leaderless databases write to and read from several replicas (quorums), repair stale copies in the background (read repair, Merkle trees), and either pick a winner or merge conflicting updates. CRDTs are data types designed so merges always converge.
>
> **🧩 Think of it like…** Three friends each keep a copy of a shared shopping list. As long as you tell at least two of them about each change and ask at least two before shopping, you'll always hear the latest list, and they can compare notes later to fix whoever is behind.


## Quorum mechanics

<p align="center"><img src="../assets/quorum.svg" alt="Animated: W=2 write and R=2 read overlap on one replica; the stale replica is repaired" width="100%"/></p>

<p align="center"><sub>🎬 W=2 write and R=2 read overlap on one replica; the stale replica is repaired</sub></p>

N replicas, write quorum W, read quorum R.
- **R + W > N** → every read quorum intersects every write quorum.
- **W > N/2** → two concurrent writes can't both succeed on disjoint sets.
- Still not linearizable by itself: concurrent read during a write may see new value from one replica and another read may see old (fix: read repair synchronously before returning — ABD algorithm).
- Edge cases: sloppy quorums, failed writes partially applied, clock-based LWW losing writes, node restored from old backup.

## Leaderless replication details (Dynamo paper, 2007)
- **Preference list** of N nodes on consistent hash ring.
- **Coordinator** (any node) forwards to N, waits for W/R.
- **Sloppy quorum + hinted handoff**: write to first W *healthy* nodes on the ring even if not in the preference list; they hold "hints" and forward when the home node recovers. Improves write availability; weakens R+W>N guarantees.
- **Read repair**: on read, compare versions, write latest back to stale replicas.
- **Anti-entropy with Merkle trees**: each node builds a hash tree over key ranges; compare roots → recurse into differing subtrees → sync only differing keys. Efficient for large datasets.
- **Gossip protocol** for membership and failure detection (each node periodically exchanges state with random peers; information spreads in O(log N) rounds). **Phi accrual failure detector** outputs a suspicion level instead of binary up/down (Cassandra, Akka).
- **Conflict detection** with version vectors; client receives siblings and merges (Riak), or LWW (Cassandra).

## Conflict resolution strategies
| Strategy | Notes |
|----------|-------|
| Last-write-wins (LWW) | Simple; silently loses concurrent writes; relies on clocks |
| Application merge | Return siblings to client (Amazon shopping cart: union of items — deleted items may reappear) |
| Operational Transformation (OT) | Transform concurrent operations against each other (Google Docs) — needs a central server typically |
| **CRDTs** | Data types that mathematically guarantee convergence |

## CRDTs (Conflict-free Replicated Data Types)
Replicas update independently and merge without coordination; all replicas that have received the same updates converge (**strong eventual consistency**).
- **State-based (CvRDT)**: merge function is commutative, associative, idempotent (a join-semilattice). Ship full state (or deltas — δ-CRDTs).
- **Operation-based (CmRDT)**: ship operations; requires reliable causal delivery; ops must commute.

**Common CRDTs**
| Type | Idea |
|------|------|
| **G-Counter** | Vector of per-node counts; value = sum; merge = elementwise max |
| **PN-Counter** | Two G-Counters (increments, decrements) |
| **G-Set** | Grow-only set; merge = union |
| **2P-Set** | Add set + remove (tombstone) set; can't re-add |
| **LWW-Element-Set** | Timestamps per add/remove |
| **OR-Set** (observed-remove) | Unique tags per add; remove deletes observed tags → add wins over concurrent remove |
| **LWW-Register / MV-Register** | Single value; multi-value keeps concurrent siblings |
| **RGA, Logoot, LSEQ, YATA, Fugue** | Sequence CRDTs for collaborative text (Yjs, Automerge) |
| **Maps / JSON CRDTs** | Automerge, Yjs nested structures |
```python
# G-Counter
class GCounter:
    def __init__(self, node, nodes): self.node, self.c = node, {n: 0 for n in nodes}
    def inc(self, k=1): self.c[self.node] += k
    def value(self): return sum(self.c.values())
    def merge(self, other):
        for n, v in other.c.items(): self.c[n] = max(self.c.get(n, 0), v)
```
Used in: Riak data types, Redis Enterprise active-active (CRDBs), Azure Cosmos DB, Figma (CRDT-inspired), Apple Notes, Yjs/Automerge for local-first apps, SoundCloud Roshi.
Costs: metadata overhead (tombstones, tags), garbage collection complexity, not all invariants expressible (e.g., "balance ≥ 0" needs coordination — see **CALM theorem**: monotonic programs are coordination-free).

## Chain replication (van Renesse & Schneider, 2004)
```
write → Head → node → node → Tail → ack
read  ──────────────────────► Tail
```
- Strong consistency, high throughput; reads only from tail (CRAQ allows reads from any node with version checks).
- Requires a master (e.g., ZooKeeper) to reconfigure chain on failure. Used in Azure Storage-like systems, FAWN, HyperDex.

## Primary-backup vs state machine replication
- Primary-backup: primary executes, ships state/results to backups.
- SMR: all replicas execute the same ordered commands (requires determinism).

## Geo-replication considerations
- Synchronous cross-region = high write latency; async = data loss window (RPO > 0).
- Per-region leaders with data homing (users' data lives in their home region).
- Witness/arbiter replicas for quorum without full data copies.

## 🎤 Interview tips
- For an AP counter (likes), propose a CRDT G-Counter or sharded counters.
- Mention Merkle trees for anti-entropy and gossip for membership in any Dynamo-style design.

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. Why is an OR-Set preferred over a 2P-Set?</b></summary>

A 2P-Set records removals in a tombstone set, so once an element is removed it can **never be re-added** (the tombstone always wins). An OR-Set tags every add with a unique ID, and a remove deletes only the tags it has seen, so a later or concurrent add (new tag) survives. That matches what users expect: add after remove works.

</details>

<details>
<summary><b>2. How do Merkle trees minimize data transfer during repair?</b></summary>

Each replica builds a hash tree over its key ranges, where each parent is the hash of its children. Replicas compare root hashes: if equal, everything matches and nothing is sent. If not, they descend only into child ranges whose hashes differ, narrowing down to the few out-of-sync keys, so transfer is proportional to the differences rather than the dataset.

</details>

<details>
<summary><b>3. Why can't a CRDT enforce "account balance never negative"?</b></summary>

CRDTs let every replica accept updates without coordinating, and merge later. Two replicas can each see a balance of $100 and each approve a $80 withdrawal; the merged result is −$60. Preventing that requires checking a global invariant *before* accepting, which needs coordination (consensus or locks). By the CALM theorem, non-monotonic invariants require coordination.

</details>

---

[⬅️ Time, Clocks & Ordering](03-time-clocks-ordering.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Storage Engines, MVCC & Isolation Levels ➡️](05-storage-engines.md)

<!-- enriched:v1 -->
