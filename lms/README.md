# System Design LMS

A small React + Vite learning site for the Markdown course in [`../data`](../data).

## Run it

```bash
cd lms
npm install      # first time only
npm run dev      # opens http://localhost:5173
```

To build the static site (pre-rendered pages, sitemap and robots.txt):

```bash
npm run build    # output in lms/dist
```

## What it does

- **SEO-ready:** every page is pre-rendered to static HTML at build time (`scripts/prerender.mjs`) with clean URLs such as `/beginner/02-networking-basics`, per-page meta tags, Open Graph and Twitter cards, JSON-LD structured data, `sitemap.xml` and `robots.txt`. The browser then hydrates the page into the interactive app.

- Vercel Web Analytics counts page views (cookie-free) when hosted on Vercel.

- Reads every `.md` file and diagram straight from `../data` at build time. Edit the Markdown and the dev server reloads.
- Renders GitHub-flavoured Markdown, the embedded HTML, the animated SVG diagrams and Mermaid diagrams.
- **Progress is saved in `localStorage`** (key `system-design-lms:progress:v1`): completed lessons, last lesson viewed, recent history, and your self-rating ("I knew it" / "Review later") for each quiz question.
- Dashboard with overall and per-level progress, resume button, review list, and export / import / reset of your progress.
- Sidebar with full-text search, an "On this page" outline, previous / next navigation, and light / dark themes.

## Files

| File | Purpose |
|------|---------|
| `src/content.js` | Loads lessons and assets, orders the course, resolves relative links |
| `src/progress.jsx` | localStorage-backed progress store (React context) |
| `src/Markdown.jsx` | Markdown rendering: links, images, Mermaid, quiz cards |
| `src/App.jsx` | Pages, sidebar, dashboard, level and lesson views |
| `src/router.js` | Clean URLs, link handling, redirects from old `#/` links |
| `src/seo.js` | Titles, descriptions, social tags and structured data for every page |
| `src/entry-server.jsx`, `scripts/prerender.mjs` | Build-time rendering of every page, sitemap and robots.txt |
| `src/styles.css` | All styling (light and dark) |

## License

The app's code is under the [MIT License](../LICENSE). The course content it displays is under [CC BY 4.0](../data/LICENSE.md). See also the [disclaimer](../DISCLAIMER.md).
