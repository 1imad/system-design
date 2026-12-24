import { LuBrain, LuRocket, LuSprout } from 'react-icons/lu'

// Loads every Markdown file and diagram from ../data at build time.
const rawDocs = import.meta.glob('../../data/**/*.md', { query: '?raw', import: 'default', eager: true })
const rawAssets = import.meta.glob('../../data/**/*.{svg,png,jpg,jpeg,gif,webp}', { query: '?url', import: 'default', eager: true })

const PREFIX = '../../data/'
const strip = (k) => k.slice(PREFIX.length)

export const assets = Object.fromEntries(Object.entries(rawAssets).map(([k, v]) => [strip(k), v]))

export const LEVELS = [
  { id: 'beginner', name: 'Beginner', icon: LuSprout, blurb: 'Networking, APIs, databases, caching, scaling: the building blocks.' },
  { id: 'intermediate', name: 'Intermediate', icon: LuRocket, blurb: 'Replication, sharding, queues, rate limiting, microservices.' },
  { id: 'advanced', name: 'Advanced', icon: LuBrain, blurb: 'Consensus, transactions, storage engines, multi-region, SRE.' },
]

function cleanTitle(md, path) {
  const h1 = md.match(/^#\s+(.+)$/m)?.[1] ?? path.split('/').pop().replace(/\.md$/, '')
  return h1.replace(/^\d+\s*[—–-]\s*/, '').replace(/^Case Study\s*[—–-]\s*/i, '').trim()
}

function oneLiner(md) {
  const m = md.match(/\*\*(?:⚡ In one sentence|🎯 The challenge in one line):\*\*\s*(.+)/)
  return m ? m[1].trim() : ''
}

// Remove the "prev / index / next" footer written for GitHub: the LMS draws its own.
function stripFooter(md) {
  return md.replace(/\n---\n\n[^\n]*🏠 Index[^\n]*\n/, '\n')
}

export const docs = {}
for (const [key, md] of Object.entries(rawDocs)) {
  const path = strip(key)
  const words = md.replace(/```[\s\S]*?```/g, '').split(/\s+/).length
  docs[path] = {
    path,
    title: cleanTitle(md, path),
    summary: oneLiner(md),
    body: stripFooter(md),
    text: md.toLowerCase(),
    minutes: Math.max(1, Math.round(words / 200)),
    questions: (md.match(/<details>/g) || []).length,
  }
}

const isReadme = (p) => /(^|\/)README\.md$/.test(p)
const byName = (a, b) => a.localeCompare(b, undefined, { numeric: true })

for (const level of LEVELS) {
  const paths = Object.keys(docs).filter((p) => p.startsWith(level.id + '/') && !isReadme(p)).sort(byName)
  level.topics = paths.filter((p) => p.split('/').length === 2)
  level.cases = paths.filter((p) => p.includes('/case-studies/'))
  level.lessons = [...level.topics, ...level.cases]
}

/** Every lesson in course order: beginner topics, beginner cases, intermediate topics... */
export const courseOrder = LEVELS.flatMap((l) => l.lessons)

export const levelOf = (path) => LEVELS.find((l) => path.startsWith(l.id + '/'))

/** Resolve a relative link (as written in a Markdown file) against that file's folder. */
export function resolvePath(fromDoc, href) {
  const parts = fromDoc.split('/').slice(0, -1)
  for (const seg of href.split('/')) {
    if (seg === '..') parts.pop()
    else if (seg !== '.' && seg !== '') parts.push(seg)
  }
  let out = parts.join('/')
  if (href.endsWith('/') || (!/\.\w+$/.test(out) && out)) out = (out ? out + '/' : '') + 'README.md'
  if (!out) out = 'README.md'
  return out
}
