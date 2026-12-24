# Case Study — Chat System (WhatsApp / Messenger / Slack)

> **🎯 The challenge in one line:** Deliver messages in real time over WebSockets, never lose one (save before you send), keep order within a conversation, and let people who were offline catch up when they reconnect.

## 🗺️ Architecture at a glance

```mermaid
flowchart LR
  A["👩 Alice"] <-- "WebSocket" --> GA["Gateway A"]
  B["👨 Bob"] <-- "WebSocket" --> GC["Gateway C"]
  GA --> CS["Chat service"]
  CS --> MDB[("💬 Messages DB<br/>Cassandra / Scylla")]
  CS --> REG[("📒 Session registry<br/>user → gateway")]
  CS --> PS["Pub/Sub"] --> GC
  CS -. "offline" .-> PN["📲 Push (APNs / FCM)"]
```

<p align="center"><img src="../../assets/chat-delivery.svg" alt="Animated: a message is stored, routed through the recipient&#x27;s gateway, and acknowledged" width="100%"/></p>

<p align="center"><sub>🎬 a message is stored, routed through the recipient&#x27;s gateway, and acknowledged</sub></p>


## 1. Requirements
**Functional**: 1:1 and group chat (up to ~500 members), online/offline presence, delivery receipts (sent/delivered/read), message history across devices, push notifications when offline, media sharing.
**Non-functional**: realtime (< 100–500 ms delivery), messages never lost, ordering within a conversation, high availability, (optionally) end-to-end encryption.

## 2. Estimation
- 500M DAU × 40 messages/day = 20B messages/day ≈ 230k msgs/s (peak ~500k).
- 100 B avg message → 2 TB/day text.
- Concurrent connections: ~100M+ → ~200–1,000 gateway servers.

## 3. Connection layer
- Clients maintain a **WebSocket** (or MQTT, as WhatsApp historically used a modified XMPP) to a **chat gateway**.
- Session registry: `user_id/device_id → gateway_id` in Redis (with TTL refreshed by heartbeats).

## 4. Message flow (1:1)
```
Sender ─ws─► Gateway A ─► Chat service:
   1. assign message_id (per-conversation sequence or Snowflake)
   2. persist to Messages DB  (durability first)
   3. ack "sent" to sender
   4. lookup recipient sessions in registry
        ├─ online  → publish to Gateway B (via pub/sub or direct RPC) → push over ws → client acks "delivered"
        └─ offline → Push notification service (APNs/FCM); message waits in store
Recipient reconnects → syncs messages since last_seen_seq for each conversation
```

## 5. Data model (Cassandra / HBase / ScyllaDB — write-heavy, time-ordered)
```
messages(conversation_id, bucket, message_id, sender_id, body, type, created_at)
   PRIMARY KEY ((conversation_id, bucket), message_id)
conversations(conversation_id, type, members, last_message_id, ...)
user_conversations(user_id, last_activity_ts, conversation_id, unread_count)  -- inbox
receipts(conversation_id, user_id, last_delivered_id, last_read_id)
```
Discord stores trillions of messages in ScyllaDB partitioned by (channel_id, time bucket).

## 6. Ordering
- Per-conversation monotonically increasing sequence (from a counter in the conversation's shard, or Snowflake IDs + tie-break).
- Client displays by sequence; out-of-order arrivals are re-sorted; gaps trigger fetch.

## 7. Group chat
- Small groups: fan-out on write — deliver to each member's sessions.
- Large channels (Slack/Discord): store once per channel; push only to currently connected members subscribed to the channel; others pull on open.

## 8. Presence
- Heartbeat every ~30 s → `presence:{uid}` with TTL. Offline when TTL expires.
- Publish presence changes only to friends/contacts with active sessions; throttle for large contact lists.

## 9. Multi-device sync
Each device tracks its own cursor per conversation; server fans out to all device sessions. Read receipts sync across devices.

## 10. Media
Upload to object storage via presigned URL → message contains a media reference + thumbnail; CDN for downloads. E2EE: media encrypted client-side, key sent in the message.

## 11. End-to-end encryption (Signal protocol)
- Identity keys, signed prekeys, one-time prekeys stored on server; X3DH key agreement + Double Ratchet for forward secrecy.
- Server only routes ciphertext; groups use sender keys.
- Server-side search/moderation then impossible — a product trade-off.

## 12. Reliability
- Persist before ack; client retries with client-generated message ID (idempotent dedupe).
- Gateway failure: clients reconnect (jittered) to another gateway; sync from store.
- Multi-region: users homed to a region; cross-region routing for conversations spanning regions.

## 13. ⚖️ Trade-offs
Push vs pull for big groups, storage engine choice, E2EE vs server features, sequence generation contention for very active groups.

---

[⬅️ All case studies](README.md) &nbsp;·&nbsp; [🏠 Index](../../README.md)

<!-- enriched:v1 -->
