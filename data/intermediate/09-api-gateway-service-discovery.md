# 09 — API Gateway, BFF, Service Discovery & Service Mesh

> **⚡ In one sentence:** An API gateway is the single front door to your services (auth, routing, rate limits). Service discovery is how services find each other's ever-changing addresses. A service mesh puts a smart proxy next to every service to handle networking for you.
>
> **🧩 Think of it like…** The gateway is an office building's reception desk; service discovery is the internal phone directory that updates whenever someone changes desk; the mesh gives every employee a personal assistant who handles calls, security badges and retries.

### 🗺️ The big picture

```mermaid
flowchart LR
  C["📱 Clients"] --> GW["🚪 API Gateway<br/>auth · rate limit · routing"]
  GW --> A["Orders svc"]
  GW --> B["Users svc"]
  A -- "where is Payments?" --> R[("📒 Service registry<br/>Consul / k8s DNS")]
  A --> SA["Envoy sidecar"] -- "mTLS" --> SB["Envoy sidecar"] --> P["Payments svc"]
  CP["🎛️ Mesh control plane"] -. "config + certs" .-> SA & SB
```


## API Gateway
A single entry point in front of backend services.
```
Clients ─► API Gateway ─┬─► User service
                        ├─► Order service
                        └─► Payment service
```
**Responsibilities**
- Request routing & versioning
- Authentication / token validation (JWT, OAuth introspection)
- Rate limiting, quotas
- TLS termination
- Request/response transformation, protocol translation (REST ↔ gRPC)
- Aggregation (compose multiple backend calls)
- Caching, compression
- Logging, metrics, tracing headers
- CORS, WAF integration
- Canary / A-B routing

Examples: Kong, AWS API Gateway, Apigee, Envoy, NGINX, Traefik, Spring Cloud Gateway, Zuul.

**Risks**: SPOF & bottleneck (run HA, scale horizontally), "god gateway" with business logic (keep it thin), extra latency hop.

## Backend for Frontend (BFF)
A separate gateway per client type (web BFF, iOS BFF, Android BFF) tailored to that UI's needs.
- ✅ Optimized payloads, independent evolution per client team.
- ❌ Duplicated logic across BFFs.
GraphQL federations often play the BFF role.

## Service discovery
In dynamic environments (autoscaling, containers), instance IPs change constantly. How does service A find B?

### Client-side discovery
```
Service A ─(query)─► Registry (Consul/Eureka/etcd) ─► list of B instances
Service A ─(chooses instance, load-balances)─► B#3
```
- ✅ No extra hop; smart LB in client. ❌ Discovery logic in every language's client.

### Server-side discovery
```
Service A ─► Load balancer / router ─(queries registry)─► B#3
```
- ✅ Clients simple. ❌ Extra hop, LB must be HA. (AWS ALB + ECS, Kubernetes Services)

### Registration
- **Self-registration**: instance registers itself and sends heartbeats.
- **Third-party registration**: platform (Kubernetes, ECS) registers instances automatically.

### DNS-based discovery
Kubernetes: `orders.default.svc.cluster.local` resolves to a virtual ClusterIP; kube-proxy routes to pods. Simple but DNS caching can delay updates.

Registries: Consul, etcd, ZooKeeper, Eureka, Kubernetes API server/endpoints.

## Service mesh
A dedicated infrastructure layer for service-to-service communication, implemented with **sidecar proxies** next to every service instance.
```
[Service A | Envoy sidecar] ◄──mTLS──► [Envoy sidecar | Service B]
               ▲                                ▲
               └────── Control plane (Istio / Linkerd / Consul Connect) ──┘
```
**Data plane** (proxies) handles: mTLS, retries, timeouts, circuit breaking, load balancing, traffic splitting, metrics, tracing.
**Control plane** distributes config, certificates, and policies.

- ✅ Consistent networking features without app code changes; zero-trust security.
- ❌ Complexity, resource overhead, added latency (~1 ms per hop), debugging difficulty.
- Newer: **sidecar-less / ambient mesh** (Istio ambient, Cilium eBPF) to reduce overhead.

## Configuration management
- Centralized config (Consul KV, etcd, AWS AppConfig, Spring Cloud Config).
- Feature flags (LaunchDarkly, Unleash) for runtime toggles.
- Secrets separate from config (Vault, AWS Secrets Manager).

## 🎤 Interview tips
- Draw an API gateway as the entry point in microservice designs; keep business logic out of it.
- Mention service discovery when instances are autoscaled.

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. Client-side vs server-side discovery — trade-offs?</b></summary>

**Client-side:** the caller queries the registry and picks an instance itself. There's no extra hop and load balancing can be smart, but every language needs a discovery-aware client. **Server-side:** the caller hits a load balancer or router that does the lookup. Clients stay simple, but you add a hop and a component that must be highly available.

</details>

<details>
<summary><b>2. What does a service mesh's data plane do vs its control plane?</b></summary>

The **data plane** is the sidecar proxies that actually carry every request: mTLS, retries, timeouts, load balancing, metrics. The **control plane** never touches requests. It configures the proxies, distributes certificates and policies, and gathers their telemetry.

</details>

<details>
<summary><b>3. When does a BFF make sense?</b></summary>

When clients differ a lot (a mobile app needs tiny aggregated payloads; a web dashboard needs rich data) and separate frontend teams want to evolve their API without negotiating with everyone. Each BFF aggregates and shapes backend data for exactly one client experience.

</details>

---

[⬅️ Monolith vs Microservices](08-monolith-vs-microservices.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Authentication, Authorization & Security Basics ➡️](10-authn-authz-security.md)

<!-- enriched:v1 -->
