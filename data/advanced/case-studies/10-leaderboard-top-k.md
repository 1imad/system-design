# Case Study — Real-time Leaderboard & Top-K (Heavy Hitters)

> **🎯 The challenge in one line:** A game leaderboard is a Redis sorted set: O(log N) score updates and rank lookups. Internet-scale "top trending" lists use streaming counts or mergeable sketches (Count-Min + heap) per time window.

## 🗺️ Architecture at a glance

```mermaid
flowchart LR
  G["🎮 Game servers"] -- "ZINCRBY" --> Z[("⚡ Redis sorted set<br/>lb:weekly")]
  G -. "score events" .-> DB[("🗄️ Scores DB (truth)")]
  APP["App"] -- "ZREVRANGE / ZREVRANK" --> Z
  EV["Events (hashtags, songs)"] --> K["Kafka"] --> AGG["Aggregators<br/>Count-Min + heap per minute"]
  AGG --> MRG["Merger: global top-K"] --> TOP[("Top-K per window")]
  K --> S3[("Raw events")] --> SP["Spark exact counts"] -. "correct hourly/daily" .-> TOP
```


## Part A — Game leaderboard
### Requirements
Update scores in realtime; show global top 100; show a user's rank and neighbors (±5); daily/weekly/all-time boards; 50M players; 100k score updates/s at peak.

### Design: Redis sorted sets
```
ZINCRBY lb:weekly:2026-W52 <points> user:42        O(log N)
ZREVRANGE lb:weekly:2026-W52 0 99 WITHSCORES        top 100
ZREVRANK lb:weekly:2026-W52 user:42                 user's rank, O(log N)
ZREVRANGE lb:... rank-5 rank+5                      neighbors
```
- Skip list + hash table → O(log N) updates/ranks. 50M members ≈ several GB — fits on one large node; replicas for reads.
- Persistence: score events also written to a DB (source of truth) via queue; rebuild sorted sets if lost.
- Ties: encode score + timestamp into a composite score (`score * 1e10 + (MAX_TS - ts)`).
- **Scaling beyond one node**: shard by score range (rank = count in higher shards + rank within shard) or by user hash with scatter-gather for top-K (merge each shard's top-K); approximate ranks for the long tail (percentile buckets: "top 12%").
- Time-windowed boards: separate keys per period with TTL; or bucketed sums.

## Part B — Top-K heavy hitters at internet scale (trending hashtags, top songs, top searched queries)
### Requirements
Top 100 items in the last 1 min / 1 h / 1 day across billions of events/day; slight inaccuracy acceptable; low latency to query.

### Approaches
1. **Exact with stream processing**: Flink keyed counts per window → per-partition top-K → global merge of top-K lists. Exact, but state per distinct key can be huge.
2. **Approximate with Count-Min Sketch + heap**: per node, CMS for frequencies + min-heap of K candidates; merge CMS (elementwise add) and candidates centrally. Memory constant.
3. **Space-Saving / Misra-Gries**: deterministic error bounds with K counters.
4. **Lambda style**: fast approximate path for realtime + exact batch path (MapReduce/Spark) for hourly/daily correctness.

### Architecture
```
Events → Kafka (partitioned) → Aggregators (per partition, 1-min tumbling windows: CMS + heap or exact counts)
        → partial top-K → Merger (global top-K per window) → store windows in Redis/DB
Queries for last 1 h = merge 60 one-minute summaries (sketches are mergeable)
Batch: raw events → S3 → Spark exact counts → overwrite hourly/daily results
```
### Pitfalls
- Merging per-partition top-K can miss items that are moderately frequent everywhere but top nowhere → keep top-(K × c) per partition or partition by item key (each key counted on one node only → exact per-key counts, then top-K merge is correct).
- Hot keys → pre-aggregate with salting.

## ⚖️ Trade-offs
Exact vs approximate; Redis sorted set simplicity vs sharded rank computation; realtime vs batch-corrected results.

---

[⬅️ All case studies](README.md) &nbsp;·&nbsp; [🏠 Index](../../README.md)

<!-- enriched:v1 -->
