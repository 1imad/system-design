# 11 — Observability: Logs, Metrics, Traces

> **⚡ In one sentence:** Metrics tell you *that* something is wrong, traces tell you *where*, and logs tell you *why*. Alert on what users feel (errors, latency), not on every CPU blip.
>
> **🧩 Think of it like…** A car dashboard (metrics) shows the engine is overheating, the GPS trip history (trace) shows it started on the hill climb, and the mechanic's diagnostic log (logs) shows the radiator fan failed.


## 🤔 Why it matters
You can't fix what you can't see. Observability is the ability to answer new questions about
system behavior from its outputs, without shipping new code.

## The three pillars (+ more)
| Signal | What | Tools |
|--------|------|-------|
| **Metrics** | Numeric time series (counters, gauges, histograms) — cheap, aggregated | Prometheus, Datadog, CloudWatch, Grafana, M3, VictoriaMetrics |
| **Logs** | Discrete events with context — rich, expensive at volume | ELK/OpenSearch, Loki, Splunk, CloudWatch Logs |
| **Traces** | End-to-end path of a request across services (spans) | Jaeger, Zipkin, Tempo, Honeycomb, X-Ray |
| Profiles | Continuous CPU/memory profiling | Pyroscope, Parca |
| Events / wide events | High-cardinality structured events | Honeycomb |

**OpenTelemetry (OTel)**: vendor-neutral standard and SDKs for all signals.

## Metrics
- Types: **counter** (monotonic: requests_total), **gauge** (current value: queue_depth), **histogram** (distribution: latency buckets), summary.
- Use percentiles: **p50, p95, p99, p99.9** — averages hide tail latency.
- **Cardinality**: every unique label combination is a series. Don't label by `user_id`.

### Frameworks
- **RED** (for services): **R**ate, **E**rrors, **D**uration.
- **USE** (for resources): **U**tilization, **S**aturation, **E**rrors.
- **Four Golden Signals** (Google SRE): Latency, Traffic, Errors, Saturation.

## Logs
- **Structured logs** (JSON) with consistent fields: timestamp, level, service, trace_id, user_id, message.
- Log levels: DEBUG, INFO, WARN, ERROR.
- Centralize: agents (Fluent Bit, Vector, Filebeat) → pipeline (Kafka) → storage/index.
- Sampling and retention tiers control cost; never log secrets or raw PII.

## Distributed tracing

<p align="center"><img src="../assets/tracing-waterfall.svg" alt="Animated: a distributed trace drawing spans over time, revealing a slow database query" width="100%"/></p>

<p align="center"><sub>🎬 a distributed trace drawing spans over time, revealing a slow database query</sub></p>

```
Trace 7f3a ─ span: API gateway (120 ms)
             ├─ span: auth service (8 ms)
             ├─ span: order service (95 ms)
             │    ├─ span: DB query (60 ms)   ← bottleneck
             │    └─ span: inventory gRPC (20 ms)
             └─ span: serialize response (3 ms)
```
- Context propagation via headers (W3C `traceparent`).
- **Sampling**: head-based (decide at start, e.g., 1%), tail-based (keep slow/error traces after the fact).

## Alerting
- Alert on **symptoms** that affect users (error rate, latency SLO burn), not every cause (CPU 80%).
- **SLO burn-rate alerts**: page when error budget is being consumed fast (e.g., 2% of monthly budget in 1 hour). See advanced/15.
- Every page must be actionable with a runbook; avoid alert fatigue.
- Severity tiers: page (wake someone) vs ticket (fix next business day).

## Dashboards
- Top: user-facing SLIs. Then per-service RED. Then resources USE.
- Link dashboards ↔ traces ↔ logs via trace IDs (exemplars).

## Health checks & synthetic monitoring
- Liveness/readiness endpoints.
- Synthetic probes (canaries hitting key user flows from multiple regions).
- Real user monitoring (RUM) for frontend performance.

## Incident management
Detect → triage → mitigate (rollback first, debug later) → resolve → **blameless postmortem** (timeline, root causes, action items).

## 🎤 Interview tips
- Add a "monitoring & alerting" box in designs: metrics, logs, tracing, key alerts.
- Mention p99 and what metric you'd alert on.

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. Why do averages mislead for latency?</b></summary>

An average of 50 ms can hide that 1% of users wait 4 seconds. Latency distributions are long-tailed, and a few very slow requests are exactly what users complain about. Percentiles (p95, p99) show the experience of your unluckiest users. Fan-out makes it worse: one page touching 100 services hits someone's p99 most of the time.

</details>

<details>
<summary><b>2. RED vs USE — when do you use each?</b></summary>

Use **RED** (Rate, Errors, Duration) for request-driven *services*: how much traffic, how much failing, how slow. Use **USE** (Utilization, Saturation, Errors) for *resources* like CPU, disks, queues and connection pools: how busy, how backed up, how broken.

</details>

<details>
<summary><b>3. Head vs tail sampling for traces?</b></summary>

**Head-based sampling** decides at the start of a request (for example, keep 1%). It's cheap and simple, but likely drops the rare slow or failed requests you care about. **Tail-based sampling** buffers spans and decides after the request finishes, keeping all errors and slow traces. It's far more useful, but needs a collector tier with memory.

</details>

---

[⬅️ Authentication, Authorization & Security Basics](10-authn-authz-security.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Search & Indexing ➡️](12-search-indexing.md)

<!-- enriched:v1 -->
