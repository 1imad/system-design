# 01 — Distributed Consensus

> **⚡ In one sentence:** Consensus algorithms (Raft, Paxos) let a group of machines agree on one ordered log of decisions even when some crash. A majority must agree on every step, so 5 nodes survive 2 failures.
>
> **🧩 Think of it like…** A committee that only passes a motion when more than half the members vote yes and record it in their minutes. If the chair faints, members who stop hearing from the chair call an election, and whoever wins a majority takes over.


## 🤔 Why it matters
Leader election, replicated state machines, distributed locks, configuration stores, and
strongly consistent databases all reduce to **consensus**: getting a set of nodes to agree on
a value (or a sequence of values) despite crashes and message delays.

## Properties
- **Agreement**: all correct nodes decide the same value.
- **Validity**: the decided value was proposed by some node.
- **Termination**: every correct node eventually decides.
- **Integrity**: decide at most once.

## Impossibility & system models
- **FLP (1985)**: in a fully asynchronous system with even one crash failure, no deterministic algorithm guarantees termination. Practical systems escape via **partial synchrony** (timeouts) and randomization: safety always, liveness when the network behaves.
- **Failure models**: crash-stop, crash-recovery, omission, **Byzantine** (arbitrary/malicious).
- **Quorum size**: crash-tolerant consensus needs **2f + 1** nodes to tolerate f failures (majority). Byzantine needs **3f + 1**.
  - 3 nodes tolerate 1 failure, 5 tolerate 2. Even sizes add no tolerance (4 tolerates 1).

## Replicated state machine (RSM)
If all replicas start in the same state and apply the same deterministic commands in the same order, they stay identical. Consensus agrees on the **log order**.
```
Client → Leader → append to log → replicate to followers → majority ack → commit → apply to state machine → respond
```

## Paxos (Lamport)
**Roles**: proposers, acceptors, learners.
**Single-decree Paxos, two phases:**
1. **Prepare(n)**: proposer picks unique ballot n, sends to acceptors. Acceptor promises not to accept ballots < n and returns any value it already accepted (with its ballot).
2. **Accept(n, v)**: if a majority promised, proposer sends v = value of highest-ballot accepted response (or its own if none). Acceptors accept unless they've promised a higher ballot. Majority accepted → chosen.
- **Multi-Paxos**: elect a stable leader to skip phase 1 for subsequent slots → one round trip per command.
- Variants: Fast Paxos, Cheap Paxos, EPaxos (leaderless, commutative commands), Flexible Paxos (phase-1 and phase-2 quorums need only intersect each other).
- Used in: Google Chubby, Spanner (per-shard Paxos groups), Megastore, Azure Storage.

## Raft (Ongaro & Ousterhout, 2014)

<p align="center"><img src="../assets/raft-election.svg" alt="Animated: Raft leader crashes, a follower times out, wins a majority vote and becomes leader" width="100%"/></p>

<p align="center"><sub>🎬 Raft leader crashes, a follower times out, wins a majority vote and becomes leader</sub></p>

Designed for understandability; equivalent in power to Multi-Paxos.
**States**: follower, candidate, leader. **Terms**: monotonically increasing epochs.

**Leader election**
- Followers expect heartbeats; on election timeout (randomized 150–300 ms), become candidate, increment term, vote for self, request votes.
- A node grants at most one vote per term, and only to candidates whose log is **at least as up-to-date** (last term, then last index).
- Majority votes → leader. Randomized timeouts make split votes rare.

**Log replication**
- Leader appends entry, sends `AppendEntries(term, prevLogIndex, prevLogTerm, entries, leaderCommit)`.
- Follower rejects if its log doesn't match at prevLogIndex/term → leader backs up and resends (log matching property).
- Entry committed once stored on a majority **in the leader's current term**; then applied.

**Safety properties**: election safety (≤1 leader per term), leader append-only, log matching, leader completeness (committed entries appear in all future leaders), state machine safety.

**Practicalities**
- **Membership changes**: joint consensus or single-server changes.
- **Log compaction**: snapshots + truncation; InstallSnapshot RPC.
- **Linearizable reads**: go through the log, or **ReadIndex** (confirm leadership with a heartbeat round), or **leader leases** (relies on bounded clock drift).
- **Pre-vote** extension prevents disruptive elections from partitioned nodes.

Used in: etcd, Consul, CockroachDB, TiKV, YugabyteDB, Kafka KRaft, RabbitMQ quorum queues, MongoDB (Raft-like), Redpanda, NATS JetStream.

## ZAB (ZooKeeper Atomic Broadcast)
Primary-backup atomic broadcast with epochs; guarantees total order of state updates; recovery phase syncs followers to the new leader's history. ZooKeeper offers linearizable writes, sequentially consistent reads (use `sync` for latest).

## Viewstamped Replication
Predates Paxos-in-practice (1988, revisited 2012); similar to Raft (views ≈ terms).

## Byzantine Fault Tolerance
- **PBFT** (Castro & Liskov, 1999): 3f + 1 nodes, three phases (pre-prepare, prepare, commit), O(n²) messages.
- **Tendermint, HotStuff** (linear communication, used by Diem/Aptos), blockchains (Nakamoto consensus = probabilistic, proof-of-work/stake).
- Needed when nodes may be malicious (cross-organization systems); rarely needed inside one company's datacenter.

## Performance considerations
- Each write needs a majority round trip → latency = RTT to the median-fastest follower. Cross-region consensus costs 50–200 ms per write.
- Throughput: batching and pipelining entries; Multi-Raft (many Raft groups, one per shard/range) for horizontal scale (CockroachDB, TiKV).
- Leader is a bottleneck per group; place leaders near writers (leaseholder placement).

## What consensus is for (and not for)
✅ Metadata, configuration, leader election, locks, small critical state, ordering for replicated DBs.
❌ Don't run all bulk data through a single consensus group — partition it.

## 🎤 Interview tips
- Know Raft's election + log replication well enough to whiteboard.
- Explain why 5 nodes and not 4; why reads need ReadIndex or leases for linearizability.

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. Why must a Raft candidate's log be at least as up-to-date as the voter's?</b></summary>

A committed entry is stored on a majority. Any candidate needs votes from a majority too, and two majorities always overlap in at least one node. Because voters refuse candidates whose logs are behind their own, the winner is guaranteed to hold every committed entry, so committed data is never lost by electing the wrong leader.

</details>

<details>
<summary><b>2. What does FLP say, and how do real systems work around it?</b></summary>

FLP proves that in a fully asynchronous network (no time bounds), no deterministic algorithm can guarantee consensus terminates if even one node may crash, because you can't tell "crashed" from "slow". Real systems keep **safety** always, and get **liveness** by assuming the network is *eventually* timely: timeouts, randomized election delays, and leaders that make progress whenever things calm down.

</details>

<details>
<summary><b>3. How many nodes do you need to tolerate 2 Byzantine failures?</b></summary>

Byzantine tolerance needs **3f + 1** nodes, so for f = 2 that's **7 nodes** (quorums of 2f + 1 = 5).

</details>

---

⬅️ _start of level_ &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Distributed Transactions ➡️](02-distributed-transactions.md)

<!-- enriched:v1 -->
