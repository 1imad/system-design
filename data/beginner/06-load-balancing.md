# 06 — Load Balancing

> **⚡ In one sentence:** A load balancer is the traffic cop in front of your servers. It spreads requests across them, checks their health, and quietly routes around any that fail.
>
> **🧩 Think of it like…** The host at a busy restaurant seats each new group at the next free table and stops seating people in a section whose waiter just went home sick.

<p align="center"><img src="../assets/load-balancer.svg" alt="Animated: round-robin requests across three servers; a failed server is skipped" width="100%"/></p>

<p align="center"><sub>🎬 round-robin requests across three servers; a failed server is skipped</sub></p>


## 🤔 Why it matters
A load balancer (LB) spreads traffic across servers so no single server is overwhelmed,
and routes around failed servers. It's the front door of almost every scalable system.

## Where load balancers sit
```
Clients → [DNS LB] → [L4/L7 LB] → web tier → [internal LB] → service tier → [DB proxy] → DB
```
LBs appear between every tier, not just at the edge.

## L4 vs L7
| | Layer 4 (Transport) | Layer 7 (Application) |
|---|--------------------|----------------------|
| Sees | IP, port, TCP/UDP | HTTP method, path, headers, cookies |
| Speed | Very fast, low overhead | More CPU (parses requests) |
| Features | Simple forwarding / NAT | Path routing (`/api` → A, `/img` → B), TLS termination, header rewriting, auth, compression, caching |
| Examples | AWS NLB, LVS, Maglev | Nginx, HAProxy, Envoy, AWS ALB, Traefik |

## Load balancing algorithms
| Algorithm | How | Good for |
|-----------|-----|----------|
| **Round robin** | Rotate through servers | Equal servers, similar requests |
| **Weighted round robin** | Bigger servers get more | Heterogeneous hardware |
| **Least connections** | Send to server with fewest active connections | Long-lived/variable requests |
| **Least response time** | Fastest + fewest connections | Latency-sensitive |
| **IP hash / consistent hash** | Hash(client IP or key) → server | Session affinity, cache locality |
| **Random / Power of two choices** | Pick 2 random, choose the less loaded | Large fleets, avoids herding — excellent default |
| **Resource-based** | Agents report CPU/mem | Heterogeneous workloads |

## Health checks
- **Active**: LB pings `/health` periodically; removes failing servers.
- **Passive**: LB observes real traffic errors/timeouts.
- Distinguish **liveness** (process is up) from **readiness** (ready to serve: DB connected, warmed up).
- Avoid deep health checks that cascade (if DB is slow, every server reports unhealthy → total outage).

## Session persistence (sticky sessions)
Route a user to the same server (via cookie or IP hash). Simple but causes uneven load and loses sessions when a server dies. Prefer stateless servers.

## High availability of the LB itself
The LB can't be a single point of failure:
- **Active-passive** pair with a floating/virtual IP (keepalived/VRRP).
- **Active-active** behind DNS or anycast.
- Managed cloud LBs are distributed internally.

## Global load balancing
- **GeoDNS**: return the IP of the nearest region.
- **Anycast**: same IP announced from many PoPs; BGP routes to nearest.
- **GSLB**: health-aware cross-region routing and failover.

## Other LB features
- TLS termination / SSL offload
- Connection draining (let in-flight requests finish before removing a server)
- Rate limiting, WAF, DDoS protection
- Retries and circuit breaking (in proxies like Envoy)
- Blue/green and canary routing by weight

## Client-side load balancing
The client (or a sidecar) gets the list of servers from service discovery and picks one itself (gRPC, Netflix Ribbon, service meshes). Removes a network hop and a central bottleneck.

## 🎤 Interview tips & pitfalls
- Mention LB + health checks whenever you have more than one server.
- Know "power of two choices" — a strong signal of depth.
- Pitfall: forgetting the LB is also a SPOF.

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. When would you choose least-connections over round robin?</b></summary>

When requests vary a lot in duration (file uploads, WebSockets, report generation). Round robin would keep sending work to a server stuck on long jobs; least-connections sends new work to whoever is least busy right now.

</details>

<details>
<summary><b>2. Why can deep health checks cause a cascading outage?</b></summary>

If `/health` also checks a shared dependency like the database, then one slow database makes **every** app server report unhealthy at once. The load balancer removes them all, leaving zero capacity: a full outage caused by the health check itself. Keep liveness checks shallow, and fail open if too many instances look unhealthy.

</details>

<details>
<summary><b>3. How does an L7 LB route <code>/videos/*</code> to a different backend?</b></summary>

An L7 load balancer parses the HTTP request, so you configure a rule like `path_prefix /videos/ → video-service pool`. Envoy, Nginx `location /videos/`, and AWS ALB listener rules all match on path, host, or headers before choosing the backend pool.

</details>

---

[⬅️ Scaling Basics](05-scaling-basics.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Caching Basics ➡️](07-caching-basics.md)

<!-- enriched:v1 -->
