# Case Study — Ride Sharing (Uber / Lyft)

> **🎯 The challenge in one line:** Track millions of moving drivers in memory with a geo index, match each rider to a nearby driver in seconds, and make sure no driver is ever assigned two trips.

## 🗺️ Architecture at a glance

```mermaid
flowchart LR
  DR["🚗 Driver app"] -- "GPS every 4 s" --> LOC["Location service"] --> GEO[("🗺️ In-memory geo index<br/>H3 / geohash cells")]
  RI["🙋 Rider app"] --> TRIP["Trip service"] --> TDB[("Trips DB<br/>state machine")]
  TRIP --> DIS["Dispatch / matching"] --> GEO
  DIS --> ETA["ETA / routing"]
  TRIP --> PAY["Payments"]
  LOC -. "stream" .-> K["Kafka"] -.-> SURGE["Surge pricing"]
```

<p align="center"><img src="../../assets/geohash-grid.svg" alt="Animated: rider&#x27;s geohash cell plus 8 neighbours are searched for nearby drivers" width="100%"/></p>

<p align="center"><sub>🎬 rider&#x27;s geohash cell plus 8 neighbours are searched for nearby drivers</sub></p>


## 1. Requirements
**Functional**: riders request rides, see nearby drivers and ETA; match rider to driver; realtime driver location tracking; trip lifecycle; pricing (surge); payments; ratings.
**Non-functional**: matching in seconds, location updates every ~4 s, high availability (lost requests = lost revenue), consistency for trip assignment (a driver can't get two trips).

## 2. Estimation
- 5M active drivers at peak, location update every 4 s → **1.25M writes/s** of location.
- 1M concurrent rides; ride requests ~ hundreds to thousands/s.

## 3. Core components
```
Rider app ─┐                         ┌─► Pricing / surge service
Driver app ┼─ WebSocket/HTTP ─► API GW ┼─► Location service ─► in-memory geo index (sharded by geocell)
           │                         ├─► Matching / dispatch service
           │                         ├─► Trip service ─► Trips DB (strongly consistent)
           │                         ├─► ETA / routing service (map graph, traffic)
           │                         ├─► Payment service
           │                         └─► Notification service
Location stream → Kafka → analytics, surge computation, trip tracking history
```

## 4. Geospatial indexing
Need "find available drivers within ~2 km of point P".
| Method | Idea |
|--------|------|
| **Geohash** | Encode lat/lng into base32 string; shared prefix ≈ proximity. Query cell + 8 neighbors |
| **Quadtree** | Recursively split regions with >K points; adaptive to density |
| **Google S2** | Sphere → cube → Hilbert curve cells; good coverage of arbitrary regions |
| **Uber H3** | Hexagonal hierarchical grid; uniform neighbor distances — used for surge pricing & dispatch |
- Driver locations are ephemeral → keep in memory (Redis GEO / custom service), sharded by cell (city/region). Persist history asynchronously.

## 5. Matching flow
1. Rider requests ride → Trip service creates trip `REQUESTED`.
2. Dispatch queries geo index for candidate drivers (nearby cells, available).
3. Rank by ETA (road network, not straight-line), driver rating, acceptance rate; global optimization over batches (batch matching every few seconds improves overall efficiency).
4. Offer to driver (timeout ~10–15 s); on decline, next candidate.
5. On accept: **atomically** set driver status `BUSY` and trip `ACCEPTED` (conditional update / lock on driver) → prevents double assignment.
6. Stream driver location to rider during pickup and trip.

## 6. Deep dives
- **Hot regions** (airports, concerts): finer cells, more shards.
- **Surge pricing**: supply/demand per H3 cell over sliding windows (stream processing), with smoothing.
- **ETA**: graph routing (contraction hierarchies) + ML corrections from historical traffic.
- **Reliability**: trip state machine persisted; clients resend on reconnect; driver app works with intermittent connectivity.
- **Payments**: pre-authorize at request; capture at trip end; idempotent.
- **Multi-region**: city-level partitioning — each city served by a region; cross-region failover.

## 7. ⚖️ Trade-offs
In-memory geo index (fast, rebuildable from driver pings) vs DB; greedy nearest-driver vs batch optimization; push frequency (battery & bandwidth vs accuracy).

---

[⬅️ All case studies](README.md) &nbsp;·&nbsp; [🏠 Index](../../README.md)

<!-- enriched:v1 -->
