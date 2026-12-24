# Case Study — Collaborative Document Editor (Google Docs / Figma / Notion)

> **🎯 The challenge in one line:** Let many people edit one document at the same time and always converge on the same result. Use Operational Transformation through a central server, or CRDTs, plus snapshots and an operation log for history.

## 🗺️ Architecture at a glance

```mermaid
sequenceDiagram
  participant A as Alice
  participant S as Collab server (doc owner)
  participant B as Bob
  A->>A: type "X" at pos 5 (apply locally)
  B->>B: delete pos 3 (apply locally)
  A->>S: insert(5,"X") @rev 10
  B->>S: delete(3) @rev 10
  S->>S: order: insert = rev 11, delete = rev 12<br/>transform delete against insert
  S-->>B: insert(5,"X") transformed → insert(4,"X")
  S-->>A: delete(3)
  Note over A,B: both documents are now identical
```


## 1. Requirements
**Functional**: multiple users edit the same document simultaneously; see others' cursors & selections; offline editing with later sync; version history; comments; permissions.
**Non-functional**: low-latency local edits (instant), convergence (all users end with the same document), no lost edits, scale to many docs (most docs have few concurrent editors; some have hundreds of viewers).

## 2. The core problem: concurrent edits
User A inserts "X" at position 5 while user B deletes position 3. Naively applying operations by index on each replica diverges.

### Operational Transformation (OT)
- Each operation is transformed against concurrent operations so intent is preserved: `transform(insert(5,'X'), delete(3)) → insert(4,'X')`.
- Typically requires a **central server** to impose a total order (Google Docs, Jupiter protocol): clients send ops with the revision they're based on; server transforms against ops since then, assigns new revision, broadcasts.
- Proven at scale; transformation functions are tricky to get right for rich text.

### CRDTs
- Each character/element has a unique, ordered ID (e.g., Lamport timestamp + site ID); inserts reference neighbors by ID, not index → operations commute.
- Sequence CRDTs: RGA, YATA (Yjs), Fugue, Automerge's RGA variant.
- ✅ Peer-to-peer & offline-friendly, no central transform logic. ❌ Metadata overhead (tombstones), memory — mitigated by modern implementations (Yjs, Automerge 2, Loro).
- Figma uses a server-authoritative, CRDT-inspired approach on object properties (LWW per property) — simpler than text CRDTs.

## 3. Architecture
```
Client (local doc model, applies ops immediately = optimistic)
   ⇄ WebSocket ⇄ Collaboration server (owns doc session; one authoritative instance per doc — routed by doc_id via consistent hashing / session registry)
        ├─ sequences/transforms ops (OT) or merges updates (CRDT)
        ├─ broadcasts to other clients in the session
        ├─ appends ops to Operation log (durable; Kafka/DB)
        └─ periodic snapshots → Document store (object storage / DB)
   Presence service (cursors, selections; ephemeral, not persisted)
   Permissions service, comments service, search indexer (async from snapshots)
```

## 4. Key details
- **Document loading**: latest snapshot + ops since snapshot.
- **Version history**: snapshots at intervals + op log; named versions.
- **Offline**: client queues ops; on reconnect, rebases (OT) or merges (CRDT).
- **Session ownership**: a document's live session pinned to one server for ordering; failover reloads from snapshot + log.
- **Cursors/presence**: high-frequency, lossy updates throttled (e.g., 20/s), not stored.
- **Large audiences**: fan-out via pub/sub; read-only viewers get batched updates.
- **Undo/redo**: per-user undo stacks transforming against others' ops.
- **Permissions**: checked at session join and per op (viewer vs commenter vs editor).

## 5. Scaling
- Millions of docs, but per-doc concurrency is small → shard sessions by doc_id across collaboration servers.
- Hot docs (company all-hands doc): dedicated capacity; separate fan-out tier.
- Compaction of op logs into snapshots.

## 6. ⚖️ Trade-offs
OT (central server, mature, compact) vs CRDT (offline/p2p, more metadata); server-authoritative vs local-first; snapshot frequency vs load time.

---

[⬅️ All case studies](README.md) &nbsp;·&nbsp; [🏠 Index](../../README.md)

<!-- enriched:v1 -->
