# Case Study — Pastebin

> **🎯 The challenge in one line:** Store text snippets and give each one a URL. Keep the small metadata in a database, the actual text in object storage, and cache popular pastes.

## 🗺️ Architecture at a glance

```mermaid
flowchart LR
  U["👤 User"] --> LB["⚖️ LB"] --> API["Paste API"]
  API --> META[("🗄️ Metadata DB<br/>id · owner · expiry")]
  API --> S3[("🪣 Object storage<br/>paste text (gzip)")]
  API --> C[("⚡ Cache<br/>hot pastes")]
  CDN["🌍 CDN"] --> S3
  CRON["⏰ Expiry job"] -. "delete expired" .-> S3 & META
```


## 1. Requirements
**Functional**: create a text paste and get a unique URL; view paste; optional expiry, visibility (public/unlisted/private), syntax highlighting.
**Non-functional**: highly available reads, durable storage, low latency, read-heavy (~5:1–10:1).

## 2. Estimation
- 1M new pastes/day ≈ 12 writes/s; 10M reads/day ≈ 120 reads/s.
- Average paste 10 KB → 10 GB/day → ~3.6 TB/year.
- Max paste size: 10 MB.

## 3. API
```
POST /api/pastes {content, expires_in?, visibility?, language?} → {id, url}
GET  /api/pastes/{id}  → {content, metadata}
DELETE /api/pastes/{id}
```

## 4. Key design choice: separate metadata from content
- **Metadata** (id, user, created_at, expires_at, size, s3_key) → SQL/KV DB.
- **Content** (up to 10 MB) → **object storage** (S3). Keeps DB small and fast.

```
Client → LB → API servers ─┬─► Metadata DB (+ replicas)
                           ├─► Object store (paste content)
                           └─► Cache (hot pastes)
Reads of public pastes → CDN → object store
```

## 5. ID generation
Same options as URL shortener: KGS or counter+base62; use 8 random-looking chars so pastes aren't enumerable.

## 6. Deep dives
- **Expiry**: store `expires_at`; reads check it; nightly job deletes expired objects (or S3 lifecycle rules).
- **Caching**: popular pastes in Redis/CDN; paste content is immutable → easy to cache.
- **Compression**: gzip text before storing — text compresses ~5–10×.
- **Analytics**: async view counting via queue.
- **Abuse**: rate limits, content scanning for secrets/malware.

## 7. ⚖️ Trade-offs
- Storing content directly in DB is simpler for small pastes; object storage is better as volume grows.
- Unlisted ≠ private: unlisted relies on unguessable IDs; private requires auth.

---

[⬅️ All case studies](README.md) &nbsp;·&nbsp; [🏠 Index](../../README.md)

<!-- enriched:v1 -->
