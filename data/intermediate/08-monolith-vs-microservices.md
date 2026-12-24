# 08 — Monolith vs Microservices

> **⚡ In one sentence:** A monolith is one deployable app; microservices split it into small independently deployed services. Microservices let big teams move independently, but cost you networking, distributed data and operational complexity. Start with a modular monolith.
>
> **🧩 Think of it like…** A monolith is one big kitchen where every cook shares the same fridge and stove. Microservices are a food court: each stall runs its own kitchen and menu and can renovate without closing the others, but now they need delivery runners between stalls.


## 🤔 Why it matters
Architecture shapes how teams work (Conway's law: systems mirror the communication
structure of the organization) and how a system scales, fails, and evolves.

## Architectural styles
| Style | Description |
|-------|-------------|
| **Monolith** | Single deployable unit; one codebase, usually one DB |
| **Modular monolith** | Monolith with strictly enforced internal module boundaries |
| **SOA** | Coarse services, often an enterprise service bus (ESB) |
| **Microservices** | Small, independently deployable services, each owning its data |
| **Serverless / FaaS** | Functions triggered by events (Lambda), fully managed scaling |
| **Event-driven** | Services communicate primarily via events |

## ⚖️ Trade-offs

```mermaid
flowchart LR
  subgraph M["🧱 Modular monolith (one deploy)"]
    direction TB
    U1["Users module"] --- O1["Orders module"] --- P1["Payments module"]
    O1 --- DB1[("Shared DB")]
  end
  subgraph S["🧩 Microservices (many deploys)"]
    direction TB
    GW["API gateway"] --> U2["User svc"] & O2["Order svc"] & P2["Payment svc"]
    U2 --- DU[("Users DB")]
    O2 --- DO[("Orders DB")]
    P2 --- DP[("Payments DB")]
    O2 -. "events (Kafka)" .-> P2
  end
  M == "extract a service when a real need appears" ==> S
```
| | Monolith | Microservices |
|---|----------|---------------|
| Development speed (early) | Fast | Slower (infra overhead) |
| Deployment | All-or-nothing | Independent per service |
| Scaling | Whole app | Per service |
| Fault isolation | One bug can crash all | Failures contained (if designed well) |
| Data consistency | Local ACID transactions | Distributed — sagas, eventual consistency |
| Operational complexity | Low | High (discovery, tracing, CI/CD per service, networking) |
| Latency | In-process calls (ns) | Network calls (ms), serialization |
| Team autonomy | Low at scale | High |
| Testing | Easier end-to-end | Contract testing, harder integration |
| Tech diversity | One stack | Polyglot |

**Rule of thumb**: start with a (modular) monolith; extract services when a clear need arises
(team scaling, independent scaling, different reliability needs). "Microservices are a
solution to an organizational problem."

## Decomposition strategies
- **By business capability**: Orders, Payments, Inventory, Shipping.
- **By subdomain (Domain-Driven Design)**: bounded contexts with their own ubiquitous language.
- **Strangler fig pattern**: incrementally route functionality from monolith to new services behind a proxy until the monolith withers.
- Avoid "nano-services" and splitting by technical layer (UI service, DB service).

## Data ownership
- **Database per service**: each service owns its schema; others access via API/events. Prevents coupling.
- Shared DB is an anti-pattern (hidden coupling), though sometimes a pragmatic transition step.
- Cross-service queries: API composition, CQRS read models, data replication via events.

## Communication
| Style | Examples | When |
|-------|----------|------|
| Synchronous request/response | REST, gRPC | Need answer now; queries |
| Asynchronous messaging | Kafka, RabbitMQ, SQS | Commands/events that can be processed later; decoupling |
- Avoid long synchronous call chains (A→B→C→D): latency adds up and availability multiplies down.
- Use timeouts, retries with backoff, circuit breakers (advanced/09).

## Distributed monolith (anti-pattern)
Services that must deploy together, share a DB, or chat synchronously for every request — all the costs of microservices, none of the benefits.

## Cross-cutting concerns
Service discovery, API gateway, config management, centralized logging, distributed tracing, authentication propagation, CI/CD pipelines, containers & orchestration (Kubernetes), service mesh.

## 🌍 Real-world
- Amazon's two-pizza teams and "you build it, you run it".
- Netflix: hundreds of microservices on AWS, pioneered Hystrix, Eureka, Zuul, Chaos Monkey.
- Uber: thousands of microservices → moved toward "domain-oriented microservice architecture" (DOMA) to reduce complexity.
- Shopify, Basecamp, Stack Overflow: successful large monoliths.
- Amazon Prime Video (2023) moved a monitoring pipeline from serverless microservices back to a monolith, cutting cost 90%.

## 🎤 Interview tips & pitfalls
- In interviews, splitting into a handful of services by domain is fine; justify boundaries.
- Pitfall: synchronous chains across 6 services on the critical path.

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. What is the strangler fig pattern?</b></summary>

You put a routing layer (proxy or gateway) in front of the old monolith, then rebuild one feature at a time as a new service and switch that feature's routes to it. Over time the new system "strangles" the old one (like a strangler fig growing around a tree) until the monolith can be switched off. No risky big-bang rewrite.

</details>

<details>
<summary><b>2. Why is a shared database an anti-pattern for microservices?</b></summary>

Services coupled through the same tables can't change their schema independently: one team's migration breaks another's queries. Ownership of the data is unclear, one service's heavy query slows the others, and you lose the ability to deploy, scale or choose storage per service. It's a monolith hidden behind network calls.

</details>

<details>
<summary><b>3. Name three signs of a distributed monolith.</b></summary>

1) Services must be deployed together, in a coordinated order. 2) They share a database or tables. 3) One user request triggers long synchronous chains (A→B→C→D), so one slow service stalls everything. Also: a shared library change forces every service to redeploy.

</details>

---

[⬅️ Rate Limiting](07-rate-limiting.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [API Gateway, BFF, Service Discovery & Service Mesh ➡️](09-api-gateway-service-discovery.md)

<!-- enriched:v1 -->
