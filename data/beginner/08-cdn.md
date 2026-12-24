# 08 — Content Delivery Networks (CDN)

> **⚡ In one sentence:** A CDN keeps copies of your images, videos and scripts on servers all over the world, so each user downloads from somewhere nearby instead of from your one origin server.
>
> **🧩 Think of it like…** Instead of every customer driving to the central warehouse, the company stocks local corner shops. The first customer in a town may wait while stock is fetched; everyone after picks it up around the corner.

<p align="center"><img src="../assets/cdn-edge.svg" alt="Animated: first Tokyo user misses and fetches from origin; next Tokyo user hits the local edge" width="100%"/></p>

<p align="center"><sub>🎬 first Tokyo user misses and fetches from origin; next Tokyo user hits the local edge</sub></p>


## 🤔 Why it matters
Light in fiber travels ~200,000 km/s; a London↔Sydney round trip is ~250 ms before any
processing. A CDN puts copies of content in **edge locations (PoPs)** near users, cutting
latency and offloading origin servers.

## How it works
```
User (Tokyo) ──► Edge PoP (Tokyo) ──hit──► return cached file
                        │ miss
                        ▼
                 Origin Shield / Regional cache
                        │ miss
                        ▼
                 Origin (S3 / web servers, Virginia)
```
Users reach the nearest PoP through **GeoDNS** or **Anycast**.

## Push vs Pull CDN
| | Pull | Push |
|---|------|------|
| How | Edge fetches from origin on first miss, caches per TTL | You upload content to CDN ahead of time |
| Pros | Easy, only popular content is stored | Full control, no first-request miss |
| Cons | First request slow, origin hit on expiry | You manage uploads/expiry; storage cost |
| Good for | Websites with lots of content, high traffic | Small sites, large rarely changing files, releases |

## What to put on a CDN
- Static assets: JS, CSS, images, fonts
- Video segments (HLS/DASH), software downloads
- Cacheable API responses (public data)
- Entire static sites (JAMstack)

## Cache control at the edge
- Respect `Cache-Control`/`s-maxage` from origin.
- **Cache key**: URL + selected headers/query params/cookies. Too many variants → low hit rate.
- **Invalidation / purge**: API call to remove a path (may take seconds–minutes globally).
- **Versioned file names** (`app.3f9a1c.js`) — best practice: cache forever (`max-age=31536000, immutable`) and change the name on deploy, no purge needed.

## Edge features beyond caching
- TLS termination close to users
- DDoS protection, WAF, bot management
- Image optimization/resizing on the fly
- Edge compute (Cloudflare Workers, Lambda@Edge) — auth, A/B tests, personalization
- Compression (gzip, Brotli), HTTP/2 & HTTP/3
- Signed URLs / signed cookies for private content

## ⚖️ Trade-offs
- Cost (egress pricing), stale content risk, invalidation delays.
- Dynamic/personalized content gets little benefit (though connection reuse to origin still helps).

## 🌍 Real-world
- Netflix Open Connect: Netflix places its own cache appliances inside ISPs.
- Major CDNs: Akamai, Cloudflare, Fastly, CloudFront, Google Cloud CDN.

## 🎤 Interview tips & pitfalls
- For anything with images/video, put a CDN in front of object storage.
- Mention versioned asset names instead of purges.

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. Why is a pull CDN usually the default?</b></summary>

It needs almost no work: point the CDN at your origin and it fetches and caches whatever users actually request. Unpopular content never occupies edge storage. Push CDNs require you to upload and manage content and expiry yourself.

</details>

<details>
<summary><b>2. How do versioned file names avoid invalidation problems?</b></summary>

If the file name contains a content hash (`app.3f9a1c.js`), any change produces a new URL. You can cache each file forever (`immutable`), and deploying simply references the new names. There's nothing to purge, and no user ever gets a mismatched old file.

</details>

<details>
<summary><b>3. What is an origin shield and why use one?</b></summary>

An extra caching tier between the many edge PoPs and your origin. When 200 edges all miss the same file, only the shield fetches it from origin, which protects the origin from load spikes and increases the overall hit ratio.

</details>

---

[⬅️ Caching Basics](07-caching-basics.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Proxies: Forward and Reverse ➡️](09-proxies.md)

<!-- enriched:v1 -->
