# Case Study — URL Shortener (TinyURL / bit.ly)

> **🎯 The challenge in one line:** Turn long links into short codes and redirect fast. The two hard parts are generating unique short codes and serving billions of redirects from a cache.

## 🗺️ Architecture at a glance

```mermaid
flowchart LR
  B["🌐 Browser"] --> LB["⚖️ Load balancer"] --> API["Shortener API<br/>(stateless)"]
  API -- "1. lookup code" --> R[("⚡ Redis<br/>code → URL")]
  API -- "2. on miss" --> DB[("🗄️ URL store<br/>sharded KV")]
  API -- "new IDs" --> IDS["🔢 ID range allocator"]
  API -. "click event" .-> K["Kafka"] -.-> AN[("📊 Analytics")]
```

<p align="center"><img src="../../assets/url-shortener-flow.svg" alt="Animated: creating a short link, then following it with a cached 302 redirect" width="100%"/></p>

<p align="center"><sub>🎬 creating a short link, then following it with a cached 302 redirect</sub></p>


## 1. Requirements
**Functional**
- Given a long URL, return a short URL (`https://sho.rt/aZ3k9Qx`).
- Visiting the short URL redirects to the long URL.
- Optional: custom aliases, expiration, click analytics.

**Non-functional**
- Very high availability (broken links are bad).
- Low redirect latency (< 50 ms server time).
- Short codes not guessable in sequence (optional).
- Read-heavy (~10:1 or 100:1).

## 2. Estimation
- 100M new URLs/month ≈ 40 writes/s; reads 10× → 400/s, peak ~2k/s.
- 5 years: 6B URLs × 500 B ≈ 3 TB.
- Base62 code of 7 chars: 62^7 ≈ 3.5T combinations — sufficient.

## 3. API
```
POST /api/v1/urls        {long_url, custom_alias?, expires_at?} → 201 {short_url}
GET  /{code}             → 301/302 Location: long_url
GET  /api/v1/urls/{code}/stats
DELETE /api/v1/urls/{code}
```
**301 vs 302**: 301 (permanent) is cached by browsers → less load but you lose analytics. 302 (temporary) hits your server every time → accurate analytics.

## 4. Data model
```
urls(code PK VARCHAR(10), long_url TEXT, user_id, created_at, expires_at)
```
Simple key lookups → a key-value store (DynamoDB, Cassandra) or PostgreSQL both work.

## 5. Generating the short code
| Approach | How | Pros | Cons |
|----------|-----|------|------|
| **Hash + truncate** | MD5/SHA256(long_url) → first 7 base62 chars | Same URL → same code | Collisions: must check & retry with salt |
| **Counter + base62** | Global unique ID → base62 encode | No collisions, short | Predictable sequence; need a distributed counter |
| **Pre-generated key service (KGS)** | Offline generate random unique keys, store in DB; servers grab batches | Fast, no collisions at runtime | Extra service; must handle lost keys from crashed servers (acceptable) |
| **Snowflake-style ID** | Timestamp + machine + sequence → base62 | Decentralized | ~11 chars long |

**Distributed counter options**: ranges allocated from ZooKeeper/etcd/DB (`each server takes 1M IDs at a time`), Redis `INCR`, or DB ticket server (Flickr approach).

Base62 encode:
```python
ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"
def encode(n):
    s = []
    while n:
        n, r = divmod(n, 62)
        s.append(ALPHABET[r])
    return "".join(reversed(s)) or "0"
```

## 6. High-level design
```
Client ──► CDN/edge (optional cache of redirects)
       ──► Load Balancer ──► Stateless API servers ──► Redis cache (code → long_url)
                                     │                     │ miss
                                     │                     ▼
                                     ├──────────────► URL DB (KV store, replicated)
                                     ├──► ID range allocator (ZooKeeper/DB)
                                     └──► Click events → Kafka → analytics workers → OLAP
```

## 7. Deep dives
- **Caching**: redirect lookups are extremely cacheable; LRU in Redis, hit ratio > 90%.
- **Scaling the DB**: shard by `code` hash; replicas per shard.
- **Expiration**: lazy check on read + periodic cleanup job.
- **Analytics**: never block the redirect on writing analytics — fire an async event.
- **Abuse**: rate-limit creation per user/IP; scan long URLs against malware lists.
- **Custom aliases**: check uniqueness with a conditional insert (`INSERT ... IF NOT EXISTS`).

## 8. Trade-offs to discuss
- Same long URL → same short code? (Dedup saves space but leaks across users; usually generate a new code.)
- Predictable codes vs random (privacy).
- 301 vs 302.

---

[⬅️ All case studies](README.md) &nbsp;·&nbsp; [🏠 Index](../../README.md)

<!-- enriched:v1 -->
