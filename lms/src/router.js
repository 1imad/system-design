// Clean, crawlable URLs (no #):
//   /                                   dashboard
//   /about                              course overview (data/README.md)
//   /beginner                           level page
//   /beginner/02-networking-basics      lesson
//   /beginner/case-studies/01-url-shortener
import { docs, LEVELS } from './content.js'

/** Base path the site is served from, e.g. "/" on Vercel or "/system-design/" on GitHub Pages. */
export const BASE = import.meta.env.BASE_URL || '/'

/** Site-relative path (no base) for a Markdown file. */
export function docRoute(docPath) {
  if (docPath === 'README.md') return '/about'
  return '/' + docPath.replace(/(^|\/)README\.md$/, '').replace(/\.md$/, '').replace(/\/$/, '')
}

const routeToDoc = Object.fromEntries(Object.keys(docs).map((p) => [docRoute(p), p]))

/** Add the base path to a site-relative path. */
export const withBase = (path) => (BASE.replace(/\/$/, '') + path) || '/'

export const homeUrl = () => withBase('/')
export const docUrl = (docPath) => withBase(docRoute(docPath))
export const levelUrl = (id) => withBase('/' + id)

/** Every page that should exist as a static HTML file (site-relative paths). */
export function allRoutes() {
  return ['/', ...LEVELS.map((l) => '/' + l.id), ...Object.keys(docs).map(docRoute)]
}

/** Parse a pathname (with or without base) into a route object. */
export function parsePath(pathname) {
  let p = decodeURIComponent(pathname || '/')
  const base = BASE.replace(/\/$/, '')
  if (base && p.startsWith(base)) p = p.slice(base.length)
  p = '/' + p.replace(/^\/+|\/+$/g, '').replace(/\.html$/, '')
  if (p === '/' || p === '/index') return { page: 'home', path: '/' }
  const level = LEVELS.find((l) => p === '/' + l.id)
  if (level) return { page: 'level', id: level.id, path: p }
  if (routeToDoc[p]) return { page: 'doc', doc: routeToDoc[p], path: p }
  return { page: 'notfound', path: p }
}

/** Translate an old hash URL (#/doc/x.md::anchor, #/level/x, #/about) to a new URL. */
export function legacyHashUrl(hash) {
  if (!hash.startsWith('#/')) return null
  const h = decodeURIComponent(hash.slice(1))
  if (h.startsWith('/doc/')) {
    const [path, anchor] = h.slice(5).split('::')
    return docs[path] ? docUrl(path) + (anchor ? '#' + anchor : '') : homeUrl()
  }
  if (h.startsWith('/level/')) return levelUrl(h.slice(7))
  if (h === '/about') return docUrl('README.md')
  return homeUrl()
}

/** Client-side navigation without a page reload. */
export function navigate(url, { replace = false } = {}) {
  if (replace) history.replaceState(null, '', url)
  else history.pushState(null, '', url)
  window.dispatchEvent(new Event('app:navigate'))
}
