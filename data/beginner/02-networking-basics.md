# 02 — Networking Basics

> **⚡ In one sentence:** Computers find each other with DNS, talk reliably with TCP (or quickly with UDP), speak HTTP on top, and encrypt it all with TLS. Every hop costs a round trip, and round trips are the hidden tax of distributed systems.
>
> **🧩 Think of it like…** DNS is the phone book, IP is the street address, TCP is a registered letter with delivery confirmation, UDP is a postcard, HTTP is the language written in the letter, and TLS is the sealed envelope.

<p align="center"><img src="../assets/dns-resolution.svg" alt="Animated: DNS lookup from browser through resolver, root, TLD and authoritative servers" width="100%"/></p>

<p align="center"><sub>🎬 DNS lookup from browser through resolver, root, TLD and authoritative servers</sub></p>


## 🤔 Why it matters
Every distributed system is a set of computers talking over a network. Network behavior
(latency, packet loss, connection setup costs) shapes design decisions everywhere.

## The OSI and TCP/IP models
| OSI layer | TCP/IP layer | Examples | What it does |
|-----------|-------------|----------|--------------|
| 7 Application | Application | HTTP, DNS, SMTP, gRPC | App-level protocols |
| 6 Presentation | Application | TLS, encoding | Encryption, serialization |
| 5 Session | Application | – | Session management |
| 4 Transport | Transport | TCP, UDP, QUIC | End-to-end delivery, ports |
| 3 Network | Internet | IP, ICMP | Routing between networks |
| 2 Data link | Link | Ethernet, Wi-Fi | Frames within a local network |
| 1 Physical | Link | Cables, radio | Bits on the wire |

Load balancers are often described as **L4** (transport: IP + port) or **L7** (application: HTTP path, headers).

## IP addresses
- **IPv4**: 32-bit (e.g. `192.168.1.10`), ~4.3 billion addresses; exhaustion led to NAT.
- **IPv6**: 128-bit (e.g. `2001:db8::1`).
- **Private ranges**: `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`.
- **CIDR**: `/24` means first 24 bits are the network → 256 addresses.
- **NAT**: many private IPs share one public IP.

## TCP vs UDP

<p align="center"><img src="../assets/tcp-handshake.svg" alt="Animated: TCP SYN, SYN-ACK, ACK handshake followed by an HTTP request" width="100%"/></p>

<p align="center"><sub>🎬 TCP SYN, SYN-ACK, ACK handshake followed by an HTTP request</sub></p>

| | TCP | UDP |
|---|-----|-----|
| Connection | Connection-oriented (3-way handshake) | Connectionless |
| Reliability | Guaranteed, ordered delivery, retransmits | Best-effort, may drop/reorder |
| Flow/congestion control | Yes | No |
| Overhead | Higher | Lower |
| Use cases | Web, DBs, email, file transfer | Video calls, gaming, DNS, streaming, QUIC |

**TCP 3-way handshake**: `SYN → SYN-ACK → ACK` — costs one round trip (RTT) before data flows.
**TCP connection close**: `FIN → ACK → FIN → ACK`.
**Head-of-line blocking**: in TCP one lost packet stalls everything behind it.

## DNS (Domain Name System)
Translates `www.example.com` → `93.184.216.34`.

```
Browser cache → OS cache → Recursive resolver (ISP / 8.8.8.8)
     → Root server (.)  → TLD server (.com)  → Authoritative server (example.com)
```

Record types:
| Record | Purpose |
|--------|---------|
| A / AAAA | Name → IPv4 / IPv6 |
| CNAME | Alias to another name |
| MX | Mail server |
| NS | Authoritative name servers |
| TXT | Arbitrary text (SPF, domain verification) |
| SRV | Service location (host+port) |

- **TTL** controls caching duration. Low TTL = fast failover, more DNS load.
- **DNS-based load balancing**: round robin, weighted, latency-based, geo-based routing (e.g., AWS Route 53).
- Downsides: clients/ISPs may ignore TTLs; DNS is a frequent outage cause (e.g., Dyn DDoS 2016).

## HTTP
Request-response protocol on top of TCP (or QUIC for HTTP/3).

**Methods**
| Method | Purpose | Idempotent | Safe |
|--------|---------|-----------|------|
| GET | Read | Yes | Yes |
| POST | Create / action | No | No |
| PUT | Replace | Yes | No |
| PATCH | Partial update | Not necessarily | No |
| DELETE | Delete | Yes | No |
| HEAD / OPTIONS | Metadata / CORS preflight | Yes | Yes |

**Status codes**: `2xx` success (200 OK, 201 Created, 204 No Content), `3xx` redirect (301 permanent, 302/307 temporary, 304 Not Modified), `4xx` client error (400, 401 Unauthorized, 403 Forbidden, 404, 409 Conflict, 429 Too Many Requests), `5xx` server error (500, 502 Bad Gateway, 503 Unavailable, 504 Gateway Timeout).

**Versions**
| Version | Key features |
|---------|-------------|
| HTTP/1.0 | One request per connection |
| HTTP/1.1 | Keep-alive (persistent connections), pipelining (rarely used), Host header |
| HTTP/2 | Binary framing, **multiplexing** many streams on one connection, header compression (HPACK), server push |
| HTTP/3 | Runs on **QUIC** (UDP), no TCP head-of-line blocking, 0-RTT/1-RTT setup, connection migration (Wi-Fi → cellular) |

**Important headers**: `Cache-Control`, `ETag`, `If-None-Match`, `Content-Type`, `Authorization`, `Cookie`/`Set-Cookie`, `Accept-Encoding` (gzip/br), `X-Forwarded-For`, `Retry-After`.

## TLS / HTTPS
- Provides encryption, integrity, and server authentication via certificates (signed by a CA).
- **TLS 1.3** handshake takes 1 RTT (0-RTT on resumption); TLS 1.2 took 2 RTTs.
- Asymmetric crypto (RSA/ECDHE) exchanges keys; symmetric crypto (AES-GCM, ChaCha20) encrypts data.
- **TLS termination**: often done at the load balancer to offload CPU from app servers.
- **mTLS**: both sides present certificates — common for service-to-service.

## What happens when you type a URL?
1. Browser parses URL, checks HSTS list.
2. DNS lookup (caches → resolver → root → TLD → authoritative).
3. TCP handshake with server IP (or QUIC).
4. TLS handshake.
5. Sends HTTP GET request.
6. Request hits CDN/load balancer → web server → app server → DB/cache.
7. Response returned; browser parses HTML, fetches CSS/JS/images (more requests, often from CDN).
8. Browser renders page (DOM, CSSOM, layout, paint).

## Other protocols to know
- **WebSocket** – full-duplex over a single TCP connection (upgrade from HTTP).
- **gRPC** – RPC over HTTP/2 with Protocol Buffers.
- **SMTP/IMAP** – email.
- **FTP/SFTP** – file transfer.
- **BGP** – routing between autonomous systems on the internet (BGP misconfigurations caused major outages, e.g., Facebook 2021).
- **Anycast** – same IP announced from many locations; routed to nearest (used by CDNs and DNS).

## 🎤 Interview tips & pitfalls
- Know RTT costs: a cross-continent round trip is ~100–150 ms; TCP+TLS setup can be 2–3 RTTs, which is why connection reuse and edge termination matter.
- Pitfall: treating the network as reliable. It is not (see "Fallacies of distributed computing" in the glossary).

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. Why does HTTP/3 use UDP?</b></summary>

TCP delivers bytes strictly in order, so one lost packet stalls *every* HTTP/2 stream on that connection (head-of-line blocking). QUIC runs over UDP and does reliability per stream, so a loss only stalls the affected stream. Building on UDP also let QUIC merge the transport and TLS handshakes (1-RTT, 0-RTT on resume) and ship improvements without waiting for OS kernels to update TCP.

</details>

<details>
<summary><b>2. What's the difference between a 401 and a 403?</b></summary>

**401 Unauthorized** means "I don't know who you are": credentials are missing or invalid, so log in. **403 Forbidden** means "I know who you are, but you're not allowed": authenticated, but lacking permission.

</details>

<details>
<summary><b>3. How does a low DNS TTL help failover, and what does it cost?</b></summary>

With a TTL of 60 s, resolvers re-ask every minute, so if you repoint the record to a healthy region, clients move within about a minute. The cost is many more DNS queries (load and latency on cache misses) and more dependence on your DNS provider being up. Some resolvers and clients also ignore short TTLs anyway.

</details>

---

[⬅️ What Is System Design?](01-what-is-system-design.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [APIs: REST, GraphQL, gRPC and Friends ➡️](03-apis.md)

<!-- enriched:v1 -->
