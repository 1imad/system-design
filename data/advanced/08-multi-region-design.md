# 08 — Multi-Region & Geo-Distributed Design

> **⚡ In one sentence:** Running in several regions makes you faster for global users and resilient to a whole region going down, but data must be replicated across long distances. That forces choices between write latency, consistency and data loss on failover.
>
> **🧩 Think of it like…** A pizza chain with kitchens in several cities: customers get hot pizza from the nearest kitchen, and if one kitchen floods the others take its orders. But the menu and loyalty points must stay in sync between cities.

### 🗺️ The big picture

```mermaid
flowchart TB
  U1["🇺🇸 Users (Americas)"] --> G{{"🌐 GeoDNS / Anycast"}}
  U2["🇪🇺 Users (Europe)"] --> G
  U3["🇯🇵 Users (Asia)"] --> G
  G --> R1 & R2 & R3
  subgraph R1["Region us-east"]
    A1["App cells"] --> D1[("DB: US-homed data")]
  end
  subgraph R2["Region eu-west"]
    A2["App cells"] --> D2[("DB: EU-homed data")]
  end
  subgraph R3["Region ap-northeast"]
    A3["App cells"] --> D3[("DB: APAC-homed data")]
  end
  D1 <-. "async replication / CRDTs / consensus" .-> D2
  D2 <-.-> D3
  D3 <-.-> D1
```


## Why go multi-region
1. **Latency**: serve users from nearby regions.
2. **Availability / disaster recovery**: survive a full region outage.
3. **Data residency / sovereignty**: GDPR, data localization laws.
4. **Scale**: spread capacity.
Costs: complexity, cross-region data transfer fees, consistency challenges, operational overhead.

## Deployment models
| Model | Description | RPO/RTO | Complexity |
|-------|-------------|---------|------------|
| **Backup & restore** | Backups copied to another region | Hours / hours | Low |
| **Pilot light** | Minimal core (DB replica) running in DR region | Minutes / tens of minutes | Low–med |
| **Warm standby** | Scaled-down full stack in DR region | Seconds–minutes / minutes | Medium |
| **Active-passive (hot standby)** | Full stack ready; traffic only in primary | Seconds / minutes | Medium |
| **Active-active** | All regions serve traffic | ~0 / ~0 (for affected users) | High |

## Data strategies
### 1. Single primary region for writes
Reads served locally from async replicas; writes routed to primary region (cross-region latency for writes). Failover promotes a replica (possible data loss = replication lag).

### 2. Geo-partitioning (data homing)
Each user/tenant/entity has a **home region**; their data is written there. Most requests are local; cross-region access for interactions between users of different regions.
- CockroachDB `REGIONAL BY ROW`, Spanner placement, DynamoDB per-region tables + routing, custom routing via a global directory.
- Great for residency requirements.

### 3. Multi-leader / active-active with conflict resolution
- DynamoDB Global Tables (LWW), Cassandra multi-DC (LOCAL_QUORUM per DC), Redis Enterprise CRDBs, Cosmos DB multi-write.
- Conflicts: LWW, CRDTs, application merges; design data so conflicts are rare (e.g., per-user data only written in home region).

### 4. Globally consistent database
- Spanner, CockroachDB, YugabyteDB: consensus across regions; writes pay cross-region quorum latency (tens–hundreds of ms). Use regional quorums (e.g., 5 replicas: 2 in region A, 2 in B, 1 in C) and leader placement near writers.
- **Global tables** (read-mostly reference data) replicated everywhere with fast local reads, slow writes.

## Traffic management
- **GeoDNS / latency-based DNS** (Route 53, Cloudflare), **Anycast** with global LBs (Google Cloud LB, AWS Global Accelerator).
- Health-check-driven failover; beware DNS TTL caching.
- **Cell-based architecture**: partition users into independent cells (each a full stack slice) within/among regions to limit blast radius (AWS, Slack, DoorDash).

## Failover considerations
- **Split brain** across regions: use a third-region witness / consensus to decide which region is primary.
- **Capacity**: each surviving region must absorb failed region's load (N+1 planning; at 3 regions, run each at ≤ 66%).
- **Thundering herd** on failover: cache warm-up, gradual traffic shift.
- **Practice**: regular region evacuation drills (Netflix Chaos Kong, Google DiRT).
- **Dependencies**: a region-local stack must not depend synchronously on another region's control plane (static stability).

## Static stability
Systems should keep working during an outage without making changes (e.g., pre-provisioned capacity in each AZ/region, no reliance on the control plane to scale up during failure).

## Consistency UX tricks
- Read-your-writes via sticky routing to home region for a short window after writes.
- Session tokens carrying a minimum version/timestamp (Cosmos DB session consistency).
- Optimistic UI updates.

## Cost
- Cross-region egress ($0.02/GB typical) adds up for replication-heavy designs.
- Duplicate infrastructure; tooling for multi-region deploys.

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. How many regions and what utilization for N+1 resilience?</b></summary>

With 3 regions, if one fails the other two must carry its share, so each should run at **≤ 66%** of capacity (2/3). With N regions, plan each at ≤ (N−1)/N utilization. More regions lower the headroom you need per region.

</details>

<details>
<summary><b>2. Explain geo-partitioning and why it reduces latency and conflicts.</b></summary>

Each user or tenant has a home region where their data is written and stored. Their requests are served locally (low latency) with no cross-region write coordination. Because a record is normally written in only one region, write conflicts are rare. It also helps with data-residency laws.

</details>

<details>
<summary><b>3. What is static stability and why does it matter in a region outage?</b></summary>

A statically stable system keeps working through a failure *without needing to change anything*: no scaling up, no new config from a control plane. In a region outage control planes are often the first thing to break, so systems that already have spare capacity and cached config survive, while ones that depend on reacting don't.

</details>

---

[⬅️ Event Sourcing & CQRS](07-event-sourcing-cqrs.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Resilience Patterns & Failure Engineering ➡️](09-resilience-patterns.md)

<!-- enriched:v1 -->
