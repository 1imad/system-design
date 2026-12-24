# Case Study — Distributed Rate Limiter Service

> **🎯 The challenge in one line:** A shared service that gateways call to ask "may this request through?". Token buckets live in Redis, updated atomically by Lua scripts, with a deliberate fail-open or fail-closed choice when Redis is down.

## 🗺️ Architecture at a glance

```mermaid
flowchart LR
  C["Clients"] --> GW["API gateway / Envoy"]
  GW -- "check(user, endpoint)" --> RL["Rate-limit service"]
  RL -- "atomic Lua" --> R[("⚡ Redis cluster<br/>token buckets")]
  RL --> CFG[("Rules config")]
  GW -- "allowed" --> BE["Backend services"]
  GW -- "denied" --> E["429 + Retry-After"]
```

<p align="center"><img src="../../assets/token-bucket.svg" alt="Animated: token bucket refills, a burst spends tokens, and an extra request gets 429" width="100%"/></p>

<p align="center"><sub>🎬 token bucket refills, a burst spends tokens, and an extra request gets 429</sub></p>


## 1. Requirements
**Functional**: limit requests per client key according to configurable rules (e.g., 100 req/min per user per endpoint; 10 logins/hour per IP); return 429 with headers when limited.
**Non-functional**: very low added latency (< 1–2 ms), highly available (should not become an outage cause), accurate enough, works across a fleet of gateways.

## 2. Rules config
```yaml
- domain: api
  descriptors:
    - key: user_id
      endpoint: POST /orders
      limit: { requests: 100, unit: minute }
      algorithm: token_bucket
- domain: auth
  descriptors:
    - key: ip
      limit: { requests: 10, unit: hour }
      fail_mode: closed
```
Stored in a config service; cached in-memory by limiter nodes; hot reload.

## 3. Architecture
```
Client → API Gateway / Envoy ── check(descriptor) ──► Rate limit service (stateless, many instances)
                                                           │ atomic Lua script
                                                           ▼
                                                     Redis Cluster (counters, sharded by key)
         ◄── allow / deny + remaining ──┘
Allowed → backend services; Denied → 429 + Retry-After
```
(Envoy's global rate limit service follows this design; Lyft open-sourced it.)

## 4. Algorithm
Token bucket or sliding-window counter, implemented atomically in a Redis Lua script (see intermediate/07). Keys expire automatically.

## 5. Deep dives
- **Latency**: co-locate limiter with gateway (sidecar or in-process library) and Redis in the same AZ; pipeline requests.
- **Hot keys**: a single abusive key hammering one Redis shard → local pre-limiting: if local count already far exceeds limit, deny without Redis.
- **Approximate local + periodic sync**: each node keeps local counters and syncs deltas every ~100 ms to Redis — fewer round trips, small overshoot.
- **Multi-region**: per-region limits (limit/regions) or async cross-region count replication; strict global limits are expensive.
- **Failure mode**: Redis down → fail open (allow) for general traffic with alerting; fail closed for security limits.
- **Observability**: metrics on allowed/denied per rule, near-limit clients.
- **Client experience**: headers, documented limits, separate burst and sustained limits.

## 6. ⚖️ Trade-offs
Accuracy vs latency (central Redis vs local approximation); strict vs best-effort global limits; per-node vs shared state.

---

[⬅️ All case studies](README.md) &nbsp;·&nbsp; [🏠 Index](../../README.md)

<!-- enriched:v1 -->
