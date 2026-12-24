# Case Study — Distributed Job Scheduler (cron at scale / Airflow / Temporal-like)

> **🎯 The challenge in one line:** Run millions of cron and one-off jobs on time, exactly once per scheduled tick. Combine DB-backed schedules (`FOR UPDATE SKIP LOCKED`), worker leases with heartbeats, retries with backoff, and idempotent handlers.

## 🗺️ Architecture at a glance

```mermaid
flowchart LR
  API["Jobs API"] --> JDB[("🗄️ Jobs DB<br/>next_run_at index")]
  SCH["Scheduler shards<br/>(leases via etcd)"] -- "SKIP LOCKED scan" --> JDB
  SCH -- "create run (unique job+tick)" --> JDB
  SCH --> Q["Task queue<br/>per priority / tenant"]
  Q --> W["Workers<br/>lease + heartbeat"]
  W -- "result / retry" --> JDB
  W -. "max retries" .-> DLQ["☠️ DLQ + alert"]
```


## 1. Requirements
**Functional**: schedule jobs one-off (run at time T) or recurring (cron expressions); execute on worker fleet; retries with backoff; job dependencies (DAGs); status & history; cancel/pause.
**Non-functional**: jobs run **on time** (within seconds), **exactly once per schedule** (or at-least-once with idempotent jobs), scale to millions of scheduled jobs, highly available, no single point of failure.

## 2. Data model
```
jobs(job_id, owner, schedule (cron | timestamp), payload, handler, timeout, retry_policy, status, next_run_at)
job_runs(run_id, job_id, scheduled_for, attempt, status, worker_id, lease_expires_at, started_at, finished_at, result)
INDEX on jobs(next_run_at) WHERE status='ACTIVE'
```

## 3. Architecture
```
API (create/update/cancel) → Jobs DB (sharded by job_id; replicas)
Scheduler nodes (partitioned: each owns a set of job shards via leases/consistent hashing)
   loop: SELECT jobs WHERE next_run_at <= now() + δ FOR UPDATE SKIP LOCKED LIMIT N
         → create job_run (unique on (job_id, scheduled_for))  ← exactly-once per tick
         → enqueue run to Task queue (Kafka/SQS, partitioned by priority/tenant)
         → compute & persist next_run_at
Workers pull tasks → acquire lease on run (lease_expires_at) → heartbeat → execute → report result
Lease expired (worker died) → run re-queued (attempt+1) → idempotent handlers required
Retries: exponential backoff, max attempts → DLQ / failed state + alert
```

## 4. Timing precision
- Scan with small look-ahead window; in-memory **timing wheel / delay queue** for jobs firing in the next minute → precise dispatch.
- For massive one-off timers (millions of reminders): bucket by minute in a time-partitioned table/Redis sorted set (`ZRANGEBYSCORE now`).

## 5. Exactly-once considerations
- Unique constraint on `(job_id, scheduled_for)` prevents duplicate runs from scheduler failover races.
- Worker execution is at-least-once (lease expiry may double-run) → **fencing token** (attempt number) passed to downstream writes, idempotent handlers.

## 6. Scaling
- Shard jobs across scheduler nodes; rebalance shards via coordinator (etcd/ZooKeeper leases).
- Separate queues per tenant/priority to avoid noisy neighbors; per-tenant concurrency limits.
- Worker autoscaling on queue depth.
- Avoid thundering herd at popular cron times (`0 * * * *`): add jitter options; spread dispatch.

## 7. DAGs / workflows
- Workflow engine tracks task dependencies; a task becomes runnable when upstream succeeds.
- Durable execution (Temporal/Cadence): workflow code's history is event-sourced; replay on worker failure to resume exactly where it left off; activities retried with policies.

## 8. Observability
Run status dashboard, schedule lag metric (actual start − scheduled time), failure rates, queue depth, per-job SLAs and alerts.

## 9. ⚖️ Trade-offs
DB polling (simple, transactional) vs dedicated timer service (precise, more components); exactly-once scheduling vs at-least-once execution; centralized vs partitioned schedulers.

---

[⬅️ All case studies](README.md) &nbsp;·&nbsp; [🏠 Index](../../README.md)

<!-- enriched:v1 -->
