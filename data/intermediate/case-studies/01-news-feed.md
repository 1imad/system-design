# Case Study — News Feed (Twitter / Facebook / Instagram timeline)

> **🎯 The challenge in one line:** Show each user the latest posts from everyone they follow, in under 200 ms. The key decision is when to do the work: at post time (push) or at read time (pull). The answer is a hybrid.

## 🗺️ Architecture at a glance

```mermaid
flowchart LR
  W["✍️ Post"] --> PS["Post service"] --> PDB[("Posts DB")]
  PS --> K["Kafka: post_created"] --> FO["Fan-out workers"]
  FO --> SG["Social graph svc"]
  FO --> FC[("⚡ Feed cache<br/>user → post IDs")]
  R["👀 Read feed"] --> FS["Feed service"] --> FC
  FS --> CEL[("⭐ Celebrity posts cache")]
  FS --> RK["Ranking model"]
  FS --> HY["Hydrate posts + users"]
```

<p align="center"><img src="../../assets/feed-fanout.svg" alt="Animated: fan-out on write to followers&#x27; feeds, then pull-and-merge for a celebrity" width="100%"/></p>

<p align="center"><sub>🎬 fan-out on write to followers&#x27; feeds, then pull-and-merge for a celebrity</sub></p>


## 1. Requirements
**Functional**: post (text/media), follow users, view a home timeline of followed users' posts (reverse-chronological or ranked), like/comment.
**Non-functional**: feed load < 200 ms p99; high availability; eventual consistency OK (a few seconds delay); read-heavy.

## 2. Estimation
- 300M DAU, 2 posts/day/user → 600M posts/day ≈ 7k writes/s (peak 20k).
- 10 feed refreshes/day → 3B feed reads/day ≈ 35k reads/s (peak 100k).
- Avg 200 followers; some accounts have 100M+.

## 3. API
```
POST /v1/posts {text, media_ids[]}
GET  /v1/feed?cursor=...&limit=20
POST /v1/users/{id}/follow
```

## 4. Data model
- `users(id, ...)`, `posts(id snowflake, author_id, text, media, created_at)` — sharded by `post_id` or `author_id`.
- `follows(follower_id, followee_id, created_at)` — stored twice: by follower and by followee.
- `feed cache: user_id → [post_ids]` (Redis list / sorted set, ~800 recent IDs).

## 5. The core decision: fan-out on write vs read
| | Fan-out on write (push) | Fan-out on read (pull) |
|---|------------------------|------------------------|
| How | On post, insert post_id into every follower's feed cache | On feed load, fetch recent posts of all followees and merge |
| Read latency | Very fast (precomputed) | Slow (N queries + merge) |
| Write cost | O(followers) per post — huge for celebrities | O(1) |
| Wasted work | Inactive users' feeds still updated | None |

**Hybrid (used by Twitter)**: push for normal users; **pull for celebrities** (>~10k–100k followers). At read time, merge precomputed feed + recent posts of followed celebrities.

## 6. High-level design
```
Post write:
Client → LB → Post service → Posts DB (sharded) + object storage for media
                         → Kafka "post_created"
                                → Fan-out workers → social graph svc (followers list)
                                                  → Redis feed caches (ZADD feed:{uid} ts post_id; trim to 800)
                                → Search indexer, notification service

Feed read:
Client → LB → Feed service → Redis feed:{uid} (post IDs)
                           + pull celebrity posts (cached per celebrity)
                           → merge + rank → hydrate posts (post cache / multi-get) + users (user cache)
                           → response with cursor
```

## 7. Deep dives
- **Ranking**: candidate generation (followed + recommended posts) → feature extraction → ML scoring (engagement probability) → diversity/business rules. Precompute features; tight latency budget.
- **Hydration**: batch multi-get post objects and author profiles from cache; counts (likes) from a separate counter service.
- **Counters**: like counts with sharded counters / Redis INCR + periodic flush; approximate is fine.
- **Inactive users**: skip fan-out for users not active in 30 days; build feed on demand when they return.
- **Pagination**: cursor = last seen (score, post_id).
- **Media**: CDN; resized variants.
- **Deleting posts**: tombstone + filter at read time; async cleanup from feeds.
- **Consistency**: user should see their own post immediately → insert into own feed synchronously / client-side optimistic insert.

## 8. Failure & scale considerations
- Kafka buffers fan-out spikes (a celebrity post); workers autoscale on lag.
- Feed cache loss → rebuild from posts DB by pull (degraded latency).
- Hot posts → replicate in cache, local caches.

## 9. Trade-offs to articulate
Push vs pull vs hybrid threshold; chronological vs ranked; memory cost of feed caches (300M × 800 × 8 B ≈ 2 TB of IDs — fine in a Redis cluster).

---

[⬅️ All case studies](README.md) &nbsp;·&nbsp; [🏠 Index](../../README.md)

<!-- enriched:v1 -->
