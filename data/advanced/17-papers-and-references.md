# 17 — Must-Read Papers, Books & References

> **⚡ In one sentence:** The papers, books, courses and postmortems that the ideas in this knowledge base come from. Start with *Designing Data-Intensive Applications*, then the Dynamo, Bigtable, Spanner and Raft papers.
>
> **🧩 Think of it like…** It's the bibliography and the "further reading" shelf: everything here was learned from somewhere, and this is where.


## Foundational papers
| Year | Paper | Why read it |
|------|-------|-------------|
| 1978 | Lamport — *Time, Clocks, and the Ordering of Events in a Distributed System* | Happens-before, logical clocks |
| 1982 | Lamport, Shostak, Pease — *The Byzantine Generals Problem* | Byzantine faults |
| 1985 | Fischer, Lynch, Paterson — *Impossibility of Distributed Consensus with One Faulty Process* (FLP) | Limits of consensus |
| 1987 | Garcia-Molina & Salem — *Sagas* | Long-lived transactions |
| 1998/2001 | Lamport — *The Part-Time Parliament* / *Paxos Made Simple* | Paxos |
| 1999 | Castro & Liskov — *Practical Byzantine Fault Tolerance* | PBFT |
| 2000 | Brewer — *Towards Robust Distributed Systems* (CAP keynote); 2002 Gilbert & Lynch proof | CAP |
| 2003 | Ghemawat et al. — *The Google File System* | Distributed FS design |
| 2004 | Dean & Ghemawat — *MapReduce* | Batch processing |
| 2004 | van Renesse & Schneider — *Chain Replication* | Strongly consistent replication |
| 2006 | Chang et al. — *Bigtable* | Wide-column store, LSM, SSTables |
| 2006 | Burrows — *The Chubby Lock Service* | Coordination service |
| 2007 | DeCandia et al. — *Dynamo: Amazon's Highly Available Key-value Store* | Leaderless, consistent hashing, vector clocks |
| 2007 | Flajolet et al. — *HyperLogLog* | Cardinality estimation |
| 2008 | Cooper et al. — *PNUTS* | Per-record timeline consistency |
| 2009 | Lakshman & Malik — *Cassandra* | Dynamo + Bigtable hybrid |
| 2010 | Hunt et al. — *ZooKeeper* | Wait-free coordination |
| 2010 | Melnik et al. — *Dremel* | Columnar nested data, BigQuery |
| 2011 | Kreps et al. — *Kafka: a Distributed Messaging System for Log Processing* | Log-based messaging |
| 2011 | Shapiro et al. — *Conflict-free Replicated Data Types* | CRDTs |
| 2012 | Corbett et al. — *Spanner: Google's Globally-Distributed Database* | TrueTime, external consistency |
| 2012 | Zaharia et al. — *Resilient Distributed Datasets* | Spark |
| 2012 | Thomson et al. — *Calvin* | Deterministic distributed transactions |
| 2013 | Dean & Barroso — *The Tail at Scale* | Tail latency techniques |
| 2013 | Nishtala et al. — *Scaling Memcache at Facebook* | Caching at scale |
| 2013 | Bronson et al. — *TAO: Facebook's Distributed Data Store for the Social Graph* | Graph caching |
| 2014 | Ongaro & Ousterhout — *In Search of an Understandable Consensus Algorithm* | Raft |
| 2014 | Bailis et al. — *Coordination Avoidance in Database Systems* | I-confluence |
| 2015 | Akidau et al. — *The Dataflow Model* | Windows, watermarks, triggers |
| 2015 | Verma et al. — *Large-scale cluster management at Google with Borg* | Kubernetes predecessor |
| 2015 | Carbone et al. — *Lightweight Asynchronous Snapshots for Distributed Dataflows* | Flink checkpoints |
| 2016 | Beyer et al. — *Site Reliability Engineering* (book) | SRE |
| 2016 | Kleppmann — *How to do distributed locking* (blog) | Fencing tokens, Redlock critique |
| 2017 | Verbitski et al. — *Amazon Aurora* | Log-is-the-database |
| 2017 | Vaswani et al. — *Attention Is All You Need* | Transformers |
| 2019 | Taft et al. — *CockroachDB: The Resilient Geo-Distributed SQL Database* (SIGMOD 2020) | Geo-distributed SQL |
| 2020 | Brooker et al. — *Millions of Tiny Databases* (Physalia) | Cell-based blast radius |
| 2020 | Lewis et al. — *Retrieval-Augmented Generation* | RAG |
| 2021 | Bronson et al. — *Metastable Failures in Distributed Systems* | Failure modes |
| 2022 | Elhemali et al. — *Amazon DynamoDB: A Scalable, Predictably Performant, and Fully Managed NoSQL Database Service* | DynamoDB internals |
| 2023 | Kwon et al. — *Efficient Memory Management for LLM Serving with PagedAttention* | vLLM |

## Books
- **Designing Data-Intensive Applications** — Martin Kleppmann (the single best book on this subject; 2nd edition in progress/released)
- **System Design Interview Vol. 1 & 2** — Alex Xu (& Sahn Lam)
- **Site Reliability Engineering** & **The Site Reliability Workbook** — Google (free online)
- **Database Internals** — Alex Petrov
- **Release It!** — Michael Nygard
- **Building Microservices** — Sam Newman
- **Understanding Distributed Systems** — Roberto Vitillo
- **Distributed Systems** — Maarten van Steen & Andrew Tanenbaum (free)
- **Streaming Systems** — Akidau, Chernyak, Lax
- **Systems Performance** — Brendan Gregg
- **Domain-Driven Design** — Eric Evans; **Implementing DDD** — Vaughn Vernon
- **Building Secure and Reliable Systems** — Google (free)
- **Designing Machine Learning Systems** — Chip Huyen
- **AI Engineering** — Chip Huyen
- **The Art of Scalability** — Abbott & Fisher

## Courses & online resources
- MIT 6.824 / 6.5840 Distributed Systems (lectures + Raft labs)
- CMU 15-445/645 Database Systems (Andy Pavlo)
- The System Design Primer (GitHub: donnemartin/system-design-primer)
- ByteByteGo newsletter / blog
- High Scalability blog (architecture case studies)
- Jepsen analyses (jepsen.io) — consistency testing of real databases
- Aphyr's "Distributed Systems for Fun and Profit" (Mikito Takada)
- Marc Brooker's blog (AWS); Murat Demirbas's blog (paper reviews)
- The Morning Paper archive (Adrian Colyer)
- Papers We Love

## Engineering blogs worth following
Netflix TechBlog · Uber Engineering · Meta Engineering · Google Research / SRE · AWS Architecture Blog & Builders' Library · Cloudflare Blog · Discord Engineering · Slack Engineering · Stripe Engineering · Airbnb Engineering · LinkedIn Engineering · Pinterest Engineering · Shopify Engineering · Dropbox Tech · Figma Engineering · Datadog Engineering · Lyft Engineering · Twitter/X Engineering archive · Spotify Engineering · DoorDash Engineering.

## Notable outage postmortems (learn from failure)
- AWS S3 us-east-1 (2017) — mistyped command removed capacity.
- GitHub (2018) — 43-second network partition → 24-hour degradation (MySQL cross-region failover).
- Cloudflare (2019) — regex catastrophic backtracking in WAF.
- Facebook (2021) — BGP withdrawal took down DNS and internal tools.
- Fastly (2021) — customer config triggered latent bug globally.
- Roblox (2021) — 73-hour outage: Consul streaming + BoltDB contention.
- Atlassian (2022) — script deleted sites; multi-week restore.
- CrowdStrike (2024) — faulty content update crashed Windows hosts globally; staged rollouts matter.

---

[⬅️ ML & LLM Systems Design](16-ml-llm-systems.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [🧪 Case studies ➡️](case-studies/README.md)

<!-- enriched:v1 -->
