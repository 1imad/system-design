# 09 — Proxies: Forward and Reverse

> **⚡ In one sentence:** A proxy is a middleman for network traffic. A forward proxy acts on behalf of clients (hiding them); a reverse proxy acts on behalf of servers (hiding and protecting them).
>
> **🧩 Think of it like…** A forward proxy is a personal shopper who buys things for you, so the shop never sees you. A reverse proxy is a hotel receptionist: guests never walk straight into the staff rooms, they go through the front desk.

<p align="center"><img src="../assets/proxy-forward-reverse.svg" alt="Animated: traffic flowing through a forward proxy and a reverse proxy" width="100%"/></p>

<p align="center"><sub>🎬 traffic flowing through a forward proxy and a reverse proxy</sub></p>


## 🤔 Why it matters
A proxy is an intermediary between clients and servers. Proxies are how you add
security, caching, routing, and observability without changing application code.

## Forward proxy (client-side)
Acts on behalf of **clients**. The server sees the proxy, not the client.
```
Clients ──► Forward Proxy ──► Internet servers
```
Uses: corporate egress filtering, content filtering, anonymity (VPN-like), caching for many clients, bypassing geo-restrictions.

## Reverse proxy (server-side)
Acts on behalf of **servers**. The client sees the proxy, not the backends.
```
Internet clients ──► Reverse Proxy ──► Backend servers
```
Uses:
- Load balancing
- TLS termination
- Caching & compression
- Hiding backend topology, security (WAF)
- Routing by path/host
- Rate limiting, auth
- Serving static files

Examples: Nginx, HAProxy, Envoy, Traefik, Caddy, Varnish.

## Load balancer vs reverse proxy
- A load balancer is a reverse proxy that distributes load across several servers.
- A reverse proxy is useful even with **one** backend (TLS, caching, security).

## Sidecar proxy
A proxy deployed next to each service instance (e.g., Envoy in Istio/Linkerd service mesh), handling mTLS, retries, metrics, and traffic shifting for that service. See intermediate/09.

## Other proxy kinds
- **Transparent proxy**: intercepts traffic without client config.
- **SOCKS proxy**: L5 general-purpose tunneling.
- **Database proxy**: PgBouncer, ProxySQL, RDS Proxy — connection pooling, read/write splitting.
- **API gateway**: a reverse proxy specialized for APIs (auth, quotas, transformations).

## Downsides
- Extra network hop (latency)
- Can become a bottleneck or SPOF if not made highly available
- More config to manage

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. Explain the difference between a forward and reverse proxy in one sentence each.</b></summary>

**Forward proxy:** sits in front of clients and makes requests to the internet on their behalf (filtering, anonymity, egress control). **Reverse proxy:** sits in front of servers and receives requests on their behalf (load balancing, TLS, caching, protection).

</details>

<details>
<summary><b>2. Why would you run a reverse proxy in front of a single server?</b></summary>

Even with one backend it gives you TLS termination, compression, caching of static files, request buffering against slow clients, rate limiting and WAF rules, hiding your server's address, and an easy place to add more servers later without changing DNS.

</details>

---

[⬅️ Content Delivery Networks (CDN)](08-cdn.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Storage Types: Block, File, Object ➡️](10-storage-types.md)

<!-- enriched:v1 -->
