// Page titles, descriptions, social cards and structured data (JSON-LD) for every route.
// Used at build time (pre-rendering) and in the browser on client-side navigation.
import { courseOrder, docs, LEVELS, levelOf } from './content.js'
import { docRoute } from './router.js'

export const SITE_NAME = 'System Design: End to End'
export const SITE_SHORT = 'System Design Course'
export const AUTHOR = { '@type': 'Person', name: '1imad', url: 'https://github.com/1imad' }
const SITE_DESCRIPTION =
  'A free, complete system design course from beginner to advanced: scalability, databases, caching, sharding, consensus, ' +
  'distributed systems and 24 real-world case studies, with animated diagrams and quizzes. Ideal for system design interviews.'
const CONTENT_LICENSE = 'https://creativecommons.org/licenses/by/4.0/'

/** Absolute site URL (origin + base path, no trailing slash), injected at build time by vite.config.js. */
const siteUrl = (import.meta.env.VITE_SITE_URL || '').replace(/\/$/, '')
export const getSiteUrl = () => siteUrl
const abs = (path) => siteUrl + (path === '/' ? '/' : path)

/** Strip Markdown/HTML to plain text. */
function plain(md) {
  return md
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`>#]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Trim to `max` characters on a word boundary. */
function clip(text, max = 158) {
  if (text.length <= max) return text
  const cut = text.slice(0, max - 1)
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:.\-–—]+$/, '') + '…'
}

/** First real paragraph of a lesson, used when it has no one-line summary. */
function firstParagraph(md) {
  const blocks = md.split(/\n\s*\n/)
  for (const b of blocks) {
    const t = b.trim()
    if (!t || /^(#|>|<|```|\||-|\*|\d+\.)/.test(t)) continue
    return plain(t)
  }
  return ''
}

function docDescription(path) {
  const d = docs[path]
  return clip(plain(d.summary || '') || firstParagraph(d.body) || SITE_DESCRIPTION)
}

const breadcrumb = (items) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: abs(it.path) })),
})

const totalMinutes = () => courseOrder.reduce((n, p) => n + docs[p].minutes, 0)

function courseLd() {
  return {
    '@type': 'Course',
    '@id': abs('/') + '#course',
    name: SITE_NAME,
    description: SITE_DESCRIPTION,
    url: abs('/'),
    provider: AUTHOR,
    author: AUTHOR,
    inLanguage: 'en',
    isAccessibleForFree: true,
    license: CONTENT_LICENSE,
    educationalLevel: 'Beginner to Advanced',
    teaches: [
      'System design', 'Scalability', 'Load balancing', 'Caching', 'Database sharding and replication',
      'Consistent hashing', 'CAP theorem', 'Message queues', 'Distributed consensus (Raft, Paxos)',
      'Distributed transactions', 'System design interviews',
    ],
    numberOfCredits: 0,
    offers: { '@type': 'Offer', category: 'Free', price: 0, priceCurrency: 'USD' },
    hasCourseInstance: {
      '@type': 'CourseInstance',
      courseMode: 'Online',
      courseWorkload: 'PT' + totalMinutes() + 'M',
    },
  }
}

/**
 * Everything the <head> needs for a route.
 * @returns {{title, description, path, type, noindex, jsonLd}}
 */
export function pageMeta(route) {
  if (route.page === 'home') {
    return {
      title: `${SITE_NAME} | Free System Design Course & Interview Prep`,
      description: clip(SITE_DESCRIPTION),
      path: '/',
      type: 'website',
      jsonLd: [
        { '@type': 'WebSite', '@id': abs('/') + '#website', name: SITE_NAME, url: abs('/'), inLanguage: 'en', publisher: AUTHOR },
        courseLd(),
      ],
    }
  }

  if (route.page === 'level') {
    const level = LEVELS.find((l) => l.id === route.id)
    const path = '/' + level.id
    return {
      title: `${level.name} System Design: ${level.topics.length} Topics, ${level.cases.length} Case Studies`,
      description: clip(`${level.name} system design lessons: ${level.blurb} ${level.topics.length} topics and ${level.cases.length} case studies with animated diagrams and quizzes.`),
      path,
      type: 'website',
      jsonLd: [
        {
          '@type': 'CollectionPage',
          name: `${level.name} system design`,
          url: abs(path),
          isPartOf: { '@id': abs('/') + '#course' },
          mainEntity: {
            '@type': 'ItemList',
            itemListElement: level.lessons.map((p, i) => ({
              '@type': 'ListItem', position: i + 1, name: docs[p].title, url: abs(docRoute(p)),
            })),
          },
        },
        breadcrumb([{ name: 'Home', path: '/' }, { name: level.name, path }]),
      ],
    }
  }

  if (route.page === 'doc') {
    const p = route.doc
    const d = docs[p]
    const path = docRoute(p)
    const level = levelOf(p)
    const isCase = p.includes('/case-studies/')
    const isLesson = courseOrder.includes(p)

    // Pages that are not lessons get their own wording.
    if (p === 'README.md') {
      return {
        title: `About the Course: Syllabus & Learning Path | ${SITE_SHORT}`,
        description: clip('Syllabus and learning path for a free system design course: ' + LEVELS.map((l) => `${l.topics.length} ${l.name.toLowerCase()} topics`).join(', ') + ', plus 24 case studies, animated diagrams and quizzes.'),
        path, type: 'website', jsonLd: [breadcrumb([{ name: 'Home', path: '/' }, { name: 'About', path }])],
      }
    }
    if (p === 'LICENSE.md') {
      return { title: `Content Licence (CC BY 4.0) | ${SITE_SHORT}`, description: 'Licence terms for the course content: Creative Commons Attribution 4.0.', path, type: 'website', noindex: true, jsonLd: [] }
    }
    if (level && p === level.id + '/case-studies/README.md') {
      const names = level.cases.map((c) => docs[c].title.replace(/\s*\(.*\)$/, '')).join(', ')
      return {
        title: `${level.name} System Design Case Studies (${level.cases.length})`,
        description: clip(`${level.cases.length} ${level.name.toLowerCase()} system design interview case studies, worked end to end: ${names}.`),
        path, type: 'website',
        jsonLd: [breadcrumb([{ name: 'Home', path: '/' }, { name: level.name, path: '/' + level.id }, { name: 'Case studies', path }])],
      }
    }

    const title = isCase ? `Design ${d.title.replace(/\s*\(.*\)$/, '')}: System Design Case Study` : `${d.title} | System Design ${level ? level.name : ''}`.trim()
    const crumbs = [{ name: 'Home', path: '/' }]
    if (level) crumbs.push({ name: level.name, path: '/' + level.id })
    crumbs.push({ name: d.title, path })
    const jsonLd = [breadcrumb(crumbs)]
    if (isLesson) {
      jsonLd.unshift({
        '@type': ['TechArticle', 'LearningResource'],
        headline: d.title,
        name: d.title,
        description: docDescription(p),
        url: abs(path),
        mainEntityOfPage: abs(path),
        image: abs('/og-image.png'),
        author: AUTHOR,
        publisher: AUTHOR,
        inLanguage: 'en',
        license: CONTENT_LICENSE,
        isAccessibleForFree: true,
        educationalLevel: level?.name,
        learningResourceType: isCase ? 'Case study' : 'Lesson',
        timeRequired: 'PT' + d.minutes + 'M',
        isPartOf: { '@id': abs('/') + '#course' },
        articleSection: level ? `${level.name}${isCase ? ' case studies' : ' topics'}` : undefined,
      })
    }
    return { title: clip(title, 70), description: docDescription(p), path, type: 'article', jsonLd }
  }

  return {
    title: `Page not found | ${SITE_SHORT}`,
    description: 'This page does not exist. Browse the full system design course from the dashboard.',
    path: route.path || '/404',
    type: 'website',
    noindex: true,
    jsonLd: [],
  }
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** <head> tags as an HTML string (used when pre-rendering). */
export function headHtml(meta) {
  const url = abs(meta.path)
  const image = abs('/og-image.png')
  const ld = meta.jsonLd.length ? { '@context': 'https://schema.org', '@graph': meta.jsonLd } : null
  return [
    `<title>${esc(meta.title)}</title>`,
    `<meta name="description" content="${esc(meta.description)}" />`,
    `<meta name="robots" content="${meta.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1'}" />`,
    meta.noindex ? '' : `<link rel="canonical" href="${esc(url)}" />`,
    `<meta property="og:site_name" content="${esc(SITE_NAME)}" />`,
    `<meta property="og:type" content="${meta.type}" />`,
    `<meta property="og:title" content="${esc(meta.title)}" />`,
    `<meta property="og:description" content="${esc(meta.description)}" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:image" content="${esc(image)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="Cover image for the ${esc(SITE_NAME)} course" />`,
    `<meta property="og:locale" content="en_US" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(meta.title)}" />`,
    `<meta name="twitter:description" content="${esc(meta.description)}" />`,
    `<meta name="twitter:image" content="${esc(image)}" />`,
    ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : '',
  ]
    .filter(Boolean)
    .join('\n    ')
}

/** Update <head> in the browser after client-side navigation. */
export function applyHead(meta) {
  document.title = meta.title
  const set = (selector, attr, value, create) => {
    let el = document.head.querySelector(selector)
    if (!el && value != null) {
      el = document.createElement(create.tag)
      Object.entries(create.attrs).forEach(([k, v]) => el.setAttribute(k, v))
      document.head.appendChild(el)
    }
    if (el) value == null ? el.remove() : el.setAttribute(attr, value)
  }
  const url = (siteUrl || location.origin + (import.meta.env.BASE_URL || '/').replace(/\/$/, '')) + (meta.path === '/' ? '/' : meta.path)
  const metaTag = (key, k, v) => set(`meta[${key}="${k}"]`, 'content', v, { tag: 'meta', attrs: { [key]: k } })
  metaTag('name', 'description', meta.description)
  metaTag('name', 'robots', meta.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1')
  metaTag('property', 'og:type', meta.type)
  metaTag('property', 'og:title', meta.title)
  metaTag('property', 'og:description', meta.description)
  metaTag('property', 'og:url', url)
  metaTag('name', 'twitter:title', meta.title)
  metaTag('name', 'twitter:description', meta.description)
  set('link[rel="canonical"]', 'href', meta.noindex ? null : url, { tag: 'link', attrs: { rel: 'canonical' } })
  const ld = meta.jsonLd.length ? JSON.stringify({ '@context': 'https://schema.org', '@graph': meta.jsonLd }) : null
  let script = document.head.querySelector('script[type="application/ld+json"]')
  if (ld) {
    if (!script) {
      script = document.createElement('script')
      script.type = 'application/ld+json'
      document.head.appendChild(script)
    }
    script.textContent = ld
  } else script?.remove()
}
