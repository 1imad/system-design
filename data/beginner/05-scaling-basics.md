# 05 — Scaling Basics

> **⚡ In one sentence:** When traffic grows you either buy a bigger machine (vertical) or add more machines (horizontal). Horizontal scaling is what takes you to millions of users, but it only works if servers are stateless.
>
> **🧩 Think of it like…** Vertical scaling is replacing your car with a bus: simple, but there's a biggest bus. Horizontal scaling is running a fleet of cars, with no limit, but now you need a dispatcher, which is the load balancer.

<p align="center"><img src="../assets/scaling.svg" alt="Animated: one server growing bigger versus more servers being added behind a load balancer" width="100%"/></p>

<p align="center"><sub>🎬 one server growing bigger versus more servers being added behind a load balancer</sub></p>


## 🤔 Why it matters
Load grows. Scaling is how you keep latency and availability acceptable as it does.

## Vertical scaling (scale up)
Add more CPU, RAM, disk to one machine.
- ✅ Simple, no code changes, no distributed-systems complexity.
- ❌ Hard ceiling (largest machine), expensive at the high end, single point of failure, downtime to upgrade.

## Horizontal scaling (scale out)
Add more machines and spread load.
- ✅ Near-unlimited capacity, fault tolerance, commodity hardware.
- ❌ Requires load balancing, stateless design, distributed data, more operational complexity.

```
Vertical:   [ small ] → [ BIG ]
Horizontal: [ s ] → [ s ][ s ][ s ][ s ]
```

## Stateless vs stateful services
- **Stateless**: server keeps no client-specific data between requests. Any server can handle any request → trivially horizontally scalable.
- **Stateful**: server holds session/data (e.g., an in-memory shopping cart). Requires sticky sessions or state replication.

**Make app servers stateless** by moving state to:
- A shared session store (Redis)
- Client-side tokens (JWT, signed cookies)
- The database

## A typical scaling journey
1. **Single server**: app + DB on one box.
2. **Separate DB** from app server.
3. **Add load balancer** + multiple stateless app servers.
4. **Add cache** (Redis) for hot reads.
5. **Add CDN** for static assets.
6. **DB read replicas** for read-heavy load.
7. **Message queue + workers** for async/slow tasks (emails, image processing).
8. **Shard the database** when write volume or data size exceeds one primary.
9. **Split into services** by domain as teams and complexity grow.
10. **Multiple data centers / regions** for latency and disaster recovery.

## Autoscaling
- Automatically add/remove instances based on metrics (CPU, request rate, queue depth).
- **Reactive** (threshold based) vs **predictive/scheduled** (known daily peaks).
- Needs: fast startup (containers, warm pools), stateless instances, health checks, cooldown periods to avoid flapping.

## Async processing
Not everything must happen during the request:
```
User → API → (write to DB, enqueue job) → 202 Accepted
                         Queue → Worker → send email / resize image / update search index
```
Benefits: lower user-facing latency, smooths traffic spikes, isolates failures.

## Read-heavy vs write-heavy
| Read-heavy (e.g., 100:1) | Write-heavy |
|--------------------------|-------------|
| Caching, CDNs, read replicas, denormalization | Sharding, write-optimized stores (LSM: Cassandra), batching, queues |

## 🎤 Interview tips & pitfalls
- State the read:write ratio early — it shapes the design.
- "Start simple, then scale" — show the evolution rather than jumping to 50 microservices.
- Pitfall: sticky sessions as the default solution — they hurt even load distribution and failover.

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. Why is a stateless app tier easier to autoscale?</b></summary>

If no server holds user-specific state, any server can handle any request. New instances can join immediately, and terminated instances lose nothing, so the autoscaler can add and remove machines freely without migrating sessions or draining users.

</details>

<details>
<summary><b>2. At what point would you introduce a message queue?</b></summary>

As soon as part of a request is slow, spiky, or retryable and the user doesn't need to wait for it: sending emails, resizing images, generating reports, updating search indexes, calling flaky third-party APIs. Also when traffic bursts exceed what downstream systems can absorb.

</details>

<details>
<summary><b>3. List three ways to remove session state from app servers.</b></summary>

1) Keep sessions in a shared store like Redis. 2) Use signed or encrypted client tokens (JWT, signed cookies) that carry the state. 3) Store state in the database. Bonus: push large files to object storage instead of local disk.

</details>

---

[⬅️ Database Fundamentals](04-databases-fundamentals.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Load Balancing ➡️](06-load-balancing.md)

<!-- enriched:v1 -->
