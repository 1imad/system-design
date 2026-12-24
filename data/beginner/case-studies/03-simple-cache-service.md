# Case Study — A Simple In-Memory Key-Value Cache

> **🎯 The challenge in one line:** Build a mini-Memcached: an O(1) LRU cache (hash map + doubly linked list) with TTLs, then spread it across nodes with consistent hashing.

## 🗺️ Architecture at a glance

```mermaid
flowchart LR
  APP["App server"] --> CL["Client library<br/>consistent-hash ring"]
  CL --> N1[("Cache node A<br/>LRU + TTL")]
  CL --> N2[("Cache node B")]
  CL --> N3[("Cache node C")]
  CL -. "miss" .-> DB[("🗄️ Database")]
```

<p align="center"><img src="../../assets/lru-cache.svg" alt="Animated: LRU cache moving hits to the front and evicting the least recently used item" width="100%"/></p>

<p align="center"><sub>🎬 LRU cache moving hits to the front and evicting the least recently used item</sub></p>


Build a (single-node, then distributed) cache like a mini-Memcached.

## 1. Requirements
- `get(key)`, `set(key, value, ttl)`, `delete(key)`.
- O(1) operations, bounded memory with LRU eviction, TTL expiry.
- Later: scale to many nodes.

## 2. Single-node design: LRU = hash map + doubly linked list
```
HashMap: key → node
Doubly linked list: most recent ⇄ ... ⇄ least recent
get: lookup in map, move node to head          O(1)
set: insert at head; if over capacity, evict tail   O(1)
```
```python
class Node:
    def __init__(self, k, v, exp): self.k, self.v, self.exp = k, v, exp; self.prev = self.next = None

class LRUCache:
    def __init__(self, cap):
        self.cap, self.map = cap, {}
        self.head, self.tail = Node(None, None, 0), Node(None, None, 0)
        self.head.next, self.tail.prev = self.tail, self.head

    def _remove(self, n): n.prev.next, n.next.prev = n.next, n.prev
    def _add_front(self, n):
        n.next, n.prev = self.head.next, self.head
        self.head.next.prev = n; self.head.next = n

    def get(self, k, now):
        n = self.map.get(k)
        if not n: return None
        if n.exp and n.exp < now:            # lazy TTL expiry
            self._remove(n); del self.map[k]; return None
        self._remove(n); self._add_front(n); return n.v

    def set(self, k, v, ttl, now):
        if k in self.map: self._remove(self.map[k])
        n = Node(k, v, now + ttl if ttl else 0)
        self.map[k] = n; self._add_front(n)
        if len(self.map) > self.cap:
            lru = self.tail.prev; self._remove(lru); del self.map[lru.k]
```
- **TTL expiry**: lazy on read + periodic sampling sweep (Redis samples 20 keys with TTLs, repeats if >25% expired).
- **Concurrency**: global lock (simple), lock striping / sharded maps (better), or single-threaded event loop (Redis).

## 3. Distributing it

<p align="center"><img src="../../assets/consistent-hashing.svg" alt="Animated: consistent hashing ring where adding a node moves few keys" width="100%"/></p>

<p align="center"><sub>🎬 consistent hashing ring where adding a node moves few keys</sub></p>

- **Partitioning**: client hashes key → node using **consistent hashing** (intermediate/03) so adding a node moves ~1/N of keys.
- **Replication** (optional): primary + replica per shard for availability.
- **Client library** or **proxy** (twemproxy, mcrouter) does routing.

```
App → client lib (consistent hash ring) → cache node A | B | C
```

## 4. Concerns
- **Hot keys**: replicate hot keys to multiple nodes or use a local L1 cache.
- **Memory fragmentation**: slab allocator (Memcached).
- **Network protocol**: simple text/binary over TCP; pipelining.
- **Persistence**: none (pure cache) or snapshots (Redis RDB).
- **Failure**: losing a node = cache misses, not data loss → DB must tolerate the extra load.

---

[⬅️ All case studies](README.md) &nbsp;·&nbsp; [🏠 Index](../../README.md)

<!-- enriched:v1 -->
