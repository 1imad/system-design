# Case Study — Ticket / Hotel Booking (Ticketmaster / Booking.com)

> **🎯 The challenge in one line:** Sell scarce seats without ever double-booking. Use conditional updates or holds with expiry in the database, and absorb on-sale stampedes with a virtual waiting room.

## 🗺️ Architecture at a glance

```mermaid
flowchart LR
  U["🎟️ Fans"] --> WR["⏳ Virtual waiting room"] --> GW["API gateway"]
  GW --> CAT["Catalog / search<br/>(cached)"]
  GW --> BK["Booking service"]
  BK --> H[("⚡ Redis seat holds<br/>TTL 10 min")]
  BK --> INV[("🗄️ Inventory DB<br/>conditional UPDATE")]
  BK --> PAY["Payment service"]
  BK -. "outbox" .-> K["Kafka"] -.-> TIX["Tickets / email"]
```

<p align="center"><img src="../../assets/seat-race.svg" alt="Animated: two users try to hold the same seat; the conditional update lets only one win" width="100%"/></p>

<p align="center"><sub>🎬 two users try to hold the same seat; the conditional update lets only one win</sub></p>


## 1. Requirements
**Functional**: browse events/venues, view seat map availability, hold seats temporarily during checkout, purchase, cancel; (hotels: room-type inventory per date).
**Non-functional**: **no double booking** (strong consistency for inventory), handle massive spikes for popular on-sales (millions of users for one concert), fairness, availability for browsing.

## 2. The core problem: concurrency on scarce inventory
Two users clicking the same seat at the same moment must not both get it.

### Options
| Approach | How | Notes |
|----------|-----|-------|
| Pessimistic lock | `SELECT ... FOR UPDATE` on seat rows in a transaction | Simple; contention under load |
| Optimistic concurrency | `UPDATE seats SET status='HELD', hold_id=?, version=version+1 WHERE id=? AND status='AVAILABLE' AND version=?` — check rows affected | Scales well; losers retry/pick another seat |
| Unique constraint | `INSERT INTO bookings(event_id, seat_id)` with UNIQUE(event_id, seat_id) | DB enforces |
| Distributed lock / Redis hold | `SET seat:{event}:{seat} hold_id NX PX 600000` | Fast holds with TTL; final commit still in DB |
| Counter inventory (hotels / GA tickets) | `UPDATE inventory SET reserved = reserved + 1 WHERE room_type=? AND date=? AND reserved < total` | Atomic conditional decrement |

## 3. Seat holds with expiry
```
AVAILABLE ──hold (10 min TTL)──► HELD ──payment ok──► SOLD
                                   └──timeout / cancel──► AVAILABLE
```
- Hold record with `expires_at`; a sweeper releases expired holds (or lazy check + Redis TTL).
- Payment uses an idempotency key; on payment success, transition HELD→SOLD conditionally (hold must still be valid and owned by this user).

## 4. Architecture
```
Clients → CDN (static event pages, seat map images)
        → Virtual waiting room (queue) for hot on-sales
        → API GW → Event/catalog service (read-heavy, cached, Elasticsearch for search)
                 → Booking service → Inventory DB (Postgres, sharded by event_id)
                 → Redis (holds, seat availability bitmap cache)
                 → Payment service (Stripe/PSP) → Kafka (booking events) → email/tickets/analytics
```

## 5. Handling the on-sale spike
- **Virtual waiting room**: users get a queue position (randomized at start for fairness), admitted in batches at a rate the booking system can handle (token-based admission).
- Bot protection: CAPTCHA, verified fan programs, rate limits per account/device.
- Seat-map availability served from cache (slightly stale) — the authoritative check happens at hold time.
- Shard by event so one hot event doesn't affect others; for one massive event, partition by section.

## 6. Hotel reservations specifics
- Inventory table `(hotel_id, room_type_id, date, total, reserved)`; booking multiple nights = conditional updates on several rows in one transaction.
- Overbooking policies (allow reserved up to 110% of total).
- Reservation idempotency to avoid duplicates from double-clicks.

## 7. ⚖️ Trade-offs
Strong consistency for inventory vs eventual for browsing; hold duration (conversion vs inventory lockup); fairness vs throughput in waiting rooms.

---

[⬅️ All case studies](README.md) &nbsp;·&nbsp; [🏠 Index](../../README.md)

<!-- enriched:v1 -->
