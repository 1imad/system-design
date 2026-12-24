# 01 — What Is System Design?

> **⚡ In one sentence:** System design is choosing the parts (servers, databases, caches, queues) and how they connect, so a product stays fast, reliable and affordable as it grows from 10 users to 10 million.
>
> **🧩 Think of it like…** Cooking dinner for your family is programming. Running a restaurant chain that serves 10,000 meals an hour, with no food poisoning when a fridge breaks, is system design.

<p align="center"><img src="../assets/request-lifecycle.svg" alt="Animated: a request travels client → load balancer → app → cache/DB and back" width="100%"/></p>

<p align="center"><sub>🎬 a request travels client → load balancer → app → cache/DB and back</sub></p>


## 🤔 Why it matters
Writing code that works on one laptop is a programming problem. Making that code serve
millions of users, survive hardware failures, stay fast, and remain affordable is a
**system design** problem. System design is the practice of choosing components
(servers, databases, caches, queues, networks) and arranging them so that a product
meets its requirements.

## 🧱 Core concepts

### Functional vs non-functional requirements
| Type | Question it answers | Examples |
|------|--------------------|----------|
| **Functional** | *What* does the system do? | "Users can upload a photo", "Users can follow others", "Send a notification when a message arrives" |
| **Non-functional** | *How well* does it do it? | Latency < 200 ms p99, 99.99% availability, handles 10k writes/s, data retained 5 years, GDPR compliant |

Non-functional requirements (also called quality attributes, or "-ilities") drive almost
all architectural decisions:

- **Scalability** – ability to handle growing load by adding resources.
- **Availability** – fraction of time the system is usable.
- **Reliability** – the system keeps doing the right thing despite faults.
- **Latency / Performance** – how fast a single request completes.
- **Throughput** – how many requests per unit of time.
- **Consistency** – whether every reader sees the same, latest data.
- **Durability** – committed data is not lost.
- **Maintainability** – ease of operating, understanding, and changing the system.
- **Security** – confidentiality, integrity, availability against attackers.
- **Cost efficiency** – value per dollar of infrastructure and engineering time.
- **Observability** – ability to understand internal state from outputs.

### Latency vs throughput
- **Latency**: time to do one thing (ms per request).
- **Throughput**: things done per time (requests per second).
- A highway analogy: latency = how long one car takes to drive the road; throughput = cars per hour. Adding lanes raises throughput, not speed.
- Aim for **maximal throughput with acceptable latency**.

### Performance vs scalability
- A *performance* problem: the system is slow for a single user.
- A *scalability* problem: the system is fast for one user but slow under heavy load.

### The basic building blocks
```
  Client (browser/mobile)
        │
        ▼
     DNS ──► CDN (static assets)
        │
        ▼
  Load Balancer
        │
   ┌────┴────┐
   ▼         ▼
 App Server  App Server   (stateless)
   │   │        │
   │   └─► Cache (Redis/Memcached)
   │
   ├─► Database (primary + replicas)
   ├─► Object storage (S3)
   └─► Message queue ──► Workers
```

### Trade-offs are the whole game
There is no "best" architecture, only trade-offs:
- Consistency ↔ availability ↔ latency
- Simplicity ↔ flexibility
- Cost ↔ performance
- Time-to-market ↔ long-term scalability
- Read optimisation ↔ write optimisation

A good designer **names the trade-off explicitly**: "I'm choosing eventual consistency
for the like counter because a few seconds of staleness is acceptable and it lets us
scale writes horizontally."

## 🌍 Real-world framing
- Twitter's early "fail whale" was a scalability problem (monolithic Rails app + single MySQL).
- Netflix moved to AWS microservices after a 2008 database corruption took DVD shipping down for 3 days — an availability/reliability driver.
- Amazon found every 100 ms of latency cost ~1% in sales — latency is a business requirement.

## 🎤 Interview tips & pitfalls
- Always **clarify requirements first**; never start drawing boxes immediately.
- Quantify: "How many daily active users? Read/write ratio? Data size?"
- Pitfall: designing for Google scale when the problem is 1,000 users. Over-engineering is a failure mode too.
- Pitfall: ignoring non-functional requirements; they determine the design.

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. Give two functional and three non-functional requirements for a food-delivery app.</b></summary>

**Functional:** customers can browse restaurants and place an order; couriers can see and accept delivery jobs. **Non-functional:** order placement p99 < 300 ms; 99.95% availability at dinner peak; a courier's location on the map is at most 5 seconds stale.

</details>

<details>
<summary><b>2. Explain the difference between latency and throughput with an example.</b></summary>

Latency is how long *one* thing takes; throughput is how many things finish per second. A pizza oven bakes one pizza in 5 minutes (latency), but if it fits 6 at once it outputs 72 pizzas/hour (throughput). A bigger oven raises throughput without making any single pizza faster.

</details>

<details>
<summary><b>3. Why might a system be performant but not scalable?</b></summary>

A system can answer one request in 20 ms yet fall over at 10,000 concurrent users. A single database lock, a fixed-size thread pool, or one server that can't be replicated all become bottlenecks only under load. Performance is speed for one user; scalability is keeping that speed as load grows.

</details>

---

⬅️ _start of level_ &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Networking Basics ➡️](02-networking-basics.md)

<!-- enriched:v1 -->
