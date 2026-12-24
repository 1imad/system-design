# 07 — Rate Limiting

> **⚡ In one sentence:** Rate limiting caps how many requests a client can make in a period, protecting your service from abuse, runaway scripts and overload. The token bucket is the go-to algorithm.
>
> **🧩 Think of it like…** A theme-park ride lets in a fixed number of people per minute. You can't skip the line by running, and if the queue overflows, newcomers are turned away (HTTP 429) instead of everyone waiting forever.


## 🤔 Why it matters
Rate limiting protects services from abuse (DDoS, brute-force, scraping), enforces fair use
and pricing tiers, and prevents cascading overload from buggy clients or retry storms.

## Where to limit
- Client-side (polite, but untrusted)
- Edge/CDN/WAF (Cloudflare)
- API gateway / load balancer (Kong, Envoy, Nginx `limit_req`)
- Application middleware
- Per-dependency (protect a DB or third-party API quota)

## Limit keys
User ID, API key, IP address, tenant, endpoint, or combinations (`user:42:POST:/orders`).

## Algorithms
### 1. Token bucket

<p align="center"><img src="../assets/token-bucket.svg" alt="Animated: tokens refill a bucket, a burst spends them, and the sixth request gets 429" width="100%"/></p>

<p align="center"><sub>🎬 tokens refill a bucket, a burst spends them, and the sixth request gets 429</sub></p>

Bucket holds up to `capacity` tokens; refills at `rate` tokens/s. Each request takes one token; empty → reject.
- ✅ Allows bursts up to capacity, smooth average rate; memory-light (2 numbers per key).
- Used by AWS API Gateway, Stripe, most gateways.
```python
def allow(key, now):
    tokens, last = store.get(key, (CAPACITY, now))
    tokens = min(CAPACITY, tokens + (now - last) * RATE)
    if tokens >= 1:
        store[key] = (tokens - 1, now); return True
    store[key] = (tokens, now); return False
```

### 2. Leaky bucket
Requests enter a FIFO queue that drains at a constant rate; overflow dropped.
- ✅ Smooth, constant output rate (traffic shaping). ❌ Bursts get queued/delayed; old requests may starve new ones.

### 3. Fixed window counter

<p align="center"><img src="../assets/fixed-window-burst.svg" alt="Animated: 5 requests just before and 5 just after a minute boundary all pass a fixed window" width="100%"/></p>

<p align="center"><sub>🎬 5 requests just before and 5 just after a minute boundary all pass a fixed window</sub></p>

Count requests per fixed window (e.g., per minute: key `user:42:202612241905`).
- ✅ Very simple (Redis `INCR` + `EXPIRE`). ❌ Boundary burst: 100 at 0:59 + 100 at 1:00 = 200 in 2 seconds.

### 4. Sliding window log
Store timestamp of every request (Redis sorted set); count those within the last window.
- ✅ Exact. ❌ Memory heavy (one entry per request).

### 5. Sliding window counter
Weighted blend of current and previous fixed windows:
`count = curr + prev × (1 − elapsed_in_curr / window)`
- ✅ Good approximation, low memory. Used by Cloudflare (reported ~0.003% error).

### Comparison
| Algorithm | Bursts | Memory | Accuracy |
|-----------|--------|--------|----------|
| Token bucket | Allowed (bounded) | O(1) | Good |
| Leaky bucket | Smoothed | O(queue) | Good |
| Fixed window | Edge spikes | O(1) | Weak at edges |
| Sliding log | No | O(requests) | Exact |
| Sliding counter | Mostly smoothed | O(1) | Very good |

## Distributed rate limiting
Multiple gateway instances must share state.
- **Centralized store (Redis)**: atomic ops via **Lua scripts** (read-modify-write in one step) or `INCR`. Adds ~1 ms; Redis becomes a dependency.
- **Race conditions**: avoid get-then-set; use atomic scripts.
- **Sharded counters** per key across Redis cluster.
- **Local + sync**: each node enforces `limit / N` locally, or syncs counts periodically (approximate but no hot path dependency).
- **Fail open vs fail closed** when Redis is unavailable — usually fail open for user-facing APIs, closed for security-critical limits (login attempts).

Redis Lua token bucket (sketch):
```lua
local tokens = tonumber(redis.call('HGET', KEYS[1], 'tokens') or ARGV[1])
local ts     = tonumber(redis.call('HGET', KEYS[1], 'ts') or ARGV[3])
tokens = math.min(ARGV[1], tokens + (ARGV[3] - ts) * ARGV[2])
local allowed = tokens >= 1
if allowed then tokens = tokens - 1 end
redis.call('HSET', KEYS[1], 'tokens', tokens, 'ts', ARGV[3])
redis.call('PEXPIRE', KEYS[1], 60000)
return allowed and 1 or 0
```

## Responding to clients
- HTTP **429 Too Many Requests** with `Retry-After`.
- Headers: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset` (IETF draft `RateLimit-*`).
- Soft limits (log/warn) vs hard limits (reject).
- Queue or degrade instead of rejecting (e.g., lower quality).

## Related concepts
- **Throttling** (slow down) vs **rate limiting** (reject).
- **Quotas**: long-period limits (monthly API calls).
- **Concurrency limiting**: max in-flight requests (adaptive limiters like Netflix's concurrency-limits use latency/Little's law).
- **Load shedding**: drop low-priority work when overloaded (advanced/09).

## 🎤 Interview tips & pitfalls
- Token bucket is the usual answer; know the sliding-window counter too.
- Discuss atomicity in Redis and the fail-open decision.
- Full service design: see [case-studies/10-rate-limiter-service.md](case-studies/10-rate-limiter-service.md).

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. Show how a fixed window can allow 2× the limit.</b></summary>

Limit 100/minute. A client sends 100 requests at 12:00:59 (window 1, allowed) and 100 more at 12:01:00 (window 2, counter reset, allowed). That's 200 requests in about one second, double the intended rate, because the boundary resets the count.

</details>

<details>
<summary><b>2. Why use a Lua script in Redis?</b></summary>

Rate limiting is read-modify-write: read the count or tokens, decide, update. Two gateway instances doing this concurrently can both read "99" and both allow, exceeding the limit. A Lua script runs atomically inside Redis (nothing interleaves) and needs only one network round trip.

</details>

<details>
<summary><b>3. Fail open or closed for a login-attempt limiter? Why?</b></summary>

**Fail closed.** The limiter exists to stop brute-force password guessing. Failing open during a Redis outage hands attackers unlimited attempts at exactly the wrong moment. Briefly blocking logins is less harmful than mass account takeover. For general API traffic, failing open is usually the better choice.

</details>

---

[⬅️ Advanced Caching](06-caching-advanced.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Monolith vs Microservices ➡️](08-monolith-vs-microservices.md)

<!-- enriched:v1 -->
