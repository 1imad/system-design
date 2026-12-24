# Case Study — Video Streaming Platform (YouTube / Netflix)

> **🎯 The challenge in one line:** Upload, transcode into many qualities, and stream through CDNs, so playback starts fast and never buffers. Bandwidth is the dominant cost, so caching near viewers is everything.

## 🗺️ Architecture at a glance

```mermaid
flowchart LR
  UP["⬆️ Upload (resumable)"] --> RAW[("Raw bucket")] --> Q["Kafka"] --> TC["Transcoding DAG<br/>many bitrates · codecs"]
  TC --> PKG["Package HLS/DASH + DRM"] --> OUT[("Processed bucket")]
  OUT --> CDN["🌍 CDN / ISP caches"] --> PL["▶️ Player (ABR)"]
  PL --> API["Playback API<br/>auth · manifest URL"]
  TC --> META[("Video metadata")]
```

<p align="center"><img src="../../assets/adaptive-bitrate.svg" alt="Animated: adaptive bitrate player switching quality per segment as bandwidth changes" width="100%"/></p>

<p align="center"><sub>🎬 adaptive bitrate player switching quality per segment as bandwidth changes</sub></p>


## 1. Requirements
**Functional**: upload video, transcode, stream on varying devices/bandwidth, search, view counts, recommendations, comments.
**Non-functional**: smooth playback (low startup time, minimal rebuffering), global scale, high availability, cost-efficient storage & bandwidth (bandwidth dominates cost).

## 2. Estimation
- 5M DAU uploaders? Let's say 500k uploads/day × 300 MB = 150 TB/day raw; transcoded variants ×~2–3.
- 1B views/day × 5 min × ~5 Mbps ≈ enormous egress → must be CDN-served (Netflix ~15% of global downstream traffic at peak historically).

## 3. Upload & processing pipeline
```
Client → Upload service (presigned, resumable multipart) → raw bucket
     → event → Kafka → Transcoding orchestrator (DAG)
         ├─ split into GOP-aligned chunks → parallel transcode workers (many resolutions/bitrates/codecs)
         ├─ audio tracks, subtitles
         ├─ thumbnails, preview sprites
         ├─ content checks (copyright fingerprinting: Content ID, moderation)
         └─ package HLS/DASH segments + manifests, DRM encryption (Widevine/FairPlay/PlayReady)
     → processed bucket → pre-position to CDN for popular content
     → Metadata DB: status=READY; search index; notify uploader
```
- Per-title / per-shot encoding (Netflix) optimizes bitrate ladders per content complexity.

## 4. Playback path
```
Player → API: GET /videos/{id}/play → auth, DRM license URL, manifest URL (signed, nearest CDN)
Player → CDN edge → fetch manifest → fetch segments; ABR algorithm picks bitrate per segment
CDN miss → regional cache → origin (object storage)
```
- **Startup**: start at low bitrate, ramp up; prefetch first segments.
- **CDN strategy**: Netflix Open Connect appliances inside ISPs, filled during off-peak by popularity prediction; YouTube uses Google's edge network.

## 5. Metadata & services
- Video metadata (title, owner, duration, status, variants) — MySQL/Vitess (YouTube), Cassandra (Netflix).
- View counts: event stream → aggregated counters (approximate realtime, exact batch reconciliation).
- Watch history / resume position: write-heavy KV store per user.
- Recommendations: offline training + online candidate generation & ranking.
- Comments: sharded by video_id.

## 6. Deep dives
- **Cost**: storage tiers for long-tail videos (transcode on demand for rarely watched formats); popular content cached everywhere.
- **Live streaming**: RTMP/SRT ingest → realtime transcoding → low-latency HLS/CMAF chunks (2–6 s latency) or WebRTC for sub-second.
- **Resilience**: multi-CDN, client fallbacks, region evacuation (Netflix chaos engineering: Chaos Kong).
- **Copyright**: audio/video fingerprint matching against reference database.

## 7. ⚖️ Trade-offs
Pre-transcode all variants vs on-demand; push vs pull CDN; DRM complexity vs content owner requirements; segment length (latency vs efficiency).

---

[⬅️ All case studies](README.md) &nbsp;·&nbsp; [🏠 Index](../../README.md)

<!-- enriched:v1 -->
