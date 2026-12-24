# Case Study — File Storage & Sync (Dropbox / Google Drive)

> **🎯 The challenge in one line:** Keep files in sync across devices by splitting them into hashed chunks and uploading only chunks the server doesn't already have. A per-folder change journal tells other devices what to download.

## 🗺️ Architecture at a glance

```mermaid
flowchart LR
  D1["💻 Laptop<br/>watcher · chunker"] --> MS["Metadata service"]
  D1 --> BS["Block service"] --> BLK[("🪣 Block store<br/>key = SHA-256")]
  MS --> MDB[("🗄️ Metadata DB<br/>files · versions · journal")]
  MS --> NS["🔔 Notification service"] -- "namespace changed" --> D2["📱 Phone"]
  D2 --> MS
  D2 --> BS
```

<p align="center"><img src="../../assets/delta-sync.svg" alt="Animated: only the one edited chunk is uploaded; the rest are already in the cloud" width="100%"/></p>

<p align="center"><sub>🎬 only the one edited chunk is uploaded; the rest are already in the cloud</sub></p>


## 1. Requirements
**Functional**: upload/download files, sync across devices automatically, share files/folders, version history, offline edits.
**Non-functional**: never lose data (high durability), efficient bandwidth (only send changes), consistency of file metadata, scale to billions of files.

## 2. Estimation
50M DAU, 500M users, avg 10 GB/user → 5 EB total; uploads dominated by small changes.

## 3. Key idea: chunking + dedup
- Split files into blocks (~4 MB fixed, or **content-defined chunking** with rolling hash like Rabin fingerprinting so an insert doesn't shift every block).
- Each block identified by its **SHA-256 hash**; store blocks in object storage keyed by hash (content-addressed).
- A file version = ordered list of block hashes.
- **Delta sync**: client only uploads blocks the server doesn't have → huge bandwidth savings; global dedup across users (with privacy considerations).

## 4. Architecture
```
Desktop/mobile client:
  - file watcher, chunker, local metadata DB (SQLite), upload/download queues
       │
       ├─► Metadata service (API) ─► Metadata DB (sharded MySQL/Postgres: namespaces, files, versions, block lists)
       │                           ─► Notification service (long-poll/WebSocket: "namespace X changed, new cursor")
       └─► Block service ─► Block storage (S3 / Magic Pocket) keyed by hash
```
Upload flow:
1. Client chunks file, computes hashes.
2. `commit(file, [h1,h2,h3], base_version)` → server responds "missing h2".
3. Client uploads h2 to block service.
4. Client retries commit → server creates new version atomically, bumps namespace journal cursor.
5. Notification service tells other devices → they fetch the journal since their cursor → download missing blocks.

## 5. Metadata model
```
namespaces(ns_id, owner)                    -- a user's root or shared folder
journal(ns_id, seq, file_path, version_id, op)  -- append-only change log per namespace (sync cursor)
files(ns_id, path, latest_version_id, ...)
versions(version_id, file_id, block_hashes[], size, created_at, author_device)
blocks(hash, size, storage_location, refcount)
```
Shard by namespace ID so all of a folder's metadata is co-located (strong consistency within namespace).

## 6. Conflicts
Two devices edit the same file offline → server accepts the first commit (version check fails for the second) → second becomes "file (conflicted copy).docx". Google Docs avoids this for native docs via realtime collaboration (OT — see advanced case study).

## 7. Deep dives
- **Durability**: blocks replicated/erasure-coded across zones; Dropbox's Magic Pocket built in-house storage.
- **Sharing**: ACLs per namespace; shared folder mounted into multiple users' trees.
- **Versioning & trash**: keep old versions for N days; garbage-collect unreferenced blocks via refcounts / mark-and-sweep.
- **Large-scale notifications**: millions of long-poll connections; send only "something changed + cursor".
- **Security**: encryption at rest, per-block keys optional; client-side encryption for zero-knowledge products.
- **Bandwidth**: compression, LAN sync between local devices, throttle.

## 8. ⚖️ Trade-offs
Fixed vs content-defined chunk size; cross-user dedup (saves storage, leaks "does this file exist" info); strong consistency in metadata vs scaling.

---

[⬅️ All case studies](README.md) &nbsp;·&nbsp; [🏠 Index](../../README.md)

<!-- enriched:v1 -->
