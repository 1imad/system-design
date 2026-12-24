# Case Study — Typeahead / Search Autocomplete

> **🎯 The challenge in one line:** Suggest completions as the user types, within about 20 ms on the server. Precompute the top suggestions for every prefix offline, keep them in memory, and cache aggressively.

## 🗺️ Architecture at a glance

```mermaid
flowchart LR
  U["⌨️ User types"] --> CDN["Browser / CDN cache"] --> SS["Suggestion service"]
  SS --> TRIE[("🌳 In-memory trie<br/>prefix → top-K")]
  LOGS["Search logs"] --> K["Kafka"] --> AGG["Spark / Flink<br/>counts + decay"]
  AGG --> BUILD["Build + filter trie"] -. "new snapshot" .-> TRIE
```

<p align="center"><img src="../../assets/typeahead-trie.svg" alt="Animated: typing t, tr, tri walks a trie and shows each node&#x27;s top suggestions" width="100%"/></p>

<p align="center"><sub>🎬 typing t, tr, tri walks a trie and shows each node&#x27;s top suggestions</sub></p>


## 1. Requirements
**Functional**: as the user types a prefix, return top 5–10 suggestions ranked by popularity (optionally personalized, localized).
**Non-functional**: latency < 100 ms end-to-end (so server < ~20 ms), high availability, suggestions can be slightly stale (updated hourly/daily).

## 2. Estimation
- 10M DAU × 10 searches × ~6 keystrokes = 600M requests/day ≈ 7k QPS (peak 20k+).
- Client debouncing (~100–200 ms) reduces this.

## 3. Data structure: trie with cached top-K
```
root
 └ t
   └ r
     ├ e ─ e (tree:  freq 9k)
     └ i ─ p (trip:  freq 20k)
Each node stores precomputed top-K completions for its prefix.
Query "tr" → go to node "tr" → return its cached top-K → O(len(prefix))
```
- Without cached top-K, you'd traverse the subtree — too slow.
- Memory: cap prefix length (e.g., 50 chars), keep top-K per node.
- Alternatives: store `prefix → top-K list` in a KV store (Redis/Cassandra) — simple and scalable; or Elasticsearch completion suggester / edge n-grams.

## 4. Architecture
```
Read path:
Client (debounce, local cache) → CDN/edge cache (popular prefixes) → LB → Suggestion service
     → in-memory trie shard (or Redis prefix → topK)

Write path (offline):
Search logs → Kafka → aggregation (Spark/Flink: counts per query, time-decayed, window)
           → filter (profanity, PII, low counts) → build trie / prefix tables
           → publish new snapshot → services hot-swap (blue/green)
```

## 5. Deep dives
- **Sharding**: by prefix (first 1–2 chars) — uneven ('s' far larger than 'x'); use a shard map built from traffic stats, or hash of prefix with replication.
- **Ranking**: frequency with time decay (trending), plus personalization (user history blended at query time), location, language.
- **Trending queries**: streaming pipeline with short windows feeds a small "fresh" layer merged with the main trie.
- **Caching**: browser cache of responses for a prefix (Cache-Control few minutes); CDN for top prefixes.
- **Fuzzy matching / typos**: edit-distance automata, phonetic matching (optional).
- **Safety**: blocklists, human review for sensitive suggestions.

## 6. ⚖️ Trade-offs
Freshness vs build cost; in-memory trie (fastest, harder to update) vs KV prefix table (simpler, more storage); personalization latency budget.

---

[⬅️ All case studies](README.md) &nbsp;·&nbsp; [🏠 Index](../../README.md)

<!-- enriched:v1 -->
