# Case Study — Notification System

> **🎯 The challenge in one line:** One service that sends push, SMS, email and in-app notifications. It respects user preferences, never spams duplicates, puts urgent messages (OTPs) ahead of marketing, and survives provider outages.

## 🗺️ Architecture at a glance

```mermaid
flowchart LR
  P["Producer services"] --> API["Notification API<br/>validate · dedupe"]
  API --> KH["Kafka: high priority"] & KL["Kafka: low priority"]
  KH & KL --> W["Workers<br/>prefs · templates · limits"]
  W --> PREF[("User prefs + tokens")]
  W --> QP["Push queue"] --> APNS["APNs / FCM"]
  W --> QS["SMS queue"] --> TW["Twilio / SNS"]
  W --> QE["Email queue"] --> SES["SES / SendGrid"]
  W --> IA[("In-app inbox")]
  APNS & TW & SES -. "delivery callbacks" .-> TR[("📊 Tracking")]
```


## 1. Requirements
**Functional**: send notifications via push (iOS/Android), SMS, email, in-app; triggered by services or scheduled campaigns; user preferences & opt-outs; templates & localization; delivery tracking.
**Non-functional**: at-least-once delivery without spamming duplicates; soft-realtime (seconds) for transactional; high throughput for campaigns (millions in minutes); prioritization (OTP > marketing).

## 2. Estimation
10M push + 1M SMS + 5M email per day; campaign bursts of 50M in an hour (~14k/s).

## 3. API
```
POST /v1/notifications
{ "idempotency_key": "...", "user_ids": [..] | "segment_id": "...",
  "template": "order_shipped", "params": {...},
  "channels": ["push","email"], "priority": "high", "send_at": null }
```

## 4. Architecture
```
Producer services ─► Notification API ─► validate, dedupe (idempotency key)
                                     ─► Kafka topic per priority
                    ┌────────────────────────────┘
                    ▼
            Notification workers:
              - fetch user prefs & contact info (cache)
              - check opt-out, quiet hours, frequency caps
              - render template (i18n)
              - route per channel
                    │
     ┌──────────────┼──────────────┬──────────────┐
     ▼              ▼              ▼              ▼
 Push queue     SMS queue     Email queue    In-app store (DB + WebSocket push)
     │              │              │
 APNs / FCM    Twilio/SNS     SES/SendGrid   (third-party providers)
     │
 Delivery events/callbacks → status tracking DB → analytics
Scheduler service for send_at / campaigns (segments expanded in batches)
```

## 5. Data
- `user_preferences(user_id, channel, category, enabled, quiet_hours)`
- `device_tokens(user_id, device_id, platform, token, last_seen)` — prune invalid tokens from APNs/FCM feedback.
- `notifications(id, user_id, template, channel, status, created_at, sent_at, provider_msg_id)`
- Templates with versioning.

## 6. Deep dives
- **Reliability**: queues persist; workers retry with backoff; DLQ after N failures; provider failover (secondary SMS vendor).
- **Dedup**: idempotency key + per-(user, notification_id, channel) unique constraint before sending.
- **Rate limiting**: respect provider quotas (APNs, Twilio TPS) with token buckets per provider; per-user frequency caps.
- **Prioritization**: separate topics/queues per priority so OTPs aren't stuck behind a marketing blast.
- **Campaign fan-out**: segment → paginated user ID batches → enqueue; throttle to protect downstream.
- **Tracking**: opens/clicks via tracking pixels/links; delivery receipts via provider webhooks.
- **Security/privacy**: no sensitive data in push payloads; unsubscribe links (CAN-SPAM/GDPR).

## 7. ⚖️ Trade-offs
At-least-once (possible duplicate) vs at-most-once (possible miss); per-channel vs unified queue; build vs buy (Braze, OneSignal).

---

[⬅️ All case studies](README.md) &nbsp;·&nbsp; [🏠 Index](../../README.md)

<!-- enriched:v1 -->
