# 12 — Availability & Reliability Basics

> **⚡ In one sentence:** Everything fails eventually, so you design for it: remove single points of failure, keep redundant copies, fail over quickly, and keep backups you've actually tested.
>
> **🧩 Think of it like…** A plane has two engines, so losing one isn't a crash. A plane with two engines where *both* must work would be twice as likely to crash as a single-engine plane. How you wire redundancy matters.


## 🤔 Why it matters
Hardware fails, software has bugs, networks partition, humans misconfigure things.
Designing for failure is the default, not the exception.

## Definitions
- **Availability** = uptime / (uptime + downtime). Measured in "nines" (see estimation file).
- **Reliability** = probability the system performs correctly over a period.
- **Fault** = a component deviating from spec. **Failure** = the whole system stops providing service. Goal: **fault tolerance** — prevent faults from becoming failures.
- **MTBF** (mean time between failures), **MTTR** (mean time to recovery). Availability ≈ MTBF / (MTBF + MTTR). Reducing MTTR is often easier than raising MTBF.
- **RPO** (Recovery Point Objective): how much data loss is acceptable (e.g., 5 minutes).
- **RTO** (Recovery Time Objective): how long to restore service (e.g., 1 hour).

## Availability math

<p align="center"><img src="../assets/availability-series-parallel.svg" alt="Animated: a chain fails when one part crashes, while a redundant pair keeps serving" width="100%"/></p>

<p align="center"><sub>🎬 a chain fails when one part crashes, while a redundant pair keeps serving</sub></p>

**In series** (both must work): A_total = A1 × A2
- Two 99.9% components in series → 99.8%.

**In parallel** (either works): A_total = 1 − (1 − A1) × (1 − A2)
- Two 99.9% components in parallel → 99.9999%.

Lesson: every serial dependency lowers availability; redundancy raises it.

## Single point of failure (SPOF)
Any component whose failure takes the whole system down. Find them by asking "what if this box dies?" for each component: LB, DB primary, DNS provider, config service, a single AZ, a single region, a single engineer's knowledge.

## Redundancy & failover
| Pattern | Description | Trade-off |
|---------|-------------|-----------|
| **Active-passive** (hot/warm/cold standby) | Standby takes over via heartbeat failure detection | Simple; standby capacity idle; failover delay |
| **Active-active** | All nodes serve traffic | Better utilization; harder consistency; each must handle failover load |

- **Hot standby**: running and synced; seconds to fail over.
- **Warm standby**: running, partially synced/scaled down.
- **Cold standby**: provisioned on demand from backups; hours.

## Failure domains
Server → rack → availability zone (AZ) → region → cloud provider. Spread replicas across AZs at minimum; across regions for disaster recovery.

## Replication (preview)
Keep copies of data on multiple machines. Synchronous = safer, slower; asynchronous = faster, risk of data loss on failover. (Details in intermediate/01.)

## Backups
- Backups ≠ replication: replication copies mistakes (e.g., `DROP TABLE`) instantly.
- Follow **3-2-1**: 3 copies, 2 media types, 1 offsite.
- Point-in-time recovery (PITR) via WAL archiving.
- **Test restores regularly** — an untested backup is not a backup.

## Graceful degradation
Keep core features working when parts fail:
- Recommendation service down → show popular items.
- Search down → show browse categories.
- Serve stale cache rather than an error.

## Common failure causes
- Deployments/config changes (the #1 cause of outages)
- Capacity exhaustion (disk full, connection pool exhaustion)
- Dependency failures, cascading failures, retry storms
- Certificate expiry, DNS issues, clock problems
- Human error

## 🎤 Interview tips & pitfalls
- Walk through each component and say how it survives failure.
- Pitfall: claiming "five nines" without multi-region redundancy.

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. What is the availability of three 99.9% services called in series?</b></summary>

0.999 × 0.999 × 0.999 ≈ **0.997 (99.7%)**, about 26 hours of downtime a year instead of the 8.8 hours a single component would have.

</details>

<details>
<summary><b>2. Why isn't replication a substitute for backups?</b></summary>

Replication copies every change, including mistakes, within milliseconds. A bad migration, a `DROP TABLE`, ransomware or an application bug that corrupts rows is instantly replicated everywhere. Backups (ideally point-in-time) let you go back to *before* the mistake.

</details>

<details>
<summary><b>3. Explain RPO vs RTO with an example.</b></summary>

An online shop sets **RPO = 5 minutes** (losing at most the last 5 minutes of orders is tolerable, so WAL is shipped every minute) and **RTO = 30 minutes** (the shop must be back within half an hour, so a warm standby is kept ready). RPO is about data loss; RTO is about downtime.

</details>

---

[⬅️ Back-of-the-Envelope Estimation](11-back-of-envelope-estimation.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Glossary (A–Z) ➡️](13-glossary.md)

<!-- enriched:v1 -->
