# Case Study — Proximity Service (Yelp / Google Places "nearby")

> **🎯 The challenge in one line:** Answer "what's near me?" fast by bucketing locations into grid cells (geohash or quadtree) and searching only your cell and its neighbours. It's a read-heavy workload that's easy to replicate.

## 🗺️ Architecture at a glance

```mermaid
flowchart LR
  U["📍 User"] --> LB["LB"] --> LBS["Location-based service<br/>(read-only)"]
  LBS --> GI[("Geo index<br/>geohash → business IDs")]
  LBS --> BC[("⚡ Business cache")]
  BC -. miss .-> BDB[("🗄️ Business DB + replicas")]
  OWN["🏪 Owner updates"] --> BDB -. "nightly / CDC rebuild" .-> GI
```

<p align="center"><img src="../../assets/geohash-grid.svg" alt="Animated: searching the user&#x27;s geohash cell and its 8 neighbours" width="100%"/></p>

<p align="center"><sub>🎬 searching the user&#x27;s geohash cell and its 8 neighbours</sub></p>


## 1. Requirements
**Functional**: search businesses near a location within radius (and filters: category, rating, open now); view business details; owners add/update businesses (changes visible next day is acceptable).
**Non-functional**: low latency (< 200 ms), high availability, read-heavy (~100:1), 200M businesses.

## 2. Estimation
- 100M DAU × 5 searches = 500M/day ≈ 6k QPS (peak 20k).
- Business data: 200M × 1 KB = 200 GB — fits on a few machines; index even smaller.

## 3. API
```
GET /v1/search/nearby?lat=..&lng=..&radius=2000&category=coffee&cursor=..
GET /v1/businesses/{id}
POST/PUT/DELETE /v1/businesses (owner)
```

## 4. Geo index options
- **Naive**: `WHERE lat BETWEEN .. AND lng BETWEEN ..` — two separate indexes intersect poorly.
- **Geohash**: precision 6 ≈ 1.2 km × 0.6 km. Store `geohash` column; query the cell + 8 neighbors; filter by exact distance (haversine). Edge issue: nearby points across a cell boundary may have different prefixes → always check neighbors.
- **Quadtree**: in-memory tree built at startup (~minutes for 200M points), leaf ≤ 100 businesses; dense cities get deeper subdivision.
- **S2 / H3** cells: region covering for circles; used by Google, Uber.
- **Database support**: PostGIS (GiST/R-tree), Redis GEO (geohash in sorted set), Elasticsearch geo_point (BKD tree), MongoDB 2dsphere.

## 5. Architecture
```
Client → LB → Location-based service (LBS, stateless, read-only)
                 │ geohash → business_ids (geo index table / in-memory quadtree, replicated)
                 ▼
            Business service → Business DB (primary + replicas) + cache (business_id → details)
Owner updates → Business DB → nightly/streaming rebuild of geo index
```
Geo index table: `geohash_index(geohash, business_id)` — small; replicate fully (no sharding needed); scale reads via replicas.

## 6. Search algorithm
1. Choose geohash precision from radius.
2. Compute center cell + neighbors.
3. Fetch business IDs; if too few results, expand (lower precision) or increase radius.
4. Hydrate from cache; filter (category, open now); compute distance; rank (distance + rating + relevance); paginate.

## 7. Deep dives
- Caching by `(geohash, category)` keys.
- Multi-region deployment for latency & data residency.
- Filtering by "open now" requires timezone-aware hours.
- Ranking can blend personalization later.

## 8. ⚖️ Trade-offs
Geohash (simple, DB-friendly) vs quadtree (adaptive density, in-memory, rebuild cost); full replication vs sharding the index.

---

[⬅️ All case studies](README.md) &nbsp;·&nbsp; [🏠 Index](../../README.md)

<!-- enriched:v1 -->
