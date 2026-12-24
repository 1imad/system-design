# 15 — Idempotency, Retries, Timeouts

> **⚡ In one sentence:** Networks lose responses, so clients retry. Retries are safe only if repeating an operation has the same effect as doing it once (idempotency), and they need timeouts, backoff and jitter so they don't become a self-inflicted attack.
>
> **🧩 Think of it like…** Pressing a lift button five times doesn't summon five lifts: it's idempotent. A cash machine that dispensed £50 every time you pressed "Withdraw" because the screen froze would not be.


## 🤔 Why it matters
Networks drop packets and services crash mid-request. A client often can't tell whether
a request failed or the response was lost. Safe retries require idempotency; retries
without discipline cause outages.

## Timeouts
- **Every** network call needs a timeout (connect timeout + request timeout). Default "infinite" timeouts cause thread/connection exhaustion.
- Set from the dependency's latency distribution (e.g., a bit above p99.9).
- **Deadline propagation**: pass the remaining time budget downstream (gRPC deadlines) so services don't keep working on requests the caller has given up on.

## Retries
Retry only **transient** errors (timeouts, 503, connection reset, 429 with Retry-After), never 400/401/403/404.

### Exponential backoff with jitter

<p align="center"><img src="../assets/retry-jitter.svg" alt="Animated: synchronized retry spikes without jitter versus smooth load with full jitter" width="100%"/></p>

<p align="center"><sub>🎬 synchronized retry spikes without jitter versus smooth load with full jitter</sub></p>

```
delay = min(cap, base * 2^attempt)
full jitter: sleep(random(0, delay))
```
Without jitter, synchronized clients retry in waves (thundering herd).

### Retry budgets and amplification
- In a 5-layer call chain where each layer retries 3×, a single failure can amplify to 3^5 = 243 requests. Retry at **one layer** (usually closest to the client or at the edge).
- **Retry budget**: retries limited to e.g. 10% of total requests (Finagle, Envoy).
- Combine with **circuit breakers** (advanced/09).

## Idempotency
An operation is idempotent if performing it multiple times has the same effect as once.
- Naturally idempotent: GET, PUT (set to value), DELETE, `SET balance = 100`.
- Not idempotent: POST create, `balance = balance + 10`, "send email".

### Idempotency keys (Stripe pattern)
```
POST /v1/charges
Idempotency-Key: 6f1c2a90-...
```
Server:
1. Look up key in `idempotency_keys` table (unique constraint).
2. If found & completed → return stored response.
3. If found & in progress → return 409 / wait.
4. If not found → insert (status=in_progress) **atomically**, process, store response, mark complete.
Keys expire after ~24h. Scope keys per client/account.

```sql
CREATE TABLE idempotency_keys (
  key TEXT, account_id BIGINT, request_hash TEXT,
  status TEXT, response JSONB, created_at TIMESTAMPTZ,
  PRIMARY KEY (account_id, key)
);
```
Also store a request hash to reject reuse of a key with different parameters.

### Other idempotency techniques
- **Natural unique constraints**: `UNIQUE(order_id)` on payments.
- **Conditional writes / optimistic concurrency**: `UPDATE ... WHERE version = 7`.
- **Dedup tables** for message consumers: store processed `message_id`s (within the same transaction as the side effect).
- **Upserts** instead of inserts.
- **Monotonic state machines**: only allow `PENDING → PAID`, ignore duplicate transitions.

## Exactly-once = at-least-once + idempotency
Messaging systems redeliver; consumers dedupe. The "exactly-once" effect is achieved end-to-end, not by the transport alone.

## Hedged requests
Send the same request to a second replica if the first hasn't answered by p95; use whichever returns first (Google's "The Tail at Scale"). Only for idempotent reads; cap the extra load.

## 🎤 Interview tips & pitfalls
- For any payment/order flow, mention idempotency keys.
- Pitfall: retrying non-idempotent operations at multiple layers.

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. Why is jitter necessary?</b></summary>

If 10,000 clients fail at the same moment and all wait exactly 1 s, 2 s, 4 s, they hit the recovering server in perfectly synchronized waves, knocking it over again. Randomizing each delay spreads the retries over the window, so the load arrives as a smooth trickle.

</details>

<details>
<summary><b>2. How does an idempotency key prevent a double charge when a response is lost?</b></summary>

The client sends `Idempotency-Key: abc` with the charge. The server records the key and, once done, stores the response. If the response is lost and the client retries with the *same key*, the server finds the record and returns the saved result instead of charging again. Exactly one charge, however many retries.

</details>

<details>
<summary><b>3. How do you dedupe Kafka messages in a consumer that writes to Postgres?</b></summary>

In one PostgreSQL transaction: `INSERT INTO processed_messages(message_id) VALUES ($1)` (with a unique constraint) plus the business write. If the insert conflicts, it's a duplicate: skip it and commit. Commit the Kafka offset after the DB commit. A crash in between just causes a redelivery, which the constraint absorbs.

</details>

---

[⬅️ Realtime Communication](14-realtime-communication.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [NoSQL Data Modeling ➡️](16-nosql-data-modeling.md)

<!-- enriched:v1 -->
