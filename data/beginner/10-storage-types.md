# 10 — Storage Types: Block, File, Object

> **⚡ In one sentence:** Block storage is a raw disk for one machine (good for databases), file storage is a shared network drive, and object storage (S3) is an infinitely large, cheap bucket of files accessed over HTTP (good for images, videos and backups).
>
> **🧩 Think of it like…** Block storage is your own hard drive, file storage is the office shared drive everyone mounts, and object storage is a giant self-storage warehouse: you hand over a box with a label and get it back by label, but you can't rearrange what's inside a box in place.


## 🤔 Why it matters
Choosing the right storage abstraction affects cost, performance and scalability —
e.g., storing user videos in a relational DB is a classic mistake.

## Block storage
- Raw volumes split into fixed-size blocks; the OS puts a filesystem on top.
- Low latency, high IOPS; attached to one machine (usually).
- Examples: AWS EBS, GCP Persistent Disk, SAN, local NVMe SSD.
- Use for: databases, VM boot disks, anything needing a filesystem with random writes.

## File storage
- Hierarchical directories and files, shared over a network (NFS, SMB).
- Multiple machines can mount the same filesystem.
- Examples: AWS EFS, Azure Files, NetApp, HDFS (distributed FS).
- Use for: shared content, legacy apps, home directories, ML datasets.

## Object storage
- Flat namespace of **objects** (data + metadata + unique key) in **buckets**, accessed via HTTP API.
- Virtually unlimited scale, very high durability (S3: 11 nines), cheap; higher latency than block.
- Objects are generally immutable (replace whole object; no in-place edits).
- Examples: AWS S3, Google Cloud Storage, Azure Blob, MinIO, Ceph.
- Use for: images, videos, backups, logs, data lakes, static websites.
- Features: versioning, lifecycle rules (move to cold tier), presigned URLs, multipart upload, event notifications.

## Comparison
| | Block | File | Object |
|---|-------|------|--------|
| Access | OS block device | POSIX file paths | HTTP API (PUT/GET) |
| Latency | Lowest (µs–ms) | Low–medium | Medium (10s of ms) |
| Scale | One volume (TBs) | Large | Practically unlimited |
| Sharing | Single host typically | Many hosts | Global |
| Cost | $$$ | $$ | $ |
| Mutability | In-place | In-place | Whole-object replace |

## Storage tiers (temperature)
| Tier | Example | Access pattern |
|------|---------|----------------|
| Hot | S3 Standard, SSD | Frequent |
| Warm | S3 Infrequent Access | Monthly |
| Cold | S3 Glacier | Rare, minutes-hours retrieval |
| Archive | Glacier Deep Archive, tape | Compliance; hours retrieval |

## Durability vs availability
- **Durability**: probability data is not lost (replication, erasure coding).
- **Availability**: probability you can access it right now.
- **RAID**: RAID 0 (striping, no redundancy), RAID 1 (mirroring), RAID 5/6 (parity), RAID 10 (mirror+stripe).
- **Erasure coding** (e.g., Reed-Solomon 6+3): splits data into data+parity chunks; survives losing some chunks with less overhead than 3× replication.

## Pattern: metadata in DB, bytes in object storage
```
Upload → App → S3 (bytes at key users/42/photos/abc.jpg)
             → DB row: {photo_id, user_id, s3_key, size, created_at}
Serve  → CDN → S3
```

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. Why shouldn't you store videos as BLOBs in PostgreSQL?</b></summary>

Huge BLOBs bloat the database: backups, replication and vacuuming all slow down, buffer-pool memory fills with video bytes instead of hot rows, and every video download consumes a database connection. Object storage is far cheaper per GB, scales without limit, streams efficiently, and sits behind a CDN. Keep only metadata and the object key in the database.

</details>

<details>
<summary><b>2. What's the difference between durability and availability?</b></summary>

**Durability**: will my data still exist? (S3: 99.999999999%.) **Availability**: can I reach it right now? (S3 Standard: about 99.99%.) Data can be perfectly durable yet briefly unavailable during an outage.

</details>

<details>
<summary><b>3. Why does erasure coding save space compared to 3× replication?</b></summary>

3× replication stores 3 full copies (200% overhead) to survive 2 losses. Reed-Solomon 6+3 splits data into 6 pieces and adds 3 parity pieces: it survives any 3 losses with only 50% overhead. The trade-off is CPU for encoding and slower reconstruction.

</details>

---

[⬅️ Proxies: Forward and Reverse](09-proxies.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Back-of-the-Envelope Estimation ➡️](11-back-of-envelope-estimation.md)

<!-- enriched:v1 -->
