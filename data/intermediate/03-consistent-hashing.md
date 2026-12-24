# 03 — Consistent Hashing

> **⚡ In one sentence:** Place servers and keys on a circle; each key belongs to the next server clockwise. When a server joins or leaves, only the keys next to it move, instead of almost all of them.
>
> **🧩 Think of it like…** Houses (keys) around a circular lake each use the next fire station clockwise. Build a new fire station and only the houses just before it switch; everyone else keeps their station.

<p align="center"><img src="../assets/consistent-hashing.svg" alt="Animated: keys walk clockwise to their server; adding server D moves only 2 of 10 keys" width="100%"/></p>

<p align="center"><sub>🎬 keys walk clockwise to their server; adding server D moves only 2 of 10 keys</sub></p>


## 🤔 Why it matters
With `hash(key) % N`, adding one server remaps ~all keys — catastrophic for caches (mass misses)
and databases (mass data movement). Consistent hashing remaps only ~K/N keys.

## The hash ring
1. Map the hash output space (e.g., 0 … 2^32−1) onto a circle.
2. Hash each **server** to a point on the ring.
3. Hash each **key** to a point; walk clockwise to the first server → that server owns the key.

```
            0
        ┌───●───┐ S1
     S4 ●       │
        │  ring │
        │       ● S2
        └───●───┘
            S3
key k → hash(k) → walk clockwise → next server
```
- **Add a server**: it takes over keys between its predecessor and itself only.
- **Remove a server**: its keys move to its successor only.

## Virtual nodes (vnodes)
Problem: with few servers, ring segments are uneven → uneven load; and when a server leaves, one neighbor absorbs all its load.
Solution: hash each physical server to **many points** (e.g., 100–256 vnodes).
- Smooths distribution (standard deviation drops as vnodes increase).
- On removal, load spreads across many servers.
- Heterogeneous hardware: give bigger servers more vnodes.

## Replication on the ring
Store a key on the first N distinct physical servers clockwise (its **preference list**) — used by Dynamo, Cassandra, Riak.

## Implementation sketch
```python
import bisect, hashlib

class ConsistentHash:
    def __init__(self, nodes=(), vnodes=150):
        self.vnodes, self.ring, self.keys = vnodes, {}, []
        for n in nodes: self.add(n)

    def _h(self, s): return int(hashlib.md5(s.encode()).hexdigest(), 16)

    def add(self, node):
        for i in range(self.vnodes):
            h = self._h(f"{node}#{i}")
            self.ring[h] = node
            bisect.insort(self.keys, h)

    def remove(self, node):
        for i in range(self.vnodes):
            h = self._h(f"{node}#{i}")
            del self.ring[h]; self.keys.remove(h)

    def get(self, key):
        h = self._h(key)
        i = bisect.bisect(self.keys, h) % len(self.keys)
        return self.ring[self.keys[i]]
```
Lookup is O(log V) with binary search over V virtual points.

## Alternatives
| Algorithm | Idea | Pros | Cons |
|-----------|------|------|------|
| **Rendezvous (HRW) hashing** | For each key, compute score(key, server) for all servers; pick max | Simple, perfectly even, minimal movement | O(N) per lookup |
| **Jump consistent hash** (Google) | Tiny algorithm mapping key → bucket 0..N−1 | No memory, very even, fast | Buckets must be numbered; can only add/remove at the end |
| **Maglev hashing** (Google LB) | Lookup table permutation | O(1) lookup, even, minimal disruption | Table rebuild cost |
| **Bounded-load consistent hashing** | Cap each server at (1+ε)×avg load; overflow to next | Prevents hot servers | Slightly more movement (used by Vimeo, HAProxy) |
| **Hash slots** (Redis Cluster) | 16,384 fixed slots assigned to nodes | Explicit, easy to move slots | Manual/managed assignment |

## Where it's used
Amazon Dynamo, Cassandra, Riak, Memcached clients (ketama), Akamai CDN, Discord, Envoy/Nginx (`hash ... consistent`), load balancer affinity, sharded caches.

## 🎤 Interview tips & pitfalls
- Mention vnodes every time you mention consistent hashing.
- Pitfall: thinking consistent hashing fixes hot keys — it doesn't; one hot key still lands on one server.

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. When a node is added to a ring of N nodes, what fraction of keys move?</b></summary>

About **1/(N+1)** of the keys: only those in the arc the new node takes over from its successor. With virtual nodes, that 1/N is spread evenly across all existing nodes.

</details>

<details>
<summary><b>2. Why do virtual nodes improve balance?</b></summary>

With a few random points, some servers own huge arcs and others tiny ones. Hashing each server to 100–200 points averages out the arc sizes (the law of large numbers). When a server leaves, its many small arcs are spread across many servers instead of dumping everything on one neighbour.

</details>

<details>
<summary><b>3. When would you choose rendezvous hashing instead?</b></summary>

When the server count is modest (tens to hundreds) and you want perfectly even distribution and minimal movement with very simple code. Rendezvous hashing has no ring structure to maintain. It also makes "top-k servers for replication" trivial (pick the k highest scores). The cost is O(N) work per lookup.

</details>

---

[⬅️ Sharding & Partitioning](02-sharding-partitioning.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [CAP, PACELC & Consistency Models ➡️](04-cap-pacelc-consistency.md)

<!-- enriched:v1 -->
