# 03 — Time, Clocks & Ordering

> **⚡ In one sentence:** Machines' clocks drift and jump, so "which happened first?" can't trust wall-clock time. Logical clocks (Lamport, vector clocks) track cause and effect, and hybrid clocks or Google's TrueTime bound clock uncertainty for global ordering.
>
> **🧩 Think of it like…** Two people writing letters without dates can still prove order: "as you said in your letter #3…" shows yours came after theirs. Vector clocks are like each letter listing how many letters you've seen from every friend.


## 🤔 Why it matters
"Which happened first?" decides conflict resolution, transaction ordering, lease validity,
and log correctness. In distributed systems there is no single global clock.

## Physical clocks
- Quartz clocks drift (~10–200 ppm → up to ~17 s/day worst case); **NTP** syncs to within ms on LAN, tens of ms on the internet. **PTP** gets sub-µs with hardware support.
- **Time-of-day clock** (wall clock) can jump backwards (NTP step, leap seconds). **Monotonic clock** only moves forward — use it for measuring durations and timeouts.
- Danger: using wall-clock timestamps for **last-write-wins** — a node with a fast clock silently wins; writes with "earlier" timestamps are dropped.
- Leap seconds have caused outages (2012 Linux livelock); many clouds use **leap smearing**.

## Happens-before (Lamport, 1978)
Event a → b (a happened before b) if: same process and a precedes b; or a is a send and b is the matching receive; or transitively. Otherwise a and b are **concurrent**.

## Lamport clocks
Each node keeps counter C.
- On local event: C += 1.
- On send: attach C.
- On receive (t): C = max(C, t) + 1.
Property: a → b ⇒ L(a) < L(b). **Converse doesn't hold** — can't detect concurrency. Tie-break with node ID → total order consistent with causality (used for total-order broadcast, mutual exclusion).

## Vector clocks

<p align="center"><img src="../assets/vector-clocks.svg" alt="Animated: vector clocks updating on three processes and detecting a concurrent pair" width="100%"/></p>

<p align="center"><sub>🎬 vector clocks updating on three processes and detecting a concurrent pair</sub></p>

Each node keeps a vector V[n] of counters, one per node.
- Local event: V[self] += 1.
- Send: attach V.
- Receive W: V = elementwise max(V, W); V[self] += 1.
Compare: V ≤ W if all components ≤. If neither V ≤ W nor W ≤ V → **concurrent** → conflict.
```
A: [1,0,0] → send to B
B: [1,1,0]                  C: [0,0,1]
[1,1,0] vs [0,0,1] → concurrent
```
- **Version vectors**: per-replica counters attached to data versions (Dynamo, Riak) to detect siblings.
- Size grows with number of nodes/clients → **dotted version vectors**, pruning.

## Hybrid Logical Clocks (HLC)
Combine physical time with a logical counter: `(pt, l)`; stays close to wall time but preserves causality even with skew. Fits in 64 bits. Used by CockroachDB, YugabyteDB, MongoDB (cluster time).

## Google TrueTime (Spanner)
- GPS receivers + atomic clocks in each datacenter; API returns an interval `[earliest, latest]` with bounded uncertainty ε (~1–7 ms).
- **Commit wait**: after choosing commit timestamp s, wait until `TT.now().earliest > s` before making the commit visible → guarantees **external consistency** (if T1 commits before T2 starts, s1 < s2) globally.
- CockroachDB without atomic clocks: uses HLC + max clock offset, and **uncertainty intervals** that trigger read restarts; offers serializable, not strict serializable across all cases.
- AWS Time Sync / ClockBound and similar now offer bounded-uncertainty clocks in clouds.

## Ordering guarantees in practice
| Need | Mechanism |
|------|-----------|
| Total order of all events | Single leader / consensus log (Raft), sequencer |
| Per-key order | Partition by key (Kafka partition, shard) |
| Causal order | Vector clocks, causal metadata, session tokens |
| Unique sortable IDs | Snowflake (timestamp + node + sequence), ULID, UUIDv7 — "roughly" time ordered |
| Globally consistent snapshots | TrueTime/HLC timestamps, Chandy–Lamport snapshot algorithm |

## Total order broadcast
Deliver messages to all nodes reliably in the same order — equivalent to consensus. Underlies replicated logs (ZAB, Raft, Kafka per partition).

## Leases and clocks
Leases depend on bounded clock drift; a paused process (GC, VM migration) may believe its lease is valid when it isn't → use **fencing tokens** (advanced/11).

## 🎤 Interview tips
- Never use wall clocks across machines to order events that matter; say "version vectors / logical clocks / single sequencer".
- Know why Spanner waits out the uncertainty.

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. Why can't Lamport clocks detect concurrency?</b></summary>

A Lamport clock is one number per event. Causality guarantees `a → b ⇒ L(a) < L(b)`, but `L(a) < L(b)` can also happen for unrelated events, so from the numbers alone you can't tell "happened before" from "just concurrent". Vector clocks keep one counter per process, which preserves enough information to tell.

</details>

<details>
<summary><b>2. Compare two vector clocks [2,1,0] and [1,2,0].</b></summary>

[2,1,0] has a bigger A-count (2 > 1) but [1,2,0] has a bigger B-count (2 > 1). Neither is ≤ the other in every slot, so the events are **concurrent**: neither knew about the other, and if they touched the same data it's a conflict.

</details>

<details>
<summary><b>3. What does Spanner's commit-wait buy, and what does it cost?</b></summary>

Commit-wait means Spanner picks a commit timestamp, then waits out the clock uncertainty (a few ms) before revealing the commit. That guarantees any transaction starting later anywhere in the world gets a larger timestamp, giving **external consistency** (real-time order) globally. The cost is a few extra milliseconds per write and dependence on special GPS and atomic-clock hardware.

</details>

---

[⬅️ Distributed Transactions](02-distributed-transactions.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Replication Deep Dive: Quorums, Leaderless, CRDTs, Anti-Entropy ➡️](04-replication-deep-dive.md)

<!-- enriched:v1 -->
