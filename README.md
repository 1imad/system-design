# System Design: End to End

[![Code: MIT](https://img.shields.io/badge/code-MIT-blue.svg)](LICENSE) [![Content: CC BY 4.0](https://img.shields.io/badge/content-CC%20BY%204.0-lightgrey.svg)](data/LICENSE.md)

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
- Anonymous, cookie-free page-view counts with Vercel Web Analytics when hosted on Vercel

```bash
cd lms
npm install
npm run dev        # http://localhost:5173
```

`npm run build` writes a static site to `lms/dist` that you can host anywhere. See [lms/README.md](lms/README.md).

### Deploy to Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2F1imad%2Fsystem-design)

Click the button, or import the repository at [vercel.com/new](https://vercel.com/new), and keep the default settings. The build works with the project's **Root Directory** set to either `lms` (what Vercel picks automatically) or the repository root: [lms/vercel.json](lms/vercel.json) and [vercel.json](vercel.json) cover each case. If you use `lms`, keep **Include files outside the root directory in the Build Step** turned on (the default), because the app reads the lessons from `data/`. Every push to `main` then redeploys the site, and pull requests get preview URLs.

To deploy from your machine instead: `npx vercel` from the repository root (add `--prod` for production).

### Publish it with GitHub Pages (alternative)

Vercel is the main host. If you'd rather use GitHub Pages, set **Settings → Pages → Source** to **GitHub Actions**, then run the [deploy workflow](.github/workflows/deploy-lms.yml) from the **Actions** tab. It runs only when started by hand, so the same pages aren't published on two domains (which splits search ranking).

### Search engine optimisation

Every page is pre-rendered to static HTML at build time, with its own title, description, canonical URL, Open Graph and Twitter card tags, and structured data (Course, TechArticle, BreadcrumbList). The build also writes `sitemap.xml` and `robots.txt`.

- **Site URL:** canonical links and the sitemap use Vercel's production domain automatically. With a custom domain, set the `SITE_URL` environment variable in Vercel (for example `https://systemdesign.example.com`) and redeploy.
- **Get indexed:** add the site to [Google Search Console](https://search.google.com/search-console) and [Bing Webmaster Tools](https://www.bing.com/webmasters), then submit `https://<your-domain>/sitemap.xml`.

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
vercel.json, lms/vercel.json          Vercel build settings
LICENSE                               MIT licence (code)
data/LICENSE.md                       CC BY 4.0 licence (course content)
DISCLAIMER.md                         disclaimer
.github/workflows/                    GitHub Pages deployment
```

## License

- **Code** (the learning site in `lms/` and the build configuration): [MIT License](LICENSE).
- **Course content** (lessons, case studies, quizzes and diagrams in `data/`): [Creative Commons Attribution 4.0](data/LICENSE.md). You may share and adapt it, even commercially, as long as you credit the source.

## Disclaimer

This course is for learning only, not professional advice. Figures are approximate, and the case studies are teaching designs: they don't describe any company's real internal systems. Product names and trademarks belong to their owners and do not imply affiliation or endorsement. Everything is provided "as is", without warranty. Read the full [DISCLAIMER.md](DISCLAIMER.md).
