# 09 — Resilience Patterns & Failure Engineering

> **⚡ In one sentence:** At scale, some dependency is always failing. Timeouts, circuit breakers, bulkheads, load shedding and backpressure stop one slow part from dragging the whole system down, and chaos engineering proves it works.
>
> **🧩 Think of it like…** A ship has watertight compartments (bulkheads) so one hole doesn't sink it, and an electrical fuse (circuit breaker) cuts power before a short-circuit burns the house down.


## 🤔 Why it matters
At scale, something is always failing. The goal is to keep partial failures partial —
preventing **cascading failures** where one slow dependency takes down everything.

## Anatomy of a cascading failure
1. Dependency D slows down (GC pause, overload, bad deploy).
2. Callers' threads/connections wait on D → pools exhaust.
3. Callers become slow → their callers exhaust pools…
4. Retries multiply load on D → D can't recover (**retry storm**).
5. Health checks fail → instances removed → remaining instances overloaded (**death spiral**).
6. Recovery is blocked by cold caches and thundering herds.

## Patterns
### Timeouts & deadlines
Bound every wait; propagate deadlines (see intermediate/15).

### Retries with backoff, jitter, budgets
Retry transient failures only, at one layer, with a budget.

### Circuit breaker (Nygard, *Release It!*)

<p align="center"><img src="../assets/circuit-breaker.svg" alt="Animated: circuit breaker moving through CLOSED, OPEN and HALF-OPEN as a dependency fails and recovers" width="100%"/></p>

<p align="center"><sub>🎬 circuit breaker moving through CLOSED, OPEN and HALF-OPEN as a dependency fails and recovers</sub></p>

```
CLOSED ──(failure rate > threshold)──► OPEN ──(after cool-down)──► HALF-OPEN
   ▲                                     │                              │
   └────────(trial requests succeed)─────┴──────(trial fails)──────────┘ back to OPEN
```
- Open state fails fast (return fallback/cached/error) → gives the dependency room to recover and frees caller resources.
- Libraries: Resilience4j, Polly, Hystrix (retired), Envoy outlier detection.

### Bulkheads
Isolate resources per dependency/tenant/feature (separate thread pools, connection pools, queues, or even clusters) so one can't exhaust shared capacity. Cells are bulkheads at the infrastructure level.

### Fallbacks & graceful degradation
Cached/stale data, default values, reduced functionality (disable recommendations, lower image quality), static error pages from CDN.

### Load shedding
When overloaded, reject excess work early and cheaply (HTTP 503) rather than slowing everything.
- Prioritize: drop low-priority traffic first (background, prefetch, bots) — criticality tags (Google).
- Shed based on queue time/concurrency, not CPU alone.
- **LIFO queue + timeouts** under overload (Facebook): newest requests are most likely to still be wanted.
- **CoDel** (controlled delay) for queues: drop if requests sit too long.

### Adaptive concurrency limits
Compute an in-flight limit from observed latency (TCP Vegas/AIMD-like): Netflix `concurrency-limits`, Envoy adaptive concurrency.

### Backpressure
Propagate "slow down" upstream (bounded queues, reactive streams, Kafka pull, TCP flow control) instead of buffering unboundedly.

### Rate limiting & quotas
Protect from clients (intermediate/07). Per-tenant quotas prevent noisy neighbors.

### Idempotency
Makes retries safe (intermediate/15).

### Hedged & tied requests
Reduce tail latency for idempotent reads (Dean & Barroso, "The Tail at Scale").

### Health checks done right
Separate liveness from readiness; avoid checking shared dependencies in liveness; don't remove all instances simultaneously (fail-open if > X% unhealthy — Envoy panic threshold).

### Static stability & constant work
Systems that do the same amount of work regardless of failures are more predictable (AWS: push full config every time instead of deltas; Route 53 health checks).

### Shuffle sharding (AWS)
Assign each customer to a random subset of workers; a poison customer affects only those workers, and few other customers share the exact same subset.

### Poison pill handling
Detect requests that crash servers (quarantine after N crashes); DLQs for messages.

## Deployment safety (most outages are changes)
- Progressive rollouts: canary → 1% → 10% → 50% → 100%, region by region, with automated rollback on metrics.
- Feature flags to decouple deploy from release; kill switches.
- Config changes treated like code (review, staged rollout, validation).
- Bake times between stages.

## Chaos engineering
- Hypothesis-driven experiments injecting failure in production-like environments: kill instances (Chaos Monkey), add latency, partition networks, fail AZs/regions (Chaos Kong).
- Tools: Gremlin, LitmusChaos, AWS Fault Injection Service, Chaos Mesh, Toxiproxy.
- **GameDays**: planned exercises with teams.
- Start small, limit blast radius, have abort conditions.

## Metastable failures
A system that stays down even after the trigger is removed because of a sustaining feedback loop (retries, cache misses, cold start). Remedy: shed load drastically, disable retries, warm caches gradually. (Bronson et al., HotOS 2021.)

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. Explain how a circuit breaker prevents cascading failure.</b></summary>

Without a breaker, callers keep sending requests to a failing dependency, and each one waits for a timeout, tying up threads and connections until the callers fail too. When failures cross a threshold, the breaker opens and calls **fail instantly** (or use a fallback), which frees caller resources and stops piling load on the sick service, giving it room to recover. Periodic trial requests close it again.

</details>

<details>
<summary><b>2. What is shuffle sharding and why is it better than plain sharding for blast radius?</b></summary>

Each customer is assigned a random small *combination* of workers (say 2 of 8), not a fixed shard. A poisonous customer only damages their 2 workers, and because there are 28 possible pairs, almost no other customer shares *both* of those workers, so nearly everyone still has a healthy one. Plain sharding would take down everyone in the same shard.

</details>

<details>
<summary><b>3. Describe a metastable failure and how to recover from it.</b></summary>

A system that stays broken after the original trigger is gone, because the failure feeds itself. Example: a brief slowdown causes timeouts, clients retry, the extra load keeps the system slow, and so the retries continue. Recovery means breaking the loop: shed load aggressively, disable retries, cut traffic, then ramp back up while warming caches.

</details>

---

[⬅️ Multi-Region & Geo-Distributed Design](08-multi-region-design.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Probabilistic Data Structures ➡️](10-probabilistic-data-structures.md)

<!-- enriched:v1 -->
