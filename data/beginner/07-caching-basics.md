# 07 — Caching Basics

> **⚡ In one sentence:** A cache keeps copies of frequently used data in fast memory, so you skip slow work like database queries. It's the cheapest big performance win in system design. The hard part is keeping it fresh.
>
> **🧩 Think of it like…** Keeping the milk in the fridge door instead of walking to the shop every time you want coffee. You only go to the shop (the database) when the fridge (the cache) is empty or the milk has expired (TTL).

<p align="center"><img src="../assets/cache-hit-miss.svg" alt="Animated: first request misses the cache and reads the DB; second request hits the cache" width="100%"/></p>

<p align="center"><sub>🎬 first request misses the cache and reads the DB; second request hits the cache</sub></p>


## 🤔 Why it matters
Reading from memory is ~100–1000× faster than reading from disk or over a network to a
database. A cache stores the results of expensive operations so repeated requests are cheap.
Caching is the single most effective performance tool in system design.

## Where caches live
```
Browser cache → CDN → Load balancer / reverse proxy cache → App in-process cache
    → Distributed cache (Redis/Memcached) → DB buffer pool → OS page cache → Disk cache
```
| Layer | Example | Notes |
|-------|---------|-------|
| Client | Browser HTTP cache, mobile local storage | Controlled with `Cache-Control`, `ETag` |
| CDN | CloudFront, Cloudflare, Akamai | Static assets, sometimes API responses |
| Reverse proxy | Varnish, Nginx | Full page cache |
| Application (local) | In-memory LRU (Caffeine, Guava) | Fastest, but per-instance, inconsistent across servers |
| Distributed | Redis, Memcached | Shared across instances |
| Database | Query cache, buffer pool | Built-in |

## Key terms
- **Cache hit**: data found in cache. **Cache miss**: must go to source.
- **Hit ratio** = hits / (hits + misses). Aim for > 80–90% on hot paths.
- **TTL (time-to-live)**: how long an entry is valid.
- **Eviction**: removing entries when full (LRU, LFU, FIFO...).
- **Stale data**: cached data that no longer matches the source.
- **Cold cache / warm-up**: empty cache after restart → load spike on DB.

## The most common pattern: cache-aside (lazy loading)
```
read(key):
    value = cache.get(key)
    if value is None:                 # miss
        value = db.query(key)
        cache.set(key, value, ttl=300)
    return value

write(key, value):
    db.update(key, value)
    cache.delete(key)                 # invalidate, next read repopulates
```
More patterns (write-through, write-behind, read-through, refresh-ahead) are covered in intermediate/06.

## What to cache
- Results of expensive DB queries
- Rendered pages / fragments
- Session data
- User profiles, product catalogs, config
- Computed values (counts, recommendations)
- API responses from third parties

## What not to cache (or be careful)
- Rapidly changing data where staleness is unacceptable (bank balance shown during transfer)
- Highly personalized data with low reuse (low hit rate wastes memory)
- Sensitive data without encryption/isolation

## Redis vs Memcached
| | Redis | Memcached |
|---|-------|-----------|
| Data types | Strings, hashes, lists, sets, sorted sets, streams, bitmaps, HyperLogLog, geo | Strings only |
| Persistence | RDB snapshots, AOF | None |
| Replication / clustering | Yes (Sentinel, Cluster) | Client-side sharding |
| Threading | Mostly single-threaded command execution (I/O threads in 6+) | Multi-threaded |
| Extras | Pub/sub, Lua scripts, transactions | – |

## HTTP caching headers
- `Cache-Control: public, max-age=3600` — cache for 1 hour anywhere.
- `Cache-Control: private, no-store` — don't cache (sensitive).
- `ETag: "abc123"` + `If-None-Match` → `304 Not Modified` (saves bandwidth).
- `Last-Modified` + `If-Modified-Since`.
- `stale-while-revalidate` — serve stale while fetching fresh in background.

## "There are only two hard things in Computer Science: cache invalidation and naming things." — Phil Karlton
Invalidation strategies: TTL expiry, explicit delete on write, versioned keys (`user:42:v7`), event-driven invalidation (CDC).

## 🎤 Interview tips & pitfalls
- Always say *what* you're caching, *where*, the *TTL*, and *how it's invalidated*.
- Pitfall: caching without considering consistency on writes.
- Pitfall: forgetting cold start — a cache restart can overload the DB.

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. Why delete the cache key on write instead of updating it?</b></summary>

Deleting is idempotent and avoids races. If two writers update the cache concurrently, the older value can land last and stay stale. After a delete, the next reader simply reloads the current value from the database. It also avoids wasting effort caching values nobody reads.

</details>

<details>
<summary><b>2. What hit ratio would make a cache worthwhile?</b></summary>

It depends on the cost gap, but on hot paths aim for **80%+**. Even 50% halves database load. A cache with a 10% hit ratio mostly adds latency and complexity, which usually means the data isn't reused enough or the keys are too specific.

</details>

<details>
<summary><b>3. Name two downsides of a per-instance in-memory cache.</b></summary>

1) Each instance has its own copy, so after an update different servers serve different values (inconsistency). 2) Memory is duplicated across N servers, and every new or restarted instance starts cold. Invalidation also needs broadcasting to every instance.

</details>

---

[⬅️ Load Balancing](06-load-balancing.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Content Delivery Networks (CDN) ➡️](08-cdn.md)

<!-- enriched:v1 -->
