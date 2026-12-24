# 13 — Blob & Media Storage, Uploads, Processing

> **⚡ In one sentence:** Big files should go straight from the user to object storage via presigned URLs, then be processed in the background (thumbnails, transcoding) and served through a CDN. Your app servers only handle small metadata messages.
>
> **🧩 Think of it like…** Instead of a courier bringing a sofa through your office reception (the API server), reception hands them a pass to the loading dock (presigned URL). The sofa goes straight to the warehouse, and reception just records that it arrived.

<p align="center"><img src="../assets/presigned-upload.svg" alt="Animated: client gets a presigned URL, uploads straight to S3, and a worker processes the file" width="100%"/></p>

<p align="center"><sub>🎬 client gets a presigned URL, uploads straight to S3, and a worker processes the file</sub></p>


## 🤔 Why it matters
Photos, videos, documents, and backups dominate storage and bandwidth. Handling them well
means: never route large bytes through your app servers if you can avoid it.

## Direct-to-storage uploads with presigned URLs
```
1. Client → API: "I want to upload photo.jpg (4 MB)"
2. API → validates, creates metadata row (status=PENDING), returns presigned PUT URL (expires in 15 min)
3. Client → PUT bytes directly to S3
4. S3 → event notification → queue → processing worker
5. Worker → validates, generates thumbnails, updates metadata (status=READY)
```
- App servers stay light; S3 handles bandwidth.
- Presigned GET URLs or signed CDN cookies for private downloads.

## Large files: multipart / chunked / resumable uploads
- Split into chunks (5–100 MB), upload in parallel, retry failed chunks only.
- S3 Multipart Upload; Google resumable uploads; tus.io protocol.
- **Content-defined chunking** + hashing for dedup (Dropbox-style sync — see file sync case study).
- Verify integrity with checksums (MD5/SHA-256/CRC32C per part).

## Media processing pipeline
```
Upload → raw bucket → event → queue → workers:
   ├─ validate & virus scan
   ├─ extract metadata (EXIF, duration)
   ├─ image: resize to multiple sizes, convert to WebP/AVIF, strip EXIF GPS
   ├─ video: transcode to multiple bitrates/resolutions (H.264/H.265/VP9/AV1)
   │        segment for HLS/DASH, generate thumbnails/previews
   ├─ moderation (ML classifiers)
   └─ write outputs → processed bucket → CDN
Metadata DB updated at each step; DAG orchestrated (e.g., Step Functions, Temporal, Airflow)
```
- Use **idempotent** steps — workers will retry.
- Spot/preemptible instances or GPUs for transcoding cost efficiency.
- On-the-fly image resizing at the edge (Cloudinary, imgix, Thumbor) instead of pre-generating every size.

## Adaptive bitrate streaming (ABR)

<p align="center"><img src="../assets/adaptive-bitrate.svg" alt="Animated: player switches video quality per segment as bandwidth drops and recovers" width="100%"/></p>

<p align="center"><sub>🎬 player switches video quality per segment as bandwidth drops and recovers</sub></p>

- Video split into 2–10 s segments at several bitrates; a **manifest** (`.m3u8` HLS, `.mpd` DASH) lists them.
- The player measures bandwidth and switches quality per segment.
- Served from CDN as ordinary cacheable files.

## Storage cost management
- Lifecycle policies: hot → infrequent access → archive.
- Delete orphaned uploads (PENDING older than 24h).
- Dedup by content hash.
- Erasure coding in the storage layer (vs 3× replication).
- Compress where possible; modern codecs (AVIF, AV1) cut bytes significantly.

## Metadata design
```
media(id, owner_id, bucket, key, content_type, size_bytes, sha256,
      width, height, duration_ms, status, created_at, variants JSONB)
```

## Security
- Validate content type by magic bytes, not extension.
- Size limits enforced in the presigned policy.
- Malware scanning, image re-encoding (strip payloads), private buckets by default.
- Signed URLs with short expiry for private content.

## 🎤 Interview tips
- Always split metadata (DB) from bytes (object storage + CDN).
- Mention presigned URLs and async processing.

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. Why upload directly to S3 rather than through your API?</b></summary>

Streaming gigabytes through API servers ties up their bandwidth, memory and connections, and adds a slow, expensive hop. Object storage is built for massive parallel uploads with multipart support. A presigned URL grants time-limited permission for one exact object, so the API stays light and secure.

</details>

<details>
<summary><b>2. How do resumable uploads handle a dropped connection at 80%?</b></summary>

The file was split into parts or chunks and the server tracks which ones it has received. On reconnect, the client asks for the upload status (or lists uploaded parts) and sends only the missing ~20%, then calls "complete". Nothing already received is re-sent.

</details>

<details>
<summary><b>3. Explain how adaptive bitrate streaming works.</b></summary>

The video is encoded at several qualities (for example 240p–1080p) and cut into short segments, with a manifest listing them all. The player keeps measuring download speed and buffer level, and before fetching each segment it picks the highest quality it can download in time. Quality may dip in a tunnel, but playback doesn't stall.

</details>

---

[⬅️ Search & Indexing](12-search-indexing.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Realtime Communication ➡️](14-realtime-communication.md)

<!-- enriched:v1 -->
