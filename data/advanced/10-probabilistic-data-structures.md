# 10 — Probabilistic Data Structures

> **⚡ In one sentence:** When exact answers would need gigabytes, probabilistic structures give "good enough" answers in kilobytes: Bloom filters for "have I seen this?", HyperLogLog for "how many unique?", Count-Min Sketch for "how often?", and t-digest for percentiles.
>
> **🧩 Think of it like…** Estimating the crowd at a stadium by counting one section and multiplying, instead of counting every person. You'll be within about 1%, in seconds rather than hours.


## 🤔 Why it matters
At massive scale, exact answers can be too expensive in memory or time. Probabilistic
structures trade a small, bounded error for huge savings — often kilobytes instead of gigabytes.

## Bloom filter (Bloom, 1970) — set membership

<p align="center"><img src="../assets/bloom-filter.svg" alt="Animated: adding words sets bits; a query finds a 0 bit (definitely not) or all 1s (probably yes)" width="100%"/></p>

<p align="center"><sub>🎬 adding words sets bits; a query finds a 0 bit (definitely not) or all 1s (probably yes)</sub></p>

- Bit array of m bits, k hash functions. **Add**: set k bits. **Query**: if any of the k bits is 0 → **definitely not present**; if all 1 → **probably present**.
- No false negatives; false-positive rate ≈ (1 − e^(−kn/m))^k. Optimal k = (m/n) ln 2.
- ~10 bits per element → ~1% false positives; ~14.4 bits → 0.1%.
- Can't delete (use **Counting Bloom filter**, or **Cuckoo filter**, which supports deletes and is often smaller at low FP rates).
- **Uses**: LSM-tree SSTable lookups (RocksDB, Cassandra), web crawler seen-URLs, cache penetration defense, CDN "one-hit-wonder" filtering (Akamai), weak password checks, Chrome malicious URL pre-check, join pre-filtering in databases.
```python
import mmh3
class Bloom:
    def __init__(self, m, k): self.m, self.k, self.bits = m, k, bytearray(m // 8 + 1)
    def _idx(self, x): return [mmh3.hash(x, i) % self.m for i in range(self.k)]
    def add(self, x):
        for i in self._idx(x): self.bits[i // 8] |= 1 << (i % 8)
    def __contains__(self, x):
        return all(self.bits[i // 8] & (1 << (i % 8)) for i in self._idx(x))
```

## HyperLogLog (Flajolet et al., 2007) — cardinality (count distinct)
- Hash each item; use first p bits to pick one of 2^p registers; store the max number of leading zeros seen in the rest. Combine registers via harmonic mean.
- Standard error ≈ 1.04 / √(2^p). Redis uses 16,384 registers → **0.81% error in 12 KB**, for counts into billions.
- **Mergeable**: union of HLLs = elementwise max → distributed counting (daily uniques per shard → merge).
- **Uses**: unique visitors, distinct search queries, distinct IPs (Redis `PFADD`/`PFCOUNT`, BigQuery `APPROX_COUNT_DISTINCT`, Presto, Druid).

## Count-Min Sketch (Cormode & Muthukrishnan, 2005) — frequency estimation
- d rows × w counters, d hash functions. **Add x**: increment one counter per row. **Estimate x**: min across rows.
- Never underestimates; overestimates by ≤ εN with probability 1 − δ, where w = e/ε, d = ln(1/δ).
- **Top-K / heavy hitters**: Count-Min + min-heap of K candidates.
- **Uses**: trending hashtags, heavy-hitter IPs for DDoS detection, network flow monitoring, cache admission (TinyLFU).
- Related: **Count Sketch** (unbiased), **Space-Saving / Misra-Gries** (deterministic heavy hitters), **Heavy Keeper**.

## Quantile sketches — percentiles
- **t-digest** (Dunning): clusters with finer resolution at the tails → accurate p99/p99.9; mergeable.
- **HDR Histogram**: fixed relative precision buckets; very fast recording.
- **DDSketch** (Datadog): relative-error guarantees, mergeable.
- **KLL**, **GK** (Greenwald–Khanna) sketches.
- **Uses**: latency percentiles aggregated across thousands of servers (you can't average p99s!).

## MinHash & Locality-Sensitive Hashing (LSH) — similarity
- **MinHash**: estimate Jaccard similarity of sets by comparing minimum hash values under many hash functions.
- **LSH**: hash similar items into the same buckets with high probability → near-duplicate detection, recommendation candidates.
- **SimHash** (Charikar): fingerprint where similar documents differ in few bits → Google's near-duplicate web page detection.
- Vector ANN indexes (HNSW, IVF-PQ) serve the same purpose for embeddings.

## Others
- **Skip list**: probabilistic balanced structure, O(log n) ops (Redis sorted sets, LevelDB memtable).
- **Reservoir sampling**: uniform sample of k items from a stream of unknown length.
- **Quotient filter, XOR filter, Ribbon filter**: compact Bloom alternatives.
- **Theta sketches** (Apache DataSketches): set operations (intersections) on cardinality estimates.

## Choosing
| Question | Structure |
|----------|-----------|
| "Have I seen X?" | Bloom / Cuckoo filter |
| "How many distinct?" | HyperLogLog / Theta |
| "How often X?" / top-K | Count-Min Sketch + heap |
| "What's p99?" | t-digest / HDR / DDSketch |
| "Which items are similar?" | MinHash / SimHash / LSH |
| "Sample uniformly from a stream?" | Reservoir sampling |

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. Why can't a standard Bloom filter support deletion?</b></summary>

Bits are shared between items: "cat" and "dog" might both set bit 7. Clearing cat's bits would also clear part of dog's, so dog would then be reported absent (a false negative), breaking the core guarantee. Counting Bloom filters or Cuckoo filters store counts or fingerprints so deletion is safe.

</details>

<details>
<summary><b>2. How does merging two HyperLogLogs work?</b></summary>

Each HLL has the same number of registers, each holding the longest run of leading zeros seen for its bucket. The union of two sets is just the register-wise **maximum** of the two HLLs. That's exact (the merged sketch is identical to one built over all items), cheap, and lets you count per shard or per hour and combine later.

</details>

<details>
<summary><b>3. Why can't you average per-server p99 latencies, and what do you use instead?</b></summary>

Percentiles aren't linear: the p99 of combined traffic depends on the full distributions, not on each server's p99. Averaging can wildly understate the true tail (one server with a terrible tail disappears in the average). Use mergeable sketches (t-digest, HDR histograms, DDSketch) per server, merge them, and compute p99 from the merged sketch.

</details>

---

[⬅️ Resilience Patterns & Failure Engineering](09-resilience-patterns.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Distributed Coordination: Locks, Leases, Leader Election ➡️](11-distributed-coordination.md)

<!-- enriched:v1 -->
