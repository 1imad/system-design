# 03 — APIs: REST, GraphQL, gRPC and Friends

> **⚡ In one sentence:** An API is a contract between programs. REST uses URLs and HTTP verbs, GraphQL lets clients ask for exactly the fields they need, and gRPC is fast typed binary calls between services.
>
> **🧩 Think of it like…** REST is a restaurant menu with fixed dishes, GraphQL is a buffet where you pick exactly what goes on your plate, and gRPC is the kitchen's own walkie-talkie between chefs.

<p align="center"><img src="../assets/rest-vs-graphql.svg" alt="Animated: REST needs three round trips where GraphQL needs one" width="100%"/></p>

<p align="center"><sub>🎬 REST needs three round trips where GraphQL needs one</sub></p>


## 🤔 Why it matters
An API is the contract between components. Good API design decides how easy a system
is to evolve, how efficient clients are, and how failures surface.

## REST (Representational State Transfer)
- Resources identified by URLs (`/users/42/orders`), manipulated with HTTP verbs.
- **Stateless**: each request carries all information needed (auth token, etc.).
- Cacheable via HTTP semantics (`Cache-Control`, `ETag`).
- Uniform interface, client-server separation, layered system.

**Good REST design**
```
GET    /v1/users/42            → fetch user
GET    /v1/users/42/orders?status=paid&limit=20&cursor=abc
POST   /v1/orders              → create (returns 201 + Location header)
PUT    /v1/orders/9            → replace
PATCH  /v1/orders/9            → partial update
DELETE /v1/orders/9            → delete
```
- Use nouns, plural, nested for ownership.
- Return proper status codes and structured errors: `{"error": {"code": "INSUFFICIENT_FUNDS", "message": "..."}}`.

## GraphQL
- Single endpoint; client specifies exactly the fields it wants.
- Solves **over-fetching** (getting unused fields) and **under-fetching** (needing many calls).
```graphql
query {
  user(id: 42) {
    name
    orders(last: 5) { id total }
  }
}
```
- Strong schema & introspection; subscriptions for realtime.
- Downsides: harder HTTP caching (mostly POST), **N+1 query problem** (fix with DataLoader batching), query complexity attacks (need depth/cost limits), harder rate limiting.

## gRPC
- Google's RPC framework: **Protocol Buffers** (binary, schema'd) over **HTTP/2**.
- Supports unary, server streaming, client streaming, bidirectional streaming.
- Very efficient, strongly typed, code-generated clients in many languages.
- Great for **internal service-to-service** calls; limited direct browser support (needs gRPC-Web proxy).
```proto
service OrderService {
  rpc GetOrder(GetOrderRequest) returns (Order);
  rpc StreamOrders(Filter) returns (stream Order);
}
```

## Comparison
| | REST | GraphQL | gRPC |
|---|------|---------|------|
| Format | JSON (usually) | JSON | Protobuf (binary) |
| Transport | HTTP/1.1+ | HTTP | HTTP/2 |
| Typing | Optional (OpenAPI) | Strong schema | Strong schema |
| Caching | Excellent (HTTP) | Harder | Custom |
| Best for | Public APIs, CRUD | Flexible client needs, mobile | Internal microservices, low latency |

## Other API styles
- **Webhooks** – server calls *your* URL when an event happens (Stripe, GitHub). Need retries, signatures (HMAC), idempotency.
- **SOAP** – XML-based, legacy enterprise.
- **WebSockets / SSE** – realtime push (see intermediate/14).
- **Async APIs** – return `202 Accepted` with a job ID; client polls `/jobs/{id}` or gets a webhook.

## Pagination
| Style | How | Pros | Cons |
|-------|-----|------|------|
| Offset | `?offset=40&limit=20` | Simple, jump to page | Slow on large offsets; duplicates/skips when data changes |
| Cursor / keyset | `?after=<last_id>&limit=20` | Fast (uses index), stable | Can't jump to arbitrary page |
| Page token | Opaque token encoding cursor | Hides internals | Same as cursor |

Keyset query: `SELECT * FROM posts WHERE id < :last_id ORDER BY id DESC LIMIT 20;`

## Versioning
- URL: `/v1/...` (most common, explicit)
- Header: `Accept: application/vnd.myapi.v2+json`
- Query param: `?version=2`
- Rule: **additive changes are non-breaking**; removing/renaming fields is breaking.

## Other design concerns
- **Idempotency keys** for POSTs (`Idempotency-Key` header) so retries don't double-charge.
- **Rate limiting** headers: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `Retry-After`.
- **Authentication**: API keys, OAuth2 bearer tokens, JWT.
- **Filtering/sorting**: `?sort=-created_at&filter[status]=active`.
- **Documentation**: OpenAPI/Swagger, GraphQL schema, `.proto` files.
- **Backward compatibility**: tolerant readers ("be liberal in what you accept").

## 🎤 Interview tips & pitfalls
- In interviews, define 3–6 core endpoints with request/response shapes early.
- Pitfall: offset pagination for infinite feeds — use cursors.
- Pitfall: chatty APIs requiring 10 calls for one screen (consider BFF or GraphQL).

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. Why is cursor pagination preferred for a social feed?</b></summary>

Feeds change constantly. With `OFFSET 40`, a new post at the top shifts everything down, so users see duplicates or miss posts, and the database still has to scan and discard 40 rows (slow for deep pages). A cursor ("posts older than id 98123") uses the index directly and stays stable while new items arrive.

</details>

<details>
<summary><b>2. When would you pick gRPC over REST?</b></summary>

For internal service-to-service calls where you control both sides and want low latency, small payloads, strict typed contracts, streaming, and generated clients in many languages. Keep REST for public or browser-facing APIs, where tooling, caching and ease of debugging matter more.

</details>

<details>
<summary><b>3. What is the N+1 problem in GraphQL and how is it solved?</b></summary>

A query for 50 posts *and each post's author* can trigger 1 query for posts plus 50 separate author queries. **DataLoader**-style batching collects all author IDs requested in one tick and fetches them in a single `WHERE id IN (...)` query, with per-request caching.

</details>

---

[⬅️ Networking Basics](02-networking-basics.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Database Fundamentals ➡️](04-databases-fundamentals.md)

<!-- enriched:v1 -->
