# 17 — The System Design Interview Framework

> **⚡ In one sentence:** A system design interview is a structured conversation: clarify, estimate, define the API and data, sketch the design, go deep on the hard parts, then wrap up with trade-offs. Manage your time and keep thinking out loud.
>
> **🧩 Think of it like…** It's like an architect meeting a client: first ask who will live in the house and their budget, then sketch the floor plan, then detail the tricky bits (the cantilevered balcony), and always explain why.

<p align="center"><img src="../assets/interview-timeline.svg" alt="Animated: a pointer moving through the six stages of a 45-minute interview" width="100%"/></p>

<p align="center"><sub>🎬 a pointer moving through the six stages of a 45-minute interview</sub></p>


## The 45–60 minute structure
| Step | Time | Goal |
|------|------|------|
| 1. Clarify requirements | 5–8 min | Functional scope, non-functional targets, constraints |
| 2. Estimate | 3–5 min | QPS, storage, bandwidth → identify scale-driving numbers |
| 3. API & data model | 5–8 min | Core endpoints, entities, storage choice |
| 4. High-level design | 10–15 min | Boxes & arrows covering every functional requirement |
| 5. Deep dives | 10–15 min | Bottlenecks, scaling, the hardest component(s) |
| 6. Wrap-up | 3–5 min | Failure modes, monitoring, trade-offs, future work |

## Step 1 — Clarify (questions to ask)
- Who are the users? How many (DAU/MAU)? Where (global?)
- Core features for this session — which are out of scope?
- Read/write ratio? Peak patterns (events, time of day)?
- Latency and availability targets? Consistency needs?
- Data retention? Size of objects?
- Mobile/web/both? Existing infrastructure constraints?
Write the agreed requirements down where both of you can see them.

## Step 2 — Estimate
Use the method in beginner/11. Conclude with **implications**: "~150k read QPS → cache + replicas; 15 TB/day of media → object storage + CDN."

## Step 3 — API & data model
- 3–6 endpoints with key params.
- Main entities and their keys; pick a database per data type and justify.

## Step 4 — High-level design
Start simple and complete: client → LB → services → storage. Walk through each main use case's request flow end to end (both write path and read path).

## Step 5 — Deep dives (pick by what matters for this problem)
- Scaling the hot path (caching, sharding, fan-out strategy)
- Consistency & concurrency (double booking, counters, transactions)
- Hot spots (celebrities, viral content)
- Failure handling (replicas, retries, idempotency, DLQs)
- Special algorithms (ranking, geo-indexing, ID generation, rate limiting)
Let the interviewer steer; propose options, compare, choose.

## Step 6 — Wrap-up
- Bottlenecks and single points of failure, and how you'd remove them.
- Monitoring/alerting: what metrics matter.
- Security & privacy.
- What you'd do with more time / at 10× scale.

## How you're evaluated (typical rubric)
| Signal | What good looks like |
|--------|---------------------|
| Problem navigation | Clarifies, scopes, prioritizes |
| Solution design | Complete, sensible, scalable high-level design |
| Technical depth | Correct deep dives with real mechanisms |
| Trade-offs | Names alternatives and justifies choices |
| Communication | Structured, collaborative, drives the conversation |
| Level expectations | Senior/staff: proactively identify hard problems, operational concerns, evolution |

## Common mistakes
- Jumping into components before requirements.
- Buzzword soup ("add Kafka") without explaining why.
- Spending 15 minutes on estimation.
- Not checking the design against requirements.
- Ignoring failure modes.
- Going silent — think out loud.
- Over-engineering for unrealistic scale.

## Reusable building blocks cheat sheet
| Need | Reach for |
|------|-----------|
| Read-heavy hot data | Redis cache, CDN, read replicas |
| Large files | Object storage + CDN + presigned URLs |
| Async/slow work | Queue + workers |
| Event fan-out / streams | Kafka |
| Full-text search | Elasticsearch (fed via CDC) |
| Relational, transactional | PostgreSQL/MySQL (sharded via Vitess/Citus if needed) |
| Massive write throughput | Cassandra / DynamoDB |
| Global strong consistency | Spanner / CockroachDB |
| Unique IDs | Snowflake / ULID |
| Geo queries | Geohash / quadtree / S2 / H3 |
| Counting uniques at scale | HyperLogLog |
| Top-K | Count-Min Sketch + heap, or Redis sorted sets |
| Coordination/leader election | ZooKeeper / etcd |
| Realtime push | WebSockets / SSE + pub/sub |
| Rate limiting | Token bucket in Redis |
| Scheduling | Distributed scheduler with DB-backed leases |

## Practice list (do each in 45 min)
URL shortener · Pastebin · Rate limiter · News feed · Chat (WhatsApp) · Notification system · Web crawler · Typeahead · YouTube/Netflix · Dropbox/Google Drive · Uber/Lyft · Yelp/proximity · Ticketmaster (booking) · Payment system · Stock exchange · Google Docs · Distributed KV store · Kafka-like queue · Metrics system · Ad click aggregator · Leaderboard · Job scheduler · Hotel reservation · Instagram · Twitter search · Distributed cache · Email service · Online judge (LeetCode) · Price alert / tracker · LLM chat service.
Case studies in this repo cover most of these across levels.

---

[⬅️ NoSQL Data Modeling](16-nosql-data-modeling.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [🧪 Case studies ➡️](case-studies/README.md)

<!-- enriched:v1 -->
