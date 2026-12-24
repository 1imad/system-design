# System Design: End to End

A complete system design course, from the basics to advanced distributed systems, with animated diagrams, real-world case studies and self-check quizzes. Read it as Markdown on GitHub, or run the small learning site to track your progress.

<p align="center">
  <img src="data/assets/consistent-hashing.svg" alt="Animated consistent hashing ring" width="49%"/>
  <img src="data/assets/raft-election.svg" alt="Animated Raft leader election" width="49%"/>
</p>

## What's inside

| Level | Topics | Case studies | Covers |
|-------|:------:|:------------:|--------|
| [🌱 Beginner](data/beginner) | 13 | 3 | Networking, APIs, databases, caching, load balancing, CDNs, estimation |
| [🚀 Intermediate](data/intermediate) | 17 | 11 | Replication, sharding, consistent hashing, CAP, queues, rate limiting, microservices |
| [🧠 Advanced](data/advanced) | 17 | 10 | Consensus, distributed transactions, clocks, storage engines, streaming, multi-region, SRE, ML systems |

Every lesson includes:

- **⚡ a one-sentence summary** and **🧩 an everyday analogy**
- **🎬 animated diagrams** of the key mechanisms (52 in total)
- **🗺️ architecture diagrams** for every case study (Mermaid)
- **🧠 quiz questions** with answers you reveal by clicking

Start at the course index: **[data/README.md](data/README.md)**.

## The learning site (`lms/`)

A React + Vite app that turns the Markdown into a course:

- Progress tracking saved in your browser (localStorage), with export and import
- Dashboard with per-level progress, a resume button and a "review later" list
- Quiz self-rating, full-text search, a table of contents for each lesson, light and dark themes

```bash
cd lms
npm install
npm run dev        # http://localhost:5173
```

`npm run build` writes a static site to `lms/dist` that you can host anywhere. See [lms/README.md](lms/README.md).

### Publish it with GitHub Pages

The workflow in [.github/workflows/deploy-lms.yml](.github/workflows/deploy-lms.yml) builds and deploys the site on every push to `main`. To turn it on, open the repository's **Settings → Pages** and set **Source** to **GitHub Actions**.

## Viewing tips

- **On GitHub:** the animations and Mermaid diagrams render with nothing to install.
- **In VS Code:** open a lesson and press `Cmd+Shift+V` (`Ctrl+Shift+V` on Windows and Linux). Install the recommended *Markdown Preview Mermaid Support* extension to see the architecture diagrams.

## Repository layout

```
data/
  beginner/ intermediate/ advanced/   lessons, plus a case-studies/ folder in each
  assets/                             animated SVG diagrams
  README.md                           course index and learning path
lms/                                  React + Vite learning site
.github/workflows/                    GitHub Pages deployment
```
