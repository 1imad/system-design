# 12 — Performance Engineering & Queueing Theory

> **⚡ In one sentence:** Little's Law links concurrency, throughput and latency (L = λW). Queueing theory shows latency doesn't rise gently with load: it explodes near 100% utilization. Users feel tail latency, not averages.
>
> **🧩 Think of it like…** A supermarket checkout. Half-busy, you walk straight up. At 90% busy the queues snake down the aisles, even though the cashier is only a little busier. And everyone remembers the one time they waited 20 minutes, not the average.


## 🤔 Why it matters
Capacity planning, latency SLOs, and autoscaling all depend on how systems behave as load
approaches capacity — which is non-linear.

## Little's Law
**L = λ × W**
- L = average number of items in the system (concurrency)
- λ = arrival rate (throughput)
- W = average time in system (latency)
Example: 2,000 req/s × 0.05 s latency = **100 concurrent requests** in flight → size thread/connection pools accordingly. Holds for any stable system regardless of distribution.

## Utilization and queueing delay

<p align="center"><img src="../assets/queueing-latency.svg" alt="Animated: latency curve 1/(1−utilization) drawn from 2× at 50% to 20× at 95%" width="100%"/></p>

<p align="center"><sub>🎬 latency curve 1/(1−utilization) drawn from 2× at 50% to 20× at 95%</sub></p>

For an M/M/1 queue (random arrivals, one server):
- Utilization ρ = λ / μ (arrival rate / service rate).
- Mean time in system W = 1 / (μ − λ) = S / (1 − ρ), where S = service time.
| Utilization | Latency multiplier (1/(1−ρ)) |
|-------------|------------------------------|
| 50% | 2× |
| 75% | 4× |
| 90% | 10× |
| 95% | 20× |
| 99% | 100× |
**Lesson**: latency explodes near saturation. Run latency-sensitive services at ~50–70% utilization. Multiple servers sharing one queue (M/M/c) handle bursts far better than separate queues per server — pooling helps.

## Tail latency
- Users experience the **tail**: a page that makes 100 backend calls sees the p99 of each call on 63% of page loads (1 − 0.99^100).
- Sources: GC pauses, queueing, background compaction, noisy neighbors, cache misses, network retransmits, CPU throttling, lock contention.
- Mitigations ("The Tail at Scale", Dean & Barroso 2013): hedged requests, tied requests, micro-partitioning, selective replication of hot items, latency-induced probation, good-enough results (return partial results), canary requests.

## Amdahl's Law & Universal Scalability Law
- **Amdahl**: speedup ≤ 1 / ((1 − p) + p/N), where p = parallelizable fraction. If 5% is serial, max speedup is 20× regardless of N.
- **USL** (Gunther): C(N) = N / (1 + α(N − 1) + βN(N − 1)). α = contention (serialization), β = coherency cost (crosstalk). With β > 0, throughput **peaks then declines** as you add nodes. Fit to benchmark data to predict scaling limits.

## Coordinated omission
Load generators that wait for a response before sending the next request under-report latency during stalls. Use open-loop load generators (wrk2, Gatling with constant arrival, k6 arrival-rate executors) and HDR Histograms.

## Performance toolkit
- **Profiling**: CPU flame graphs (perf, async-profiler, py-spy, pprof), allocation profiling, off-CPU analysis.
- **Benchmarking**: realistic data and access patterns; warm-up; percentiles not averages; test at and beyond expected peak.
- **Load testing types**: load, stress (to breaking point), soak (long duration — memory leaks), spike, capacity tests.
- **Brendan Gregg's USE method** for every resource.

## Common optimizations
| Layer | Technique |
|-------|-----------|
| Network | Connection pooling/keep-alive, HTTP/2 multiplexing, compression, batching, colocating services, protocol buffers |
| Application | Caching, async I/O, avoiding N+1 queries, object pooling, efficient serialization, precomputation |
| Database | Indexes, query plans, denormalization, read replicas, partitioning, connection pools, prepared statements |
| CPU/memory | Data locality, avoiding allocations, SIMD/vectorization, lock-free structures, reducing GC pressure |
| Architecture | Move work off request path (queues), precompute (materialized views), edge computing |

## Capacity planning
1. Measure per-instance throughput at target latency (not at max).
2. Forecast peak demand (seasonality, launches, growth).
3. Required instances = peak / per-instance capacity × (1 + headroom), plus N+1/N+2 for failure domains.
4. Revisit regularly; automate with autoscaling but keep floors for static stability.

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. A service handles 500 req/s with 200 ms latency. How many concurrent requests?</b></summary>

L = λ × W = 500 req/s × 0.2 s = **100 concurrent requests** in flight on average. Size thread pools and connection limits around that, plus headroom.

</details>

<details>
<summary><b>2. Why does latency increase 10× at 90% utilization?</b></summary>

Waiting time scales like 1/(1 − ρ). At 90% utilization that's 1/0.1 = 10× the time of an idle server. With random arrivals, bursts form queues that a nearly saturated server has almost no spare capacity to drain.

</details>

<details>
<summary><b>3. What is coordinated omission?</b></summary>

A closed-loop load tester waits for each response before sending the next request. When the server stalls for 2 s, the tester simply stops sending, so it records only one slow request instead of the hundreds real users would have experienced in that window. The measured tail looks far better than reality. Use constant-arrival-rate (open-loop) load generators.

</details>

---

[⬅️ Distributed Coordination: Locks, Leases, Leader Election](11-distributed-coordination.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Data Platforms: Warehouses, Lakes, OLAP, Batch Processing ➡️](13-data-platforms-olap.md)

<!-- enriched:v1 -->
