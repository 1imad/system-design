# Case Study — Ad Click Event Aggregation

> **🎯 The challenge in one line:** Count billions of ad clicks per ad per minute, accurately enough to bill. Use event-time windows with watermarks, dedupe by event ID, write exactly-once with idempotent sinks, and reconcile against a batch recompute.

## 🗺️ Architecture at a glance

```mermaid
flowchart LR
  ADS["Ad servers / SDKs"] --> COL["Edge collectors"] --> K["Kafka raw_clicks"]
  K --> FL["Flink<br/>dedupe · fraud filter · 1-min windows"]
  FL --> OLAP[("📊 Pinot / Druid")] --> QAPI["Query API + dashboards"]
  FL --> TOPN["Top-N per window"]
  K --> ARCH[("🪣 Raw archive (Iceberg)")] --> SPARK["Daily batch recompute"]
  SPARK --> REC{"Reconcile"} --> BILL["💵 Billing"]
  OLAP --> REC
```

<p align="center"><img src="../../assets/stream-windows.svg" alt="Animated: per-minute event-time windows with a watermark and a late event" width="100%"/></p>

<p align="center"><sub>🎬 per-minute event-time windows with a watermark and a late event</sub></p>


## 1. Requirements
**Functional**: ingest ad click (and impression) events; aggregate counts per ad per minute; query clicks for an ad over a time range; top-N most clicked ads per minute/hour; filter by dimensions (country, device).
**Non-functional**: high throughput (billions of events/day), **correctness matters (billing)**, aggregation latency of a few minutes, handle late & duplicate events, fault tolerant, reprocessable.

## 2. Estimation
1B DAU × 1 click/day ≈ 10k events/s avg, peak 50k/s; impressions 10–100× more. Event ~100 B.

## 3. Event schema
`{event_id, ad_id, campaign_id, user_id, timestamp(event time), ip, country, device, ...}`

## 4. Architecture
```
Ad servers / client SDKs → Edge collectors (validate, enrich, assign event_id) → Kafka (raw_clicks, partitioned by ad_id)
   ├─► Stream aggregator (Flink):
   │      dedupe by event_id (keyed state with TTL)
   │      fraud filtering (bot rules, click velocity)
   │      tumbling 1-min windows on event time, watermark + allowed lateness
   │      → aggregated_clicks topic → OLAP store (Pinot/Druid/ClickHouse) → query API & dashboards
   │      → top-N per window (keyed by window; heap) → serving cache
   └─► Raw event archive (S3/Iceberg) → daily batch recompute (Spark) → reconciliation with streaming results → billing
```

## 5. Correctness details
- **Exactly-once**: Flink checkpoints + Kafka transactions / idempotent upserts into OLAP keyed by (ad_id, window).
- **Dedup**: event_id in state for the dedup horizon (e.g., 1 hour); Bloom filters to reduce memory if approximate OK.
- **Late events**: allowed lateness (e.g., 5 min) updates window results; very late events go to side output → corrected by batch.
- **Reconciliation**: batch job over raw archive is the source of truth for billing; discrepancies flagged.
- **Hot ads**: key skew (viral ad) → two-phase aggregation (pre-aggregate with salted key `ad_id#rand(0..15)`, then combine).

## 6. Storage & query
- Pre-aggregated rows `(ad_id, minute, country, device) → clicks` in OLAP with rollups to hour/day.
- Query API: `GET /ads/{id}/clicks?from=..&to=..&granularity=minute`.
- Top-N: precomputed per window and stored, rather than computing at query time.

## 7. Fault tolerance & reprocessing
Kafka retention (7 days) + raw archive → replay after bugs (Kappa) or batch recompute (Lambda-style safety net).

## 8. ⚖️ Trade-offs
Streaming latency vs batch correctness; exact dedup memory vs approximate; Lambda (two paths, extra assurance) vs Kappa (one codebase).

---

[⬅️ All case studies](README.md) &nbsp;·&nbsp; [🏠 Index](../../README.md)

<!-- enriched:v1 -->
