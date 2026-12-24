# 06 — Advanced Caching

> **⚡ In one sentence:** Caching at scale means choosing a write pattern, an eviction policy and an invalidation strategy, and defending against stampedes, penetration and avalanches that can flatten your database.
>
> **🧩 Think of it like…** A coffee shop pre-brews the popular drinks. Brew too little and a rush overwhelms the barista (stampede). Get endless orders for drinks that don't exist and the barista keeps checking the menu (penetration). Throw everything out at closing and the morning rush is brutal (avalanche).


## Caching patterns
| Pattern | Read path | Write path | Pros | Cons |
|---------|-----------|------------|------|------|
| **Cache-aside (lazy)** | App reads cache; on miss reads DB, fills cache | App writes DB, invalidates cache | Only caches what's needed; cache failure non-fatal | Miss penalty (3 trips); stale window |
| **Read-through** | Cache itself loads from DB on miss | — | Simpler app code | Cache library/provider must support it |
| **Write-through** | — | Write to cache, cache synchronously writes DB | Cache always fresh | Write latency; caches data never read |
| **Write-behind (write-back)** | — | Write to cache; async flush to DB in batches | Very fast writes, batching | Data loss risk if cache dies; complexity |
| **Write-around** | — | Write directly to DB, skip cache | Avoids polluting cache with write-once data | Next read is a miss |
| **Refresh-ahead** | Proactively refresh hot keys before TTL expiry | — | Lower latency for hot keys | Wasted refreshes if mispredicted |

## Eviction policies

<p align="center"><img src="../assets/lru-cache.svg" alt="Animated: LRU cache moving hits to the front and evicting the least recently used item" width="100%"/></p>

<p align="center"><sub>🎬 LRU cache moving hits to the front and evicting the least recently used item</sub></p>

| Policy | Evicts | Notes |
|--------|--------|-------|
| **LRU** | Least recently used | Default choice; O(1) via hashmap + linked list |
| **LFU** | Least frequently used | Better for stable popularity; needs aging |
| **FIFO** | Oldest inserted | Simple |
| **Random** | Random | Surprisingly decent, cheap |
| **TTL-based** | Expired | Combined with others |
| **W-TinyLFU** | Admission filter + LRU segments | Caffeine; near-optimal hit rates |
| **ARC / 2Q / SLRU** | Balance recency & frequency | Scan-resistant |
Redis: `maxmemory-policy` = `allkeys-lru`, `allkeys-lfu`, `volatile-lru`, `volatile-ttl`, `noeviction`...

## Cache invalidation strategies
1. **TTL** — simplest; bounded staleness.
2. **Explicit invalidation on write** — delete key after DB commit.
3. **Versioned keys** — `product:42:v17`; bump version on change; old keys age out.
4. **Event-driven / CDC** — consume DB change stream (Debezium) → invalidate/update cache. Reliable and decoupled.
5. **Lease-based** (Facebook memcache) — on miss, client gets a lease token; only the token holder may set; prevents stale sets & herds.

### The race in cache-aside
```
T1: read miss → read DB (old value)
T2: update DB → delete cache
T1: set cache (old value)  ← stale forever (until TTL)
```
Mitigations: short TTLs, leases, **delayed double delete** (delete, then delete again after a few hundred ms), version checks, CDC-driven invalidation.

## Cache stampede / thundering herd / dog-piling

<p align="center"><img src="../assets/cache-stampede.svg" alt="Animated: an expired hot key causes six DB queries without protection, one with single-flight" width="100%"/></p>

<p align="center"><sub>🎬 an expired hot key causes six DB queries without protection, one with single-flight</sub></p>

A hot key expires → thousands of requests miss simultaneously → DB overload.
- **Request coalescing / single-flight**: only one request recomputes; others wait for it.
- **Locking**: `SET lock:key NX PX 5000` before recomputing.
- **Probabilistic early expiration (XFetch)**: each request recomputes early with probability rising as expiry nears.
- **Stale-while-revalidate**: serve stale, refresh in background.
- **Jittered TTLs**: avoid many keys expiring together (`ttl = base + rand(0, 10%)`).
- **Never-expire + background refresh** for the hottest keys.

## Hot keys
- Local in-process L1 cache with short TTL in front of Redis (L2).
- Replicate the key across N cache nodes (`key#1..key#N`, pick random on read).
- Read replicas for the cache cluster.

## Cache penetration & avalanche
- **Penetration**: requests for keys that don't exist bypass cache and hit DB every time (often attacks). Fix: cache negative results (`NULL` with short TTL), **Bloom filter** of valid keys.
- **Avalanche**: many keys expire at once or the cache cluster dies → DB flooded. Fix: jittered TTLs, HA cache cluster, circuit breakers, rate limiting DB access, warm-up.

## Multi-level caching
```
Request → L1 (in-process, µs, small) → L2 (Redis, ~0.5 ms, large) → DB
```
Invalidate L1 across instances via pub/sub messages or keep L1 TTL very short.

## Distributed cache architecture
- **Redis Cluster**: 16,384 hash slots across masters, each with replicas; client-side routing (`MOVED`/`ASK` redirects).
- **Memcached**: client-side consistent hashing; no replication (Facebook added mcrouter for replication/pools).
- **Sizing**: working set size × overhead (~1.5–2×); monitor hit ratio, evictions, memory fragmentation, latency.

## Facebook's memcache lessons ("Scaling Memcache at Facebook", NSDI 2013)
- Leases for stale sets and thundering herds.
- Regional pools, "gutter" pool to absorb failed server load.
- Invalidation via MySQL commit log (mcsqueal) broadcast across regions.
- Remote markers to handle replication lag for read-your-writes across regions.

## 🎤 Interview tips & pitfalls
- State the consistency expectations of cached data.
- Mention stampede protection for any very hot key.
- Pitfall: write-behind for financial data (risk of loss).

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. Describe the cache-aside race condition and a fix.</b></summary>

Reader T1 misses and reads the old value from the DB. Writer T2 updates the DB and deletes the cache key. Then T1 writes the *old* value into the cache, where it stays stale until the TTL expires. Fixes: short TTLs, a delayed second delete, lease tokens (only the holder of a fresh lease may set), version-checked sets, or CDC-driven invalidation.

</details>

<details>
<summary><b>2. What's the difference between penetration, stampede, and avalanche?</b></summary>

**Penetration:** requests for keys that don't exist always miss and hit the DB (fix: cache negative results, Bloom filter). **Stampede:** one hot key expires and thousands rebuild it at once (fix: single-flight or locks, early refresh). **Avalanche:** many keys expire together or the cache cluster dies, flooding the DB (fix: jittered TTLs, high-availability cache, rate limiting).

</details>

<details>
<summary><b>3. When is write-through better than cache-aside?</b></summary>

When reads must always see fresh data right after writes, and almost everything written is read soon (user sessions, shopping carts, config). Write-through keeps the cache in sync on every write, so there's no miss penalty after updates and no stale window.

</details>

---

[⬅️ Message Queues, Pub/Sub & Event Streaming](05-message-queues-streaming.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Rate Limiting ➡️](07-rate-limiting.md)

<!-- enriched:v1 -->
