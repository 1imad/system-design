# 02 — Distributed Transactions

> **⚡ In one sentence:** When one business action spans several databases or services, you either make them all commit together (two-phase commit, slow and blocking), or run a chain of local steps with "undo" actions if something fails (sagas), plus an outbox so events are never lost.
>
> **🧩 Think of it like…** 2PC is a wedding: the officiant asks each person "do you?" and only declares it official when both say yes. A saga is booking a holiday yourself: book the flight, then the hotel; if the hotel is full, you cancel the flight.


## 🤔 Why it matters
Once data spans multiple databases, shards, or services, a single business operation
("transfer $100", "place order") may touch several of them. Keeping them consistent without
a single ACID transaction is one of the hardest problems in system design.

## The dual-write problem
```
db.save(order)          ✅
kafka.publish(event)    ❌ crash  → DB and downstream disagree forever
```
Any "write to A, then write to B" without coordination can leave A and B inconsistent.

## Two-Phase Commit (2PC)

<p align="center"><img src="../assets/two-phase-commit.svg" alt="Animated: 2PC prepare and vote phase, then commit, highlighting the blocking window" width="100%"/></p>

<p align="center"><sub>🎬 2PC prepare and vote phase, then commit, highlighting the blocking window</sub></p>

```
Coordinator                Participants
  ── PREPARE ──────────►  write to WAL, lock resources, vote YES/NO
  ◄── votes ────────────
  all YES → COMMIT ─────►  commit, release locks
  any NO  → ABORT  ─────►  roll back
```
- ✅ Atomicity across participants.
- ❌ **Blocking**: if the coordinator crashes after PREPARE, participants hold locks indefinitely ("in-doubt" transactions).
- ❌ Latency (2 round trips + forced log writes), throughput limited by locks, coordinator availability.
- Implementations: XA transactions, database-internal 2PC across shards (Spanner and CockroachDB make the coordinator fault-tolerant by running it over Paxos/Raft groups — removing the blocking problem).

## Three-Phase Commit (3PC)
Adds a pre-commit phase to avoid blocking under crash failures with bounded delays; breaks under network partitions → rarely used in practice.

## Sagas (Garcia-Molina & Salem, 1987)

<p align="center"><img src="../assets/saga.svg" alt="Animated: saga steps succeed until payment fails, then compensations undo earlier steps" width="100%"/></p>

<p align="center"><sub>🎬 saga steps succeed until payment fails, then compensations undo earlier steps</sub></p>

A long-running business transaction as a **sequence of local transactions**, each with a **compensating transaction** that semantically undoes it.
```
T1 Create order (PENDING)   ↔ C1 Cancel order
T2 Reserve inventory        ↔ C2 Release inventory
T3 Charge payment           ↔ C3 Refund payment
T4 Approve order
Failure at T3 → run C2, C1
```
**Coordination styles**
| | Choreography | Orchestration |
|---|--------------|---------------|
| How | Services emit and react to events | A saga orchestrator tells each service what to do |
| Pros | Decentralized, loose coupling | Clear flow, easier to reason about, central monitoring |
| Cons | Hard to follow, cyclic dependencies | Orchestrator is extra component (must be durable) |
| Tools | Kafka events | Temporal, Cadence, AWS Step Functions, Camunda, Netflix Conductor |

**Saga concerns**
- No isolation: other transactions see intermediate states → countermeasures: semantic locks (status=PENDING), commutative updates, re-reading values, version files.
- Compensations must be idempotent and retryable; some actions can't be undone (email sent) → order steps so irreversible ones come last ("pivot transaction").
- Each step needs reliable messaging (outbox).

## Transactional Outbox
Solve dual writes by writing the event **in the same local DB transaction** as the state change:
```sql
BEGIN;
  INSERT INTO orders (...);
  INSERT INTO outbox (id, aggregate_id, type, payload) VALUES (...);
COMMIT;
```
A relay publishes outbox rows to the broker:
- **Polling publisher**: poll the outbox table, publish, mark sent.
- **Log tailing / CDC**: Debezium reads the DB's WAL/binlog → Kafka (lower latency, no polling load).
Delivery is at-least-once → consumers must be idempotent (**inbox pattern**: store processed message IDs in the consumer's DB in the same transaction as its effect).

## TCC (Try-Confirm/Cancel)
Each participant exposes Try (reserve resources tentatively), Confirm, Cancel. Like 2PC at the business level with explicit reservations and timeouts (common in payments/fintech in Asia).

## Deterministic databases (Calvin, FaunaDB)
Agree on the order of transactions first (via consensus), then execute deterministically on all replicas — avoids 2PC aborts due to nondeterminism.

## Choosing
| Situation | Approach |
|-----------|----------|
| Single DB | Use local ACID transactions — always prefer this |
| Sharded DB with built-in distributed transactions | Let the DB do it (Spanner, CockroachDB, Vitess 2PC, DynamoDB TransactWriteItems) |
| Microservices, long-running business flow | Saga + outbox + idempotent consumers |
| DB + message broker | Outbox / CDC |
| Need reservation semantics | TCC |

**Best advice**: design service boundaries so most transactions stay within one service/shard.

## 🎤 Interview tips
- When a flow spans services, say "saga with orchestration, outbox for reliable events, idempotent steps, compensations".
- Explain why 2PC blocks.

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. Why does a coordinator crash block 2PC participants?</b></summary>

After voting YES, a participant has promised it *can* commit and must hold its locks until told the outcome. It may not decide on its own, because others may have already committed or aborted. If the coordinator dies before sending the decision, participants can only wait, with locks held, until it recovers. Real systems fix this by replicating the coordinator's state (consensus), as Spanner does.

</details>

<details>
<summary><b>2. Design compensations for a travel booking saga (flight, hotel, car).</b></summary>

Steps: T1 book flight → T2 book hotel → T3 rent car → T4 charge customer. Compensations: C1 cancel the flight (refund the fare), C2 cancel the hotel reservation, C3 cancel the car rental. If T3 fails, run C2 then C1. Put the irreversible step (the charge) last, and make every compensation idempotent.

</details>

<details>
<summary><b>3. How does the outbox pattern guarantee the event is eventually published?</b></summary>

The event row is written in the **same local transaction** as the business change, so either both exist or neither does. A relay (a poller or CDC reading the WAL) keeps trying to publish unsent outbox rows until the broker acknowledges, and marks them sent. Crashes only cause re-sends, which idempotent consumers absorb, so the event is eventually published at least once.

</details>

---

[⬅️ Distributed Consensus](01-distributed-consensus.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Time, Clocks & Ordering ➡️](03-time-clocks-ordering.md)

<!-- enriched:v1 -->
