# 12 — Search & Indexing

> **⚡ In one sentence:** Search engines flip documents into an inverted index (word → list of documents containing it), so finding every document with "quick" and "fox" is a fast lookup and intersection, followed by ranking.
>
> **🧩 Think of it like…** The index at the back of a textbook: look up "photosynthesis" and it lists pages 12, 47 and 103, with no need to read the whole book.

<p align="center"><img src="../assets/inverted-index.svg" alt="Animated: building an inverted index from documents, then answering the query &#x27;quick fox&#x27;" width="100%"/></p>

<p align="center"><sub>🎬 building an inverted index from documents, then answering the query &#x27;quick fox&#x27;</sub></p>


## 🤔 Why it matters
`WHERE body LIKE '%term%'` scans every row and can't rank results. Search engines use
inverted indexes for fast full-text search, relevance ranking, faceting, and fuzzy matching.

## Inverted index
Map from **term → posting list** (documents containing it, with positions/frequencies).
```
Docs: 1 "the quick brown fox"   2 "quick brown dogs"   3 "lazy fox"
Index:
  quick → [1, 2]
  brown → [1, 2]
  fox   → [1, 3]
  dog   → [2]
  lazy  → [3]
Query "quick fox" → intersect/union posting lists → rank
```

## Text analysis pipeline
1. **Character filtering** (strip HTML)
2. **Tokenization** (split into words; language-specific; n-grams for CJK)
3. **Normalization**: lowercasing, accent folding
4. **Stop-word removal** ("the", "a")
5. **Stemming/lemmatization** ("running" → "run")
6. **Synonyms** ("tv" ↔ "television")
The same analysis is applied to queries.

## Ranking
- **TF-IDF**: term frequency × inverse document frequency (rare terms matter more).
- **BM25**: improved TF-IDF with saturation and length normalization — default in Lucene/Elasticsearch.
- Signals: recency, popularity, personalization, click-through rate, geo distance.
- **Learning to rank** (ML models re-ranking top-K).
- **Semantic/vector search**: embed text into vectors; nearest-neighbor search (ANN indexes like HNSW, IVF). **Hybrid search** combines BM25 + vectors (reciprocal rank fusion).

## Elasticsearch / OpenSearch architecture
- Built on **Lucene**. Index → split into **primary shards** (fixed at creation) + **replica shards**.
- Each shard = Lucene index made of immutable **segments**; new docs go to an in-memory buffer → refreshed to a new segment (~1 s, "near real-time") → segments merged in background.
- Query: coordinating node scatters to shards → each returns top-K → coordinator merges (**query then fetch**).
- **Translog** for durability between flushes.
- Other engines: Solr, Vespa, Typesense, Meilisearch, Algolia (SaaS), Postgres full-text (`tsvector`, GIN) for modest needs.

## Keeping search in sync with the source of truth
The DB is the source of truth; the search index is a derived view.
| Approach | Notes |
|----------|-------|
| Dual write from app | Simple; risk of inconsistency if one write fails |
| **CDC → Kafka → indexer** | Reliable, decoupled (Debezium); recommended |
| Periodic batch reindex | Full rebuilds for schema changes; use index aliases to swap atomically |

## Scaling search
- Shard by document (each shard has part of the docs; queries hit all shards) — standard.
- Shard by term (each shard owns some terms; queries hit fewer shards; complex) — rare.
- Replicas for read throughput & HA.
- Tiered indices (hot/warm/cold) for logs, time-based indices (`logs-2026.12.24`).
- Cache query results and filters.

## Features to mention
Autocomplete (edge n-grams, completion suggesters — see typeahead case study), fuzzy matching (Levenshtein), faceting/aggregations, highlighting, geo search (geohash, BKD trees), filtering vs scoring queries, pagination with `search_after`.

## 🎤 Interview tips & pitfalls
- Never use the search engine as the primary database.
- Explain the indexing pipeline and expected indexing lag.

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. How does an inverted index answer a two-word query?</b></summary>

Look up each term's posting list (`quick → {1,2}`, `fox → {1,3}`), then intersect them for AND (`{1}`) or union them for OR. Posting lists are sorted, so the intersection is a fast merge. Matching documents are then scored with BM25 or similar and the top-k returned.

</details>

<details>
<summary><b>2. Why are Lucene segments immutable, and what does that imply for updates/deletes?</b></summary>

Immutable segments can be cached aggressively, compressed heavily, and need no locks for reads. An update is really "mark the old document deleted plus write a new one into a new segment". Deletes are tombstones, and space is reclaimed only when segments merge, so update-heavy indexes need merge capacity and have some write amplification.

</details>

<details>
<summary><b>3. How would you keep Elasticsearch in sync with PostgreSQL?</b></summary>

Keep PostgreSQL as the source of truth. Stream its changes with CDC (Debezium reading the WAL) into Kafka, and have an indexer consume them and upsert into Elasticsearch idempotently by document ID. For schema changes or repairs, bulk reindex into a new index and atomically swap an alias.

</details>

---

[⬅️ Observability: Logs, Metrics, Traces](11-observability.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Blob & Media Storage, Uploads, Processing ➡️](13-blob-media-storage.md)

<!-- enriched:v1 -->
