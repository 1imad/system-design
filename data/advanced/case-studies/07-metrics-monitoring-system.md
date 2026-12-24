# Case Study — Metrics Monitoring & Alerting System (Prometheus / Datadog-like)

> **🎯 The challenge in one line:** Collect millions of samples per second, store them compactly in a time-series database (Gorilla compression), query them fast for dashboards, and alert reliably. And make sure the monitor itself doesn't depend on what it's monitoring.

## 🗺️ Architecture at a glance

```mermaid
flowchart LR
  H["Hosts / agents"] --> ING["Ingest gateways<br/>auth · cardinality limits"] --> K["Kafka"]
  K --> IN["Ingesters<br/>head blocks + WAL"] --> OBJ[("🪣 Object storage<br/>2-h TSDB blocks")]
  OBJ --> CMP["Compactor + downsampler"]
  Q["Grafana"] --> QF["Query frontend<br/>split · cache"] --> QR["Queriers"]
  QR --> IN
  QR --> OBJ
  RULE["Rule evaluator"] --> QR
  RULE --> AM["Alertmanager"] --> PG["📟 PagerDuty / Slack"]
```


## 1. Requirements
**Functional**: collect metrics from ~100k hosts/services; store time series; query (PromQL-like) for dashboards; alert rules with notifications; retention 1 year with downsampling.
**Non-functional**: ingest ~10M+ samples/s, query recent data fast (seconds), highly available (the monitoring system must work during outages), cost-efficient storage.

## 2. Data model
`metric_name{label1="v1", label2="v2"} → [(timestamp, float64 value), ...]`
- Each unique label set = one **series**. Cardinality management is the critical scaling concern.

## 3. Collection
- **Pull** (Prometheus scrapes `/metrics`): central control, easy health detection; needs service discovery; hard across firewalls.
- **Push** (agents → collectors: StatsD, OTel collector, Datadog agent): works for short-lived jobs, behind NAT.
- Agents pre-aggregate, batch, compress.

## 4. Architecture
```
Hosts/agents → Ingestion gateways (auth, validation, cardinality limits per tenant)
            → Kafka (partitioned by series hash)  — buffer & decouple
            → Ingesters (in-memory head blocks per series, WAL) → flush 2-h blocks → object storage (S3)
            → Compactor (merge blocks, downsample: 5m, 1h resolutions; retention)
Queries → Query frontend (split by time, cache results) → Queriers (fan out to ingesters for recent + store gateways for historical) → merge
Alerting → Rule evaluator (periodic queries) → Alert manager (dedupe, group, silence, inhibit, route) → PagerDuty/Slack/email
```
(This mirrors Cortex/Mimir/Thanos designs.)

## 5. Storage engine (TSDB)
- Time-partitioned blocks; inverted index from label → series IDs (for selectors like `{service="api"}`).
- **Gorilla compression** (Facebook): delta-of-delta timestamps + XOR-encoded floats → ~1.37 bytes/sample.
- Recent data in memory (most queries are for last hours); older in object storage with caching.
- Downsampling for long ranges; keep min/max/sum/count to preserve meaning.

## 6. Scaling concerns
- **Cardinality explosion** (labels with user IDs, request IDs) → per-tenant limits, cardinality analysis tools.
- Sharding by series hash with replication factor 3 at ingesters (quorum writes).
- Query cost limits; result caching; precomputed recording rules for heavy dashboards.
- Histograms/sketches for percentiles (aggregatable) — not averages of percentiles.

## 7. Reliability of the monitor itself
- Independent infrastructure (don't monitor production with something that depends on production).
- Meta-monitoring: a small external system watching the monitor ("dead man's switch" alert that should always fire).
- Multi-region replicas of the alerting path.

## 8. Alerting design
Symptom-based rules, SLO burn-rate alerts, grouping to avoid alert storms, routing by team ownership, runbook links.

## 9. ⚖️ Trade-offs
Pull vs push; local disk (fast, single-node) vs object storage (scalable, cheaper, slower); raw retention vs downsampling.

---

[⬅️ All case studies](README.md) &nbsp;·&nbsp; [🏠 Index](../../README.md)

<!-- enriched:v1 -->
