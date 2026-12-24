# 11 — Distributed Coordination: Locks, Leases, Leader Election

> **⚡ In one sentence:** Locks and leader election across machines are tricky because a process can pause, or the network can delay it, and keep acting after its lock has expired. Use a consensus-backed service (etcd, ZooKeeper) plus fencing tokens so stale lock holders are rejected.
>
> **🧩 Think of it like…** A hotel key card stops working when your stay ends, and every new guest's card carries a higher number, so the door rejects any older card even if a previous guest still has theirs in a pocket.


## 🤔 Why it matters
Some work must be done by exactly one node at a time: a scheduler leader, a shard owner, a
single writer to a file. Getting mutual exclusion right across machines with pauses,
partitions, and clock skew is subtle.

## Coordination services
**ZooKeeper, etcd, Consul, Chubby** — small, strongly consistent (consensus-backed) stores with:
- Linearizable writes, compare-and-set.
- **Ephemeral nodes / leases** tied to client sessions (deleted when the session expires).
- **Watches** to get notified of changes.
- **Sequential nodes** (ZooKeeper) for fair queues/locks.
Use them for metadata, membership, config, leader election, locks — not bulk data.

## Leader election recipes
- **etcd**: create a key with a lease (TTL) using a transaction `if key doesn't exist → put(key, me, lease)`; keep the lease alive; others watch the key.
- **ZooKeeper**: each candidate creates an ephemeral sequential node under `/election`; lowest sequence number is leader; each watches its predecessor (avoids herd effect).
- **Kubernetes**: Lease objects in the API server (client-go leaderelection).
- **Database**: row with `leader_id, lease_expires_at`, acquired via conditional update — fine for low-frequency needs.

## Leases
A lock with a time limit. The holder must renew before expiry; if it dies, the lease expires and someone else can take over — no permanent deadlock.
Problem: the holder may **think** it still holds the lease when it doesn't:
```
Client 1 acquires lease (10 s) → GC pause 15 s → lease expired, Client 2 acquires
Client 1 wakes up, still believes it holds the lease → writes → corruption
```

## Fencing tokens

<p align="center"><img src="../assets/fencing-token.svg" alt="Animated: a paused client with token 33 is rejected after a newer client wrote with token 34" width="100%"/></p>

<p align="center"><sub>🎬 a paused client with token 33 is rejected after a newer client wrote with token 34</sub></p>

The lock service returns a **monotonically increasing token** with every grant. The protected resource (storage) rejects any write with a token lower than the highest it has seen.
```
Client 1: lock → token 33 ... (pause) ...
Client 2: lock → token 34 → write(token=34) ✔ storage records 34
Client 1: write(token=33) ✘ rejected (33 < 34)
```
- ZooKeeper: use `zxid` or node version; etcd: revision numbers.
- Requires the resource to participate in checking tokens.

## Redis-based locks (Redlock) controversy
- Single Redis: `SET lock:x <random> NX PX 30000`; release with a Lua script that deletes only if value matches. Good for efficiency locks (avoid duplicate work) — not safe for correctness if Redis fails over (async replication can lose the lock).
- **Redlock** (acquire on majority of N independent Redis masters) — criticized by Martin Kleppmann ("How to do distributed locking", 2016): depends on timing assumptions and provides no fencing. Antirez responded; consensus: for **correctness**, use a consensus system + fencing tokens.

**Efficiency vs correctness locks**
| Type | Consequence of failure | Suitable tool |
|------|------------------------|---------------|
| Efficiency (avoid duplicate cron runs) | Some wasted work | Redis lock, DB advisory lock |
| Correctness (prevent data corruption) | Data corruption | ZooKeeper/etcd + fencing tokens, or DB transactions/constraints |

Often the best "lock" is the database itself: unique constraints, conditional writes, `SELECT ... FOR UPDATE`, or Postgres advisory locks.

## Membership & failure detection
- Heartbeats with timeouts; **phi accrual detector**; **SWIM** protocol (scalable gossip-based membership with indirect probing — used by Consul/Serf, Hashicorp memberlist).
- Failure detectors are inherently unreliable: a slow node looks dead. Design for false positives (fencing!).

## Distributed barriers, queues, and counters
ZooKeeper recipes: barriers, double barriers, group membership, two-phase commit coordination, distributed queues (generally not recommended for high throughput).

## Shard ownership / work assignment
- Lease-based assignment of shards to workers via a coordinator (e.g., Uber Ringpop, Facebook Shard Manager, Google Slicer, Apache Helix).
- Consistent hashing + membership for leaderless assignment.

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. Why are fencing tokens needed even with leases?</b></summary>

A lease only says "you own this until time T", but the holder can't reliably know what time it is *from the rest of the world's point of view*: a GC pause, VM freeze or network delay can carry it past T without it noticing. Fencing tokens move the check to the resource: storage rejects any write carrying an older token, regardless of what the client believes.

</details>

<details>
<summary><b>2. When is a Redis lock acceptable?</b></summary>

For **efficiency** locks, where a rare double acquisition just wastes work (two workers generating the same report or cache entry), a single Redis `SET NX PX` lock is fine. Don't use it for **correctness**, where two holders would corrupt data; there, use consensus-backed locks plus fencing, or database constraints.

</details>

<details>
<summary><b>3. How does ZooKeeper's sequential-ephemeral recipe avoid the herd effect?</b></summary>

Each contender creates an ephemeral *sequential* node (`lock-0000000042`). The lowest number holds the lock. Everyone else watches only the node **immediately before** theirs, not the lock itself. When the holder leaves, exactly one process (the next in line) is notified, instead of all of them waking at once to compete.

</details>

---

[⬅️ Probabilistic Data Structures](10-probabilistic-data-structures.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Performance Engineering & Queueing Theory ➡️](12-performance-queueing-theory.md)

<!-- enriched:v1 -->
