# Case Study — Web Crawler

> **🎯 The challenge in one line:** Download billions of web pages politely (never hammering one site), skip duplicates, avoid infinite traps, and keep re-crawling pages that change.

## 🗺️ Architecture at a glance

```mermaid
flowchart LR
  SEED["🌱 Seed URLs"] --> FR["📋 URL frontier<br/>priority + per-host queues"]
  FR --> FE["Fetchers"] --> DNS["DNS cache"]
  FE --> PA["Parser"] --> DD{"Seen this content?<br/>hash / SimHash"}
  DD -- new --> ST[("🪣 Content store")] --> IDX["Indexer"]
  PA --> LE["Link extractor"] --> UF["Filters + robots.txt"] --> BF{"Seen URL?<br/>Bloom filter"}
  BF -- new --> FR
```


## 1. Requirements
**Functional**: given seed URLs, crawl the web, download HTML, extract links, store content for indexing; recrawl pages periodically.
**Non-functional**: scale (billions of pages), **politeness** (respect robots.txt, don't overload hosts), robustness (malformed HTML, traps), extensibility (other content types), freshness.

## 2. Estimation
- 1B pages/month → ~400 pages/s (peak 800).
- 500 KB avg page → 500 TB/month raw (compress ~5×).

## 3. Architecture
```
Seed URLs → URL Frontier ──► Fetcher workers ──► DNS resolver (cached)
               ▲                    │
               │                    ▼
               │            Content parser ─► content dedup (hash / SimHash)
               │                    │                 │
               │                    ▼                 ▼
               │             Link extractor     Content store (S3/HDFS) → indexer
               │                    │
               │                    ▼
               │             URL filter (robots, blacklist, type)
               │                    │
               └──── URL dedup (Bloom filter / seen-URL DB) ◄┘
```

## 4. URL frontier (the heart)
Must balance **priority** and **politeness**:
- **Front queues** by priority (PageRank, change frequency, importance).
- **Back queues**: one queue per host; each host mapped to one worker thread; enforce delay between requests to the same host (e.g., 1 s or crawl-delay).
- A heap tracks when each host may next be fetched.
- Frontier stored mostly on disk with in-memory buffers (billions of URLs).
(Mercator design.)

## 5. Components
- **robots.txt**: fetch & cache per host; obey disallow and crawl-delay.
- **DNS**: a big bottleneck → local caching resolver.
- **URL normalization**: lowercase host, remove fragments, sort query params, resolve relative URLs.
- **Seen-URL check**: Bloom filter (memory-efficient, small false positive rate = some URLs skipped) backed by a KV store.
- **Content dedup**: exact (SHA-256 of body) and near-duplicate (**SimHash**/MinHash) detection.
- **Storage**: compressed WARC files in object storage; metadata (url, fetch time, status, hash) in Bigtable/Cassandra.

## 6. Robustness
- Spider traps (infinite calendars, session IDs in URLs) → max depth, max URLs per host, URL length limits.
- Timeouts, max page size, retry with backoff, handle redirects (limit chains).
- JavaScript-rendered pages → headless browser pool (expensive, use selectively).

## 7. Scaling
- Partition frontier & workers by **host hash** (consistent hashing) → politeness enforced locally.
- Geographically distribute fetchers near hosts.
- Checkpoint frontier state for crash recovery.

## 8. Freshness / recrawl
Estimate change rate per page (history of content hashes); schedule recrawl more often for frequently changing pages; use `If-Modified-Since`/`ETag`; sitemaps.

---

[⬅️ All case studies](README.md) &nbsp;·&nbsp; [🏠 Index](../../README.md)

<!-- enriched:v1 -->
