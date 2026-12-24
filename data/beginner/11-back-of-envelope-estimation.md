# 11 — Back-of-the-Envelope Estimation

> **⚡ In one sentence:** Quick, rough maths (users × actions ÷ seconds per day) tells you whether you need one server or a thousand, and which part will break first. Being within 10× is good enough.
>
> **🧩 Think of it like…** Planning a party: 50 guests × 3 drinks = 150 drinks, so buy 8 cases. You don't count ice cubes, but you'd notice if you'd planned for 5 guests or 5,000.


## 🤔 Why it matters
Estimation tells you whether you need 1 server or 1,000, whether data fits in memory,
and which component will become the bottleneck. Interviewers expect rough numbers.

## Powers of two & units
| Power | Exact | Approx | Name |
|-------|-------|--------|------|
| 2^10 | 1,024 | 1 thousand | 1 KB |
| 2^20 | 1,048,576 | 1 million | 1 MB |
| 2^30 | | 1 billion | 1 GB |
| 2^40 | | 1 trillion | 1 TB |
| 2^50 | | 1 quadrillion | 1 PB |

Type sizes: char 1 B, int 4 B, long/timestamp 8 B, UUID 16 B, typical tweet ~300 B with metadata, image ~200 KB–2 MB, 1 min 1080p video ~50–100 MB raw upload (compressed for streaming ~10–30 MB).

## Latency numbers every engineer should know (approx., modern hardware)

<p align="center"><img src="../assets/latency-scale.svg" alt="Animated: latency numbers scaled to human time — RAM in minutes, cross-ocean round trip in years" width="100%"/></p>

<p align="center"><sub>🎬 latency numbers scaled to human time — RAM in minutes, cross-ocean round trip in years</sub></p>

| Operation | Time |
|-----------|------|
| L1 cache reference | 1 ns |
| Branch mispredict | 3 ns |
| L2 cache reference | 4 ns |
| Mutex lock/unlock | 17 ns |
| Main memory reference | 100 ns |
| Compress 1 KB (Snappy/zstd) | 2 µs |
| Read 1 MB sequentially from memory | 3 µs |
| Read 4 KB randomly from NVMe SSD | 16–100 µs |
| Round trip within same datacenter | 500 µs |
| Read 1 MB sequentially from SSD | 50 µs–1 ms |
| Disk (HDD) seek | 2–10 ms |
| Read 1 MB sequentially from HDD | 5 ms |
| Round trip same region, cross-AZ | 1–2 ms |
| Round trip US East ↔ US West | 60–70 ms |
| Round trip US ↔ Europe | 80–100 ms |
| Round trip US ↔ Asia/Australia | 150–250 ms |

**Takeaways**
- Memory is fast, disk seeks are slow; sequential I/O beats random I/O.
- Compress before sending over the network.
- Cross-region round trips dominate — avoid synchronous cross-region calls on the hot path.

## Availability numbers
| Availability | Downtime / year | / month | / day |
|--------------|-----------------|---------|-------|
| 99% | 3.65 days | 7.3 h | 14.4 min |
| 99.9% | 8.77 h | 43.8 min | 1.44 min |
| 99.95% | 4.38 h | 21.9 min | 43 s |
| 99.99% | 52.6 min | 4.38 min | 8.6 s |
| 99.999% | 5.26 min | 26 s | 0.86 s |

## Handy conversions
- 1 day = 86,400 s ≈ **10^5 s** (use 100k for mental math).
- 1 month ≈ 2.5 million s. 1 year ≈ 31.5 million s ≈ 3×10^7.
- 1 million requests/day ≈ **12 QPS**. 100M/day ≈ 1,200 QPS.
- Peak QPS ≈ 2–3× average (more for spiky events).

## Rough capacity of single components (order of magnitude)
| Component | Capacity |
|-----------|----------|
| Web/app server (simple API) | 1k–10k RPS |
| PostgreSQL/MySQL on good hardware | 5k–20k simple QPS; writes fewer; ~10s of TB |
| Redis single node | 100k+ ops/s |
| Kafka broker | 100s MB/s, ~100k–1M msgs/s |
| Cassandra node | ~10k+ writes/s |
| 1 Gbps network | ~125 MB/s |
| 10 Gbps network | ~1.25 GB/s |
| Server RAM | 64 GB – 1 TB+ |

## The estimation method
1. **Users**: DAU, actions per user per day.
2. **Traffic**: QPS = DAU × actions / 86,400; peak = ×2–5. Split reads/writes.
3. **Storage**: new items/day × size × retention (× replication factor).
4. **Bandwidth**: QPS × response size (ingress and egress separately).
5. **Memory for cache**: 80/20 rule — cache the hottest 20% of daily read data.
6. **Servers**: peak QPS / per-server capacity (+ headroom).

## Worked example: Twitter-like service
- 300M MAU, 150M DAU; each posts 2 tweets/day, reads 100 tweets/day.
- **Write QPS**: 150M × 2 / 10^5 ≈ **3,000 tweets/s** (peak ~6–10k).
- **Read QPS**: 150M × 100 / 10^5 ≈ **150,000 reads/s** → read-heavy (50:1).
- **Storage (text)**: 300M tweets/day × 300 B ≈ 90 GB/day ≈ **33 TB/year** (before replication).
- **Media**: say 10% of tweets have a 500 KB image → 30M × 0.5 MB = **15 TB/day**.
- **Egress**: 150k reads/s × 1 KB metadata = 150 MB/s plus media through CDN.
- **Cache**: 20% of daily reads' data — say 150M users × 100 tweets × 300 B × 0.2 ≈ 900 GB → a Redis cluster of ~10–20 nodes.

## Worked example: URL shortener
- 100M new URLs/month → ~40 writes/s; 10:1 reads → 400 reads/s (peak ~1–2k).
- Each record ~500 B; 5 years → 100M × 60 × 500 B = **3 TB**.
- Short code length: base62, 62^7 ≈ 3.5 trillion — 7 characters is plenty.

## 🎤 Interview tips & pitfalls
- Round aggressively; state assumptions out loud.
- Don't spend more than ~5 minutes; the numbers exist to drive decisions ("150k read QPS → we need caching and replicas").
- Pitfall: forgetting replication factor (×3) and peak multipliers.

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. How many QPS is 500M requests per day?</b></summary>

500,000,000 ÷ 86,400 ≈ **5,800 QPS** on average (use 10⁵ s/day for about 5,000). Plan for a 2–3× peak, around **12–17k QPS**.

</details>

<details>
<summary><b>2. Estimate storage for 1B photos at 300 KB each with 3× replication.</b></summary>

1B × 300 KB = 300 TB of raw data, × 3 replicas = **about 900 TB, roughly 1 PB**. That's why photos go to object storage with erasure coding, which would need about 450 TB instead.

</details>

<details>
<summary><b>3. Why do cross-region round trips matter for synchronous replication?</b></summary>

With synchronous replication every write waits for the remote copy to acknowledge. A US↔EU round trip is about 80–100 ms, so each commit takes at least that long, and throughput per connection collapses. That's why cross-region replication is usually asynchronous, or uses consensus with a nearby majority.

</details>

---

[⬅️ Storage Types: Block, File, Object](10-storage-types.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Availability & Reliability Basics ➡️](12-availability-reliability.md)

<!-- enriched:v1 -->
