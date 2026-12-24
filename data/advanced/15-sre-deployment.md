# 15 — SRE, Reliability Targets & Deployment

> **⚡ In one sentence:** Define reliability with SLIs and SLOs, treat 1 − SLO as an error budget you can spend on shipping fast, alert when the budget burns too quickly, and release with canaries, feature flags and reversible database migrations.
>
> **🧩 Think of it like…** A monthly allowance for mistakes: 99.9% availability gives you about 43 minutes of downtime to "spend". Spend it on bold launches; once it's gone, you save (focus on reliability) until next month.


## SLI, SLO, SLA
- **SLI** (indicator): a measured ratio of good events / valid events. E.g., fraction of HTTP requests served successfully in < 300 ms.
- **SLO** (objective): target for the SLI over a window. E.g., 99.9% over 28 days.
- **SLA** (agreement): contractual promise with penalties; set looser than the SLO.

Good SLIs by system type:
| System | SLIs |
|--------|------|
| Request-serving | Availability, latency |
| Data pipeline | Freshness, correctness, coverage |
| Storage | Durability, availability, latency |

## Error budgets
Error budget = 1 − SLO. At 99.9% → 0.1% → ~43 minutes/month of "badness".
- Budget remaining → ship features faster, take risks.
- Budget exhausted → freeze risky launches, prioritize reliability work.
- Aligns product and SRE incentives; 100% is the wrong target (costly, and users can't tell beyond their own ISP's reliability).

## Burn-rate alerting
Burn rate = how fast the budget is consumed relative to the SLO window.
| Alert | Condition | Action |
|-------|-----------|--------|
| Fast burn | 14.4× rate over 1 h (2% of 30-day budget) AND over 5 min | Page |
| Medium | 6× over 6 h (5%) | Page |
| Slow | 1× over 3 days (10%) | Ticket |
Multi-window, multi-burn-rate alerts reduce noise while catching both sudden and slow problems (Google SRE Workbook).

## Toil & automation
Toil: manual, repetitive, automatable, reactive work that scales with service size. SRE target: < 50% of time on toil; automate the rest.

## Incident management
- Roles: Incident Commander, Ops lead, Communications lead, Scribe.
- Severity levels; status pages; customer comms.
- Mitigate first (rollback, failover, shed load), root-cause later.
- **Blameless postmortems**: timeline, impact, contributing factors, what went well, action items with owners; focus on systems not people.
- Metrics: MTTD (detect), MTTR (recover), incident frequency.

## Deployment strategies

<p align="center"><img src="../assets/canary-release.svg" alt="Animated: traffic to v2 grows from 1% to 10%, 50% and 100% while metrics stay healthy" width="100%"/></p>

<p align="center"><sub>🎬 traffic to v2 grows from 1% to 10%, 50% and 100% while metrics stay healthy</sub></p>

| Strategy | How | Pros | Cons |
|----------|-----|------|------|
| Recreate | Stop old, start new | Simple | Downtime |
| **Rolling** | Replace instances in batches | No downtime, low cost | Mixed versions; slow rollback |
| **Blue-green** | Two environments; switch traffic | Instant rollback | 2× infrastructure; DB migrations tricky |
| **Canary** | Small % of traffic to new version, analyze metrics, expand | Limits blast radius, data-driven | Needs good metrics/automation (Argo Rollouts, Flagger, Spinnaker/Kayenta) |
| **Shadow / dark launch** | Mirror traffic to new version, discard responses | Test with real load safely | Side effects must be suppressed |
| **Feature flags** | Deploy code dark, enable per user/segment | Decouple deploy from release, instant kill | Flag debt |

## Database migrations without downtime
**Expand → migrate → contract**:
1. Add new column/table (backward compatible), deploy code writing to both.
2. Backfill data in batches.
3. Switch reads to new schema.
4. Stop writing old; later drop old column.
Tools: gh-ost / pt-online-schema-change (MySQL), pg-osc / pgroll (Postgres). Never couple an irreversible schema change with a code deploy.

## Kubernetes essentials
- **Pod** (containers), **Deployment** (replicas + rolling updates), **StatefulSet** (stable identities/storage), **DaemonSet**, **Job/CronJob**.
- **Service** (stable virtual IP / DNS), **Ingress / Gateway API** (L7 routing).
- **HPA** (horizontal pod autoscaling on metrics), VPA, Cluster Autoscaler / Karpenter.
- Probes: liveness, readiness, startup. **PodDisruptionBudgets** for safe maintenance.
- Resource requests/limits (CPU throttling pitfalls), namespaces, RBAC, network policies.
- ConfigMaps/Secrets, operators (CRDs + controllers) for stateful systems.
- GitOps (Argo CD, Flux): desired state in Git, reconciled continuously.

## Infrastructure as Code
Terraform/OpenTofu, Pulumi, CloudFormation, CDK; code review, plan/apply pipelines, drift detection, policy-as-code.

## Capacity & cost (FinOps)
Rightsizing, autoscaling, spot/preemptible instances for stateless/batch, reserved/savings plans for baseline, storage tiering, egress awareness, cost allocation by tags/teams.

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. What is a 99.95% monthly error budget in minutes?</b></summary>

A 30-day month has 43,200 minutes. 0.05% × 43,200 = **21.6 minutes** of allowed bad time per month.

</details>

<details>
<summary><b>2. Why use multi-window burn-rate alerts?</b></summary>

A single short window pages on every brief blip (noise), and a single long window notices a fast outage too late. Multi-window rules require *both* a long window (the burn is real and significant) *and* a short window (it's still happening). You page quickly on severe burns and slowly on gentle ones, with few false alarms.

</details>

<details>
<summary><b>3. Describe a zero-downtime column rename.</b></summary>

Expand/contract. 1) Add the new column `full_name` (nullable). 2) Deploy code that writes **both** `name` and `full_name`. 3) Backfill `full_name` from `name` in batches. 4) Switch reads to `full_name`. 5) Stop writing `name`. 6) Later, drop `name`. Every step is backward-compatible and reversible.

</details>

---

[⬅️ Security at Scale](14-security-at-scale.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [ML & LLM Systems Design ➡️](16-ml-llm-systems.md)

<!-- enriched:v1 -->
