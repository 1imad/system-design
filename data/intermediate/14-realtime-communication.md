# 14 — Realtime Communication

> **⚡ In one sentence:** To push updates to users instantly, keep a connection open (WebSocket or SSE) instead of asking "anything new?" every few seconds. Always save messages first, so users who reconnect can catch up.
>
> **🧩 Think of it like…** Polling is a child asking "are we there yet?" every two minutes. A WebSocket is the driver promising "I'll tell you the moment we arrive", over a line that stays open.

<p align="center"><img src="../assets/polling-vs-websocket.svg" alt="Animated: short polling delays and wasted requests versus instant WebSocket pushes" width="100%"/></p>

<p align="center"><sub>🎬 short polling delays and wasted requests versus instant WebSocket pushes</sub></p>


## 🤔 Why it matters
Chat, notifications, live scores, collaborative editing, ride tracking, and dashboards
need servers to push data to clients with low latency.

## Techniques
| Technique | How | Pros | Cons |
|-----------|-----|------|------|
| **Short polling** | Client requests every N seconds | Simple, works everywhere | Wasteful, latency up to N |
| **Long polling** | Server holds request until data or timeout; client immediately re-requests | Near-realtime over plain HTTP | Connection churn, header overhead |
| **Server-Sent Events (SSE)** | One long HTTP response streaming `text/event-stream`; auto-reconnect with `Last-Event-ID` | Simple, HTTP-friendly, server→client | One-directional; text only |
| **WebSockets** | HTTP Upgrade to persistent full-duplex TCP connection | Bidirectional, low overhead per message | Stateful connections; LB/proxy config; reconnection logic |
| **WebRTC** | Peer-to-peer media/data with STUN/TURN for NAT traversal | Lowest latency for audio/video | Complex; needs signaling server; SFU for group calls |
| **WebTransport** | Over HTTP/3 (QUIC) | Multiplexed streams, unreliable datagrams | Newer, less supported |
| **Mobile push** (APNs, FCM) | OS-level push | Works when app closed | Not for high-frequency data; best-effort |

## WebSocket architecture at scale
```
Clients ⇄ L4/L7 LB (supports upgrade, long idle timeouts)
        ⇄ Gateway / connection servers (hold millions of sockets)
              │   register: user_id → gateway_id  (Redis / session registry)
              ▼
         Pub/sub backbone (Redis Pub/Sub, Kafka, NATS)
              ▲
         Backend services publish "deliver msg to user X"
```
- **Connection servers** are stateful: each holds a set of open sockets. Track which server holds which user in a fast registry.
- A single well-tuned server can hold ~100k–1M idle connections (epoll/kqueue, small per-connection memory).
- **Heartbeats / pings** detect dead connections; clients reconnect with exponential backoff + jitter.
- **Reconnect storms**: when a server dies, its clients all reconnect — spread with jitter; graceful drain during deploys.
- **Message ordering & resume**: clients send last-seen sequence number on reconnect; server replays missed messages from storage.
- **Presence** (online/offline): heartbeat-based with TTL keys; fan out presence changes only to interested users (friends currently online).
- Scale fan-out with channels/rooms; avoid sending to every gateway (route only to gateways that have subscribers).

## SSE vs WebSockets — choosing
- Server→client only (notifications, feeds, stock tickers, LLM token streaming) → **SSE** is simpler.
- Bidirectional, high-frequency (chat, games, collaboration) → **WebSockets**.
- Audio/video → **WebRTC** (with SFU like mediasoup, Janus, LiveKit for groups).

## Delivery guarantees
- Realtime channels are best-effort; persist messages first, then push. On reconnect, sync from the store.
- ACKs from client for important messages; retry until acked.

## 🎤 Interview tips & pitfalls
- Explain how a message for user B finds the server holding B's connection.
- Pitfall: storing messages only in memory on the connection server.

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. Long polling vs SSE — what's the difference?</b></summary>

**Long polling** is a normal HTTP request the server holds open until it has data, answers once, and the client immediately reconnects, so it's one response per request. **SSE** keeps a single HTTP response open and streams many events down it continuously, with built-in reconnect and `Last-Event-ID` resume.

</details>

<details>
<summary><b>2. How do you route a message to a user connected to one of 500 gateway servers?</b></summary>

When a user connects, the gateway records `user_id → gateway_id` in a fast registry (Redis) with a TTL refreshed by heartbeats. To deliver, the chat service looks up the recipient's gateway(s) and publishes the message to that gateway's channel or address (pub/sub or direct RPC). That gateway writes it to the user's socket.

</details>

<details>
<summary><b>3. How do clients recover missed messages after reconnecting?</b></summary>

Messages are persisted with a per-conversation sequence number before being pushed. Each client remembers the last sequence it saw. On reconnect it sends "I have up to #1042 for each conversation", and the server returns everything after that from storage, then resumes live pushes.

</details>

---

[⬅️ Blob & Media Storage, Uploads, Processing](13-blob-media-storage.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Idempotency, Retries, Timeouts ➡️](15-idempotency-retries-timeouts.md)

<!-- enriched:v1 -->
