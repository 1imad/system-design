# Case Study — Payment System (Stripe-like / e-commerce payments)

> **🎯 The challenge in one line:** Move money correctly above all else: an explicit payment state machine, idempotency keys at every hop, an append-only double-entry ledger, and daily reconciliation against the bank's records as the final safety net.

## 🗺️ Architecture at a glance

```mermaid
stateDiagram-v2
  [*] --> CREATED
  CREATED --> AUTHORIZING: risk check passed
  CREATED --> REJECTED: fraud
  AUTHORIZING --> AUTHORIZED: PSP approves
  AUTHORIZING --> FAILED: declined
  AUTHORIZING --> UNKNOWN: timeout
  UNKNOWN --> AUTHORIZED: webhook / query
  UNKNOWN --> FAILED
  AUTHORIZED --> CAPTURED: capture
  AUTHORIZED --> VOIDED: cancel
  CAPTURED --> REFUNDED: refund
  CAPTURED --> [*]
```


## 1. Requirements
**Functional**: accept payments (cards, wallets), refunds, payouts to merchants, multi-currency, payment status, webhooks to merchants, reconciliation with banks/PSPs.
**Non-functional**: **correctness above all** (never double charge, never lose money), auditability, strong consistency for balances, high availability, security & compliance (PCI-DSS), idempotency everywhere.

## 2. Estimation
1M transactions/day ≈ 12 TPS avg, peaks 100s–1,000s TPS (Black Friday). Throughput is modest; correctness and reliability dominate.

## 3. High-level architecture
```
Client / Merchant → API GW → Payment Service ──► Payment DB (orders, payment intents, attempts; Postgres)
                                │   (idempotency keys)
                                ├─► Risk / fraud service (ML scoring, rules)
                                ├─► Tokenization vault (PCI scope isolated) ─► card tokens
                                ├─► PSP / acquirer adapters (Adyen, Stripe, bank APIs) ← webhooks
                                ├─► Ledger service (double-entry, append-only)
                                └─► Outbox → Kafka → notifications, merchant webhooks, analytics
Reconciliation jobs: compare ledger vs PSP settlement files daily → discrepancies queue
Payout service: scheduled merchant payouts from ledger balances
```

## 4. Payment state machine
```
CREATED → (risk check) → AUTHORIZING → AUTHORIZED → CAPTURING → CAPTURED (SUCCEEDED)
               │                │             │
               ▼                ▼             ▼
           REJECTED          FAILED        FAILED / VOIDED
CAPTURED → REFUND_PENDING → REFUNDED
```
- Transitions are conditional updates (`UPDATE ... WHERE id=? AND status='AUTHORIZING'`), each recorded as an event.
- Unknown outcomes (PSP timeout) → status `UNKNOWN` → query PSP / wait for webhook / reconciliation; **never blindly retry a charge** without the PSP's idempotency key.

## 5. Idempotency (end to end)
- Client → us: `Idempotency-Key` header; stored with request hash & response.
- Us → PSP: pass a deterministic idempotency key per attempt (e.g., `payment_attempt_id`).
- Webhooks from PSP: dedupe by PSP event ID.
- Consumers: inbox table of processed message IDs.

## 6. Double-entry ledger
Every money movement = balanced journal entry (debits = credits), immutable, append-only.
```
entries(id, txn_id, account_id, direction DEBIT/CREDIT, amount_minor, currency, created_at)
Charge $100, fee $3:
  DEBIT  customer_funding   100.00
  CREDIT merchant_balance    97.00
  CREDIT platform_revenue     3.00
```
- Balances derived from entries (cached/materialized with versioning).
- Corrections via reversing entries, never edits.
- Use integer minor units (cents) or decimals — **never floats**.
- Strong consistency: single-region primary, serializable transactions per account; shard by account if needed.

## 7. Reconciliation
- Daily settlement files from PSPs/banks vs internal ledger → match by reference IDs and amounts.
- Mismatches → automated fixes or manual review queue. This is the ultimate safety net for distributed inconsistencies.

## 8. Security & compliance
- Card data never touches main systems: client-side tokenization (hosted fields / SDK) → token stored; PCI scope limited to vault.
- Encryption at rest with HSM-backed keys; strict access controls; audit logs.
- 3-D Secure / SCA (PSD2) flows.
- Fraud: velocity checks, device fingerprinting, ML risk scores, manual review queues.

## 9. Reliability
- Synchronous path minimal: authorize + persist; everything else async through outbox.
- Retries with backoff for PSP calls; circuit breakers; fallback PSP routing (smart routing to maximize auth rates).
- Multi-AZ DB with synchronous replication (RPO = 0).
- Sagas for multi-step flows (order → payment → inventory) with compensations (refund/void).

## 10. ⚖️ Trade-offs
Strong consistency (lower availability during partitions) is chosen for ledger; eventual consistency acceptable for analytics/notifications. Build vs buy PSP; single vs multi-PSP complexity.

---

[⬅️ All case studies](README.md) &nbsp;·&nbsp; [🏠 Index](../../README.md)

<!-- enriched:v1 -->
