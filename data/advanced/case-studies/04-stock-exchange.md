# Case Study — Stock Exchange / Matching Engine

> **🎯 The challenge in one line:** Match buy and sell orders in microseconds, fairly and deterministically. Sequence every input into one log, run a single-threaded in-memory matching engine per symbol, and keep hot standbys replaying the same log.

## 🗺️ Architecture at a glance

```mermaid
flowchart LR
  BR["Brokers (FIX)"] --> GW["Gateways"] --> RISK["Pre-trade risk"]
  RISK --> SEQ["🔢 Sequencer<br/>global order + journal"]
  SEQ --> ME["⚙️ Matching engine<br/>single-threaded, in-memory"]
  SEQ --> HS["Hot standby engine<br/>(replays same log)"]
  ME --> OUT["Executions + trades"] --> MD["📡 Market data (multicast)"]
  OUT --> POST["Clearing / settlement"]
```

<p align="center"><img src="../../assets/order-book.svg" alt="Animated: a buy order crosses the spread and matches the cheapest asks first" width="100%"/></p>

<p align="center"><sub>🎬 a buy order crosses the spread and matches the cheapest asks first</sub></p>


## 1. Requirements
**Functional**: place limit/market orders, cancel orders, match buy & sell orders, publish market data (order book, trades), risk checks, settlement reporting.
**Non-functional**: ultra-low latency (µs–low ms), deterministic and fair ordering (FIFO), extreme correctness, high availability with fast failover, full audit trail.

## 2. Scale
Millions of orders/day per symbol set; peak bursts 100k+ orders/s; latency targets: tens of µs within the matching engine.

## 3. Architecture
```
Brokers/clients → Gateway (FIX / binary protocol) → Pre-trade risk checks (credit limits, fat-finger)
              → Sequencer (assigns global sequence numbers, writes to replicated event log)
              → Matching engine (single-threaded per symbol shard, in-memory order book)
              → Output events (execution reports, trades) → Sequencer log
              → Market data publisher (multicast / feeds) & Drop copies
              → Post-trade: clearing, settlement, reporting (async)
```

## 4. Order book data structure
- Per symbol: **bids** (descending price) and **asks** (ascending price); each price level holds a FIFO queue of orders.
- Price levels: sorted map / array indexed by tick price (fast for bounded ranges); orders in doubly linked lists; hash map `order_id → node` for O(1) cancel.
- Matching: incoming buy matches lowest ask while price crosses; **price-time priority**.

## 5. Determinism & the sequencer pattern
- All inputs are sequenced into a single ordered log → matching engine is a **deterministic state machine** → replicas replaying the same log reach the same state (hot standby).
- Single-threaded engine avoids locks; LMAX Disruptor (ring buffer) for inter-thread handoff; CPU pinning, busy-spinning, kernel bypass networking (DPDK, Solarflare OpenOnload), no GC pauses (or careful JVM tuning / C++/Rust).
- Persist the event log (journaling) before acknowledging; replicate to standby engines (in-memory replication with ack).

## 6. Fault tolerance
- Primary + hot standby(s) consuming the same sequenced stream; failover in ms by switching sequencer output consumer.
- Snapshot order book periodically + replay log for recovery.
- Gateways and market data are horizontally scaled; matching is sharded by symbol.

## 7. Market data
- Incremental updates (add/modify/delete level) + periodic snapshots; UDP multicast for fairness and speed; sequence numbers with gap recovery via retransmission service.

## 8. Fairness & regulation
- Equal-length cables / latency equalization in colocation; speed bumps (IEX).
- Audit: every event persisted with timestamps (clock sync via PTP to µs).
- Circuit breakers / trading halts on volatility.

## 9. ⚖️ Trade-offs
Single-threaded determinism (simple, fast, scales by sharding symbols) vs multi-threaded (complex locking); in-memory state (speed) with durable sequenced log (recovery).

---

[⬅️ All case studies](README.md) &nbsp;·&nbsp; [🏠 Index](../../README.md)

<!-- enriched:v1 -->
