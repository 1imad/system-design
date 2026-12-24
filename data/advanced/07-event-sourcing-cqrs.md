# 07 — Event Sourcing & CQRS

> **⚡ In one sentence:** Event sourcing stores every change as an immutable event and rebuilds current state by replaying them, which gives you a full history for free. CQRS separates the write model from read-optimised views built from those events.
>
> **🧩 Think of it like…** Your bank statement: the bank doesn't just store "balance = $120", it stores every deposit and withdrawal. The balance is just the sum, and you can always see what it was on any past date.

<p align="center"><img src="../assets/event-sourcing.svg" alt="Animated: events appended to a log while the current balance is recomputed" width="100%"/></p>

<p align="center"><sub>🎬 events appended to a log while the current balance is recomputed</sub></p>


## Event sourcing
Instead of storing current state, store the **immutable sequence of events** that led to it.
Current state = fold(events).
```
Account 42 events:
  AccountOpened(owner=Ann)
  MoneyDeposited(100)
  MoneyWithdrawn(30)
  MoneyDeposited(50)
→ balance = 120
```
**Benefits**
- Complete audit trail (finance, healthcare, compliance).
- Temporal queries ("what was the state on Dec 1?"), debugging by replay.
- New read models can be built later by replaying history.
- Natural fit with event-driven architectures.

**Costs**
- Complexity; unfamiliar to most teams.
- **Event schema evolution** (upcasting old events, versioned event types).
- Rebuilding state from long histories → **snapshots** (state at version N + events after N).
- Querying current state requires projections.
- GDPR "right to be forgotten" vs immutable log → crypto-shredding (encrypt per-user data, delete the key).
- Eventual consistency between write side and read models.

## Event store requirements
- Append-only per stream (aggregate) with **optimistic concurrency**: `append(stream_id, events, expected_version)` fails if version changed.
- Ordered reads per stream; global ordered subscription for projections.
- Tools: EventStoreDB, Axon, Marten (Postgres), Kafka (as log, but lacks per-stream optimistic concurrency natively), DynamoDB/Postgres custom tables.
```sql
CREATE TABLE events (
  stream_id   UUID,
  version     BIGINT,
  type        TEXT,
  payload     JSONB,
  metadata    JSONB,
  recorded_at TIMESTAMPTZ DEFAULT now(),
  global_seq  BIGSERIAL,
  PRIMARY KEY (stream_id, version)
);
```

## Aggregates (DDD)
- Consistency boundary: one aggregate = one transaction = one event stream.
- Commands are validated against current aggregate state → produce events.
```
handle(WithdrawMoney(30)):
   state = replay(events)            # or load snapshot + tail
   if state.balance < 30: reject
   emit MoneyWithdrawn(30) with expected_version = state.version
```

## CQRS (Command Query Responsibility Segregation)
Separate the **write model** (commands, validation, invariants) from **read models** (queries, optimized views).
```
Commands → Write model (normalized / event store) ──events──► Projectors
                                                               ├─► Read DB 1 (SQL for reporting)
                                                               ├─► Read DB 2 (Elasticsearch for search)
                                                               └─► Read DB 3 (Redis for dashboards)
Queries  → Read models
```
- Read and write sides scale independently, each uses the best storage.
- CQRS doesn't require event sourcing (can be driven by CDC), but they pair well.
- Read-your-writes: return the new version to the client and have queries wait until projection catches up, or update UI optimistically.

## Projections
- Idempotent handlers tracking their position (checkpoint) in the event stream.
- Rebuild by resetting position to 0 into a new table, then swap.

## When to use
✅ Domains with rich behavior and audit needs (banking, trading, logistics, booking), collaborative domains, systems needing many different read views.
❌ Simple CRUD apps — overkill.

## Related patterns
- **Event-carried state transfer** vs **event notification**.
- **Outbox** for publishing events reliably from non-event-sourced services.
- **Process managers / sagas** react to events and issue commands.

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. How do snapshots speed up aggregate loading?</b></summary>

Instead of replaying 50,000 events every time, you periodically save the computed state at version N. Loading the aggregate then means "load snapshot N + replay only the events after N", which is a handful of events.

</details>

<details>
<summary><b>2. How does optimistic concurrency work in an event store?</b></summary>

When appending, the writer says "I expect this stream to be at version 41". The store appends atomically only if the current version *is* 41, otherwise it rejects with a conflict. The writer then reloads the events, re-validates the command and retries. This prevents two concurrent commands from both acting on stale state.

</details>

<details>
<summary><b>3. How can you comply with data deletion requests in an immutable event log?</b></summary>

**Crypto-shredding:** encrypt each user's personal data in events with a per-user key stored separately. To "forget" the user, delete their key, and the events remain but are unreadable. Alternatives are keeping PII out of events (store references to a deletable store) or rewriting streams during maintenance.

</details>

---

[⬅️ Stream Processing](06-stream-processing.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Multi-Region & Geo-Distributed Design ➡️](08-multi-region-design.md)

<!-- enriched:v1 -->
