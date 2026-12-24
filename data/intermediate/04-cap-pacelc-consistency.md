# 04 — CAP, PACELC & Consistency Models

> **⚡ In one sentence:** When the network splits, a distributed database must either refuse some requests (stay correct) or answer them with possibly old data (stay available). Even on a good day, stronger consistency costs extra latency.
>
> **🧩 Think of it like…** Two bank branches lose their phone line. Either they stop letting people withdraw (consistent but unavailable), or they keep paying out and reconcile later, risking an overdraft (available but inconsistent).

<p align="center"><img src="../assets/cap-partition.svg" alt="Animated: a partition splits two nodes; CP returns an error, AP returns stale data" width="100%"/></p>

<p align="center"><sub>🎬 a partition splits two nodes; CP returns an error, AP returns stale data</sub></p>


## CAP theorem (Brewer, proved by Gilbert & Lynch 2002)
In a distributed system, when a **network Partition** occurs, you must choose between:
- **Consistency (C)**: every read sees the most recent write (specifically: linearizability).
- **Availability (A)**: every request to a non-failed node gets a (non-error) response.

Partitions are not optional in real networks, so the real choice is **CP vs AP during a partition**.

| CP (consistency over availability) | AP (availability over consistency) |
|------------------------------------|-----------------------------------|
| Refuse/timeout some requests during partition | Serve possibly stale data, reconcile later |
| ZooKeeper, etcd, HBase, Spanner, MongoDB (default majority), CockroachDB | Cassandra, DynamoDB (default), Riak, CouchDB, DNS |
| Banking ledgers, inventory, leader election, locks | Social feeds, shopping cart, likes, product catalog |

**Common misunderstandings**
- "CA systems" don't exist in distributed settings (that's just a single node).
- CAP's "C" ≠ ACID's "C".
- It's per-operation, not per-system: many DBs offer tunable choices.

## PACELC (Abadi, 2010)
**If Partition → A or C; Else (normal operation) → Latency or Consistency.**
Even without partitions, strong consistency costs latency (coordination round trips).

| System | P: A/C | E: L/C |
|--------|--------|--------|
| DynamoDB, Cassandra, Riak | PA | EL |
| MongoDB | PC (majority) | EC |
| Spanner, CockroachDB, VoltDB, HBase | PC | EC |
| PNUTS (Yahoo) | PC | EL |

## Consistency models (strongest → weakest)
| Model | Guarantee | Example |
|-------|-----------|---------|
| **Strict / Linearizability** | Ops appear instantaneous at some point between invocation and response; everyone sees one global order consistent with real time | etcd, Spanner (external consistency), single-leader reads from leader |
| **Sequential consistency** | All nodes see the same order; respects each process's program order, not real time | |
| **Causal consistency** | Causally related ops seen in same order by all; concurrent ops may differ | COPS, MongoDB causal sessions |
| **Session guarantees** | Read-your-writes, monotonic reads, monotonic writes, writes-follow-reads | Per-client sticky approaches |
| **Bounded staleness** | Reads lag at most k versions or t seconds | Cosmos DB |
| **Eventual consistency** | If writes stop, all replicas converge eventually | DNS, Cassandra ONE, S3 (historically) |

Azure Cosmos DB exposes five levels: Strong, Bounded staleness, Session, Consistent prefix, Eventual.

### Linearizability vs serializability
- **Serializability** (isolation, about transactions): result equals *some* serial order of transactions.
- **Linearizability** (recency, about single objects): reads see the latest write in real-time order.
- **Strict serializability** = both (Spanner, FaunaDB, CockroachDB claims serializable + near-strict).

## Tunable consistency (Cassandra)
Per-query levels: `ONE`, `QUORUM`, `LOCAL_QUORUM`, `EACH_QUORUM`, `ALL`.
`QUORUM` reads + `QUORUM` writes → R + W > N → read sees latest acknowledged write.

## Choosing in practice
- Money, inventory counts, uniqueness constraints (usernames), locks → **strong**.
- Feeds, likes, view counts, recommendations, presence → **eventual**.
- User editing own profile → **read-your-writes** is often enough.
- Mix them: different data in the same system can use different models.

## 🎤 Interview tips & pitfalls
- Don't recite CAP — apply it: "During a partition between regions, should checkout fail or risk overselling? For inventory I'd prefer CP; for the product catalog AP."
- Mention PACELC to show you understand the everyday latency cost.

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. Why is "CA" not a real option?</b></summary>

"CA" would mean consistent and available with no partition tolerance, but in a distributed system you can't choose to have no partitions: networks *will* drop messages. The moment one happens you're forced to give up C or A. The only true CA system is a single node, which isn't distributed.

</details>

<details>
<summary><b>2. Explain linearizability vs serializability.</b></summary>

**Linearizability** is about single objects and real time: once a write completes, every later read sees it, as if there were one copy. **Serializability** is about multi-object transactions: the result equals *some* one-at-a-time order, not necessarily the real-time order. You can have either without the other; strict serializability gives both.

</details>

<details>
<summary><b>3. Give a feature where causal consistency is necessary but linearizability isn't.</b></summary>

Comments on a post: if Alice comments "Congrats!" in reply to Bob's "I got the job", nobody should ever see Alice's reply without Bob's message. That's causal order. It doesn't matter whether unrelated comments elsewhere appear in exact real-time order, so linearizability isn't needed.

</details>

---

[⬅️ Consistent Hashing](03-consistent-hashing.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Message Queues, Pub/Sub & Event Streaming ➡️](05-message-queues-streaming.md)

<!-- enriched:v1 -->
