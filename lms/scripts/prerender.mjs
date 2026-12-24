// Renders every page to static HTML after `vite build`, then writes sitemap.xml,
// robots.txt and 404.html. Search engines and link previews get full content
// without running JavaScript; the browser then hydrates the page into the app.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const ssrDir = path.join(root, 'dist-ssr')
const { render, allRoutes, getSiteUrl } = await import(pathToFileURL(path.join(ssrDir, 'entry-server.js')).href)

const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8')
const fill = ({ html, head }) => template.replace('<!--app-head-->', head).replace('<!--app-html-->', html)

const fileFor = (route) => (route === '/' ? 'index.html' : route.slice(1) + '.html')
const routes = allRoutes()

const indexable = []
for (const route of routes) {
  const page = render(route)
  const out = path.join(dist, fileFor(route))
  fs.mkdirSync(path.dirname(out), { recursive: true })
  fs.writeFileSync(out, fill(page))
  if (!page.noindex) indexable.push(route)
}
fs.writeFileSync(path.join(dist, '404.html'), fill(render('/404')))

const site = getSiteUrl()
const today = new Date().toISOString().slice(0, 10)
const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...indexable.map((r) => `  <url><loc>${site}${r === '/' ? '/' : r}</loc><lastmod>${today}</lastmod></url>`),
  '</urlset>',
  '',
].join('\n')
fs.writeFileSync(path.join(dist, 'sitemap.xml'), sitemap)
fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`)

fs.rmSync(ssrDir, { recursive: true, force: true })
console.log(`Pre-rendered ${routes.length} pages + 404.html; sitemap.xml lists ${indexable.length} indexable pages; site URL ${site}`)
