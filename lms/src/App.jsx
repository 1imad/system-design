import { useEffect, useMemo, useRef, useState } from 'react'
import { Analytics } from '@vercel/analytics/react'
import Markdown from './Markdown.jsx'
import { courseOrder, docs, LEVELS, levelOf } from './content.js'
import { useProgress } from './progress.jsx'
import { BASE, docUrl, homeUrl, legacyHashUrl, levelUrl, navigate, parsePath } from './router.js'
import { applyHead, pageMeta } from './seo.js'
import {
  LuArrowLeft, LuArrowRight, LuBookOpen, LuBrain, LuCheck, LuChevronDown, LuChevronRight, LuCircle,
  LuCircleCheck, LuClock, LuDownload, LuHardDrive, LuHistory, LuHouse, LuMenu, LuMoon, LuPartyPopper,
  LuPlay, LuRotateCcw, LuSearch, LuSun, LuTrash2, LuUpload,
} from 'react-icons/lu'

/* ---------- router ---------- */
function useRoute(initialUrl) {
  const [route, setRoute] = useState(() => parsePath(initialUrl ?? window.location.pathname))
  useEffect(() => {
    const on = () => setRoute(parsePath(window.location.pathname))
    window.addEventListener('popstate', on)
    window.addEventListener('app:navigate', on)
    // Old links used #/doc/... URLs: move them to the clean URL.
    const legacy = legacyHashUrl(window.location.hash)
    if (legacy) navigate(legacy, { replace: true })
    return () => {
      window.removeEventListener('popstate', on)
      window.removeEventListener('app:navigate', on)
    }
  }, [])
  return route
}

/** Make ordinary <a href="/..."> links navigate inside the app instead of reloading the page. */
function useLinkInterception() {
  useEffect(() => {
    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = e.target.closest('a[href]')
      if (!a || a.target || a.hasAttribute('download')) return
      const url = new URL(a.href, location.href)
      if (url.origin !== location.origin || !url.pathname.startsWith(BASE)) return
      if (url.pathname === location.pathname && url.hash) return // same-page anchor: let the browser scroll
      if (parsePath(url.pathname).page === 'notfound') return
      e.preventDefault()
      navigate(url.pathname + url.hash)
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])
}

const docLink = docUrl
const REPO = 'https://github.com/1imad/system-design'

/** Page identity for Vercel Analytics: `route` groups pages by type, `path` is the page itself. */
function analyticsPage(route) {
  if (route.page === 'doc') return { route: route.doc === 'README.md' ? '/about' : '/[level]/[lesson]', path: route.path }
  if (route.page === 'level') return { route: '/[level]', path: route.path }
  if (route.page === 'notfound') return { route: '/404', path: route.path }
  return { route: '/', path: '/' }
}

/* ---------- helpers ---------- */
function levelStats(level, isDone) {
  const done = level.lessons.filter(isDone).length
  return { done, total: level.lessons.length, pct: Math.round((done / level.lessons.length) * 100) || 0 }
}

function Bar({ pct }) {
  return (
    <div className="bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <div style={{ width: pct + '%' }} />
    </div>
  )
}

function Ring({ pct, size = 120 }) {
  const r = 52
  const c = 2 * Math.PI * r
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className="ring">
      <circle cx="60" cy="60" r={r} className="ring-bg" />
      <circle cx="60" cy="60" r={r} className="ring-fg" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} />
      <text x="60" y="66" textAnchor="middle">{pct}%</text>
    </svg>
  )
}

/** Thin progress line under the top bar showing how far down the article you are. */
function ReadingBar() {
  const [pct, setPct] = useState(0)
  useEffect(() => {
    const on = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      setPct(max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0)
    }
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  return <div className="reading-bar" style={{ width: pct + '%' }} />
}

/* ---------- sidebar ---------- */
function Sidebar({ route, query, setQuery, onNavigate }) {
  const { isDone } = useProgress()
  const [open, setOpen] = useState(() => Object.fromEntries(LEVELS.map((l) => [l.id, true])))
  const q = query.trim().toLowerCase()
  const current = route.page === 'doc' ? route.doc : null

  const results = useMemo(
    () => (q ? courseOrder.filter((p) => docs[p].title.toLowerCase().includes(q) || docs[p].text.includes(q)) : []),
    [q],
  )

  const Item = ({ p }) => (
    <a href={docLink(p)} onClick={onNavigate} className={'nav-item' + (p === current ? ' active' : '') + (isDone(p) ? ' done' : '')}>
      <span className="tick">{isDone(p) && <LuCheck />}</span>
      <span>{docs[p].title}</span>
    </a>
  )

  return (
    <aside className="sidebar">
      <label className="search">
        <LuSearch aria-hidden="true" />
        <input placeholder="Search lessons…" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>
      {q ? (
        <div className="nav-group">
          <div className="nav-sub">{results.length} result{results.length === 1 ? '' : 's'}</div>
          {results.map((p) => <Item key={p} p={p} />)}
        </div>
      ) : (
        <>
          <a href={homeUrl()} onClick={onNavigate} className={'nav-item home' + (route.page === 'home' ? ' active' : '')}><LuHouse className="nav-icon" /> Dashboard</a>
          {LEVELS.map((l) => {
            const s = levelStats(l, isDone)
            return (
              <div key={l.id} className="nav-group">
                <button className="nav-level" onClick={() => setOpen((o) => ({ ...o, [l.id]: !o[l.id] }))}>
                  <span className="nav-level-name">{open[l.id] ? <LuChevronDown /> : <LuChevronRight />} <l.icon className="nav-icon" /> {l.name}</span>
                  <span className="muted">{s.done}/{s.total}</span>
                </button>
                <Bar pct={s.pct} />
                {open[l.id] && (
                  <>
                    <div className="nav-sub">Topics</div>
                    {l.topics.map((p) => <Item key={p} p={p} />)}
                    <div className="nav-sub">Case studies</div>
                    {l.cases.map((p) => <Item key={p} p={p} />)}
                  </>
                )}
              </div>
            )
          })}
          <a href={docUrl('README.md')} onClick={onNavigate} className={'nav-item' + (route.doc === 'README.md' ? ' active' : '')}><LuBookOpen className="nav-icon" /> About this course</a>
        </>
      )}
    </aside>
  )
}

/* ---------- pages ---------- */
function Home() {
  const { state, isDone, reset, importJson } = useProgress()
  const fileRef = useRef()
  const done = courseOrder.filter(isDone).length
  const pct = Math.round((done / courseOrder.length) * 100)
  const next = courseOrder.find((p) => !isDone(p))
  const resume = state.last && docs[state.last] ? state.last : null

  const ratings = Object.entries(state.quiz).flatMap(([p, qs]) => Object.entries(qs).map(([q, v]) => ({ p, q, v })))
  const knew = ratings.filter((r) => r.v === 'knew').length
  const review = ratings.filter((r) => r.v === 'review' && docs[r.p])
  const totalQ = courseOrder.reduce((n, p) => n + docs[p].questions, 0)
  const recent = Object.entries(state.visited)
    .filter(([p]) => docs[p])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'system-design-progress.json' })
    a.click()
    URL.revokeObjectURL(a.href)
  }
  const onImport = async (e) => {
    const f = e.target.files[0]
    if (!f) return
    try {
      importJson(JSON.parse(await f.text()))
    } catch {
      alert('That file is not a valid progress export.')
    }
    e.target.value = ''
  }

  return (
    <div className="page">
      <section className="hero">
        <Ring pct={pct} />
        <div>
          <h1>System Design, end to end</h1>
          <p className="muted">
            {done} of {courseOrder.length} lessons complete · {knew} of {totalQ} quiz answers known
          </p>
          <div className="row">
            {resume && <a className="btn" href={docLink(resume)}><LuPlay /> Resume: {docs[resume].title}</a>}
            {next && next !== resume && <a className={'btn' + (resume ? ' ghost' : '')} href={docLink(next)}>{done ? 'Next up' : 'Start'}: {docs[next].title}</a>}
            {!next && <span className="badge"><LuPartyPopper /> Course complete!</span>}
          </div>
        </div>
      </section>

      <div className="cards">
        {LEVELS.map((l) => {
          const s = levelStats(l, isDone)
          return (
            <a key={l.id} className="card level-card" href={levelUrl(l.id)}>
              <l.icon className="card-icon" aria-hidden="true" />
              <h3>{l.name}</h3>
              <p className="muted">{l.blurb}</p>
              <p className="small">{l.topics.length} topics · {l.cases.length} case studies</p>
              <Bar pct={s.pct} />
              <p className="small">{s.done}/{s.total} done ({s.pct}%)</p>
            </a>
          )
        })}
      </div>

      <div className="two-col">
        <section className="card">
          <h3><LuRotateCcw className="h-icon" /> Questions to review ({review.length})</h3>
          {review.length === 0 ? (
            <p className="muted">When you mark a quiz answer as "Review later", it shows up here.</p>
          ) : (
            <ul className="plain">
              {review.slice(0, 12).map((r) => (
                <li key={r.p + r.q}>
                  <a href={docLink(r.p)}>{r.q}</a> <span className="muted small">· {docs[r.p].title}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="card">
          <h3><LuHistory className="h-icon" /> Recently viewed</h3>
          {recent.length === 0 ? (
            <p className="muted">Nothing yet. Pick a level to start.</p>
          ) : (
            <ul className="plain">
              {recent.map(([p, t]) => (
                <li key={p}>
                  <a href={docLink(p)}>{docs[p].title}</a> <span className="muted small">· {new Date(t).toLocaleDateString()}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card settings">
        <h3><LuHardDrive className="h-icon" /> Your progress</h3>
        <p className="muted small">Progress is saved in this browser only (localStorage). Export it to move it to another browser or machine.</p>
        <div className="row">
          <button className="btn ghost" onClick={exportJson}><LuDownload /> Export</button>
          <button className="btn ghost" onClick={() => fileRef.current.click()}><LuUpload /> Import</button>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={onImport} />
          <button className="btn danger" onClick={() => confirm('Reset all progress? This cannot be undone.') && reset()}><LuTrash2 /> Reset progress</button>
        </div>
      </section>

      <footer className="site-footer">
        <p>
          For learning only, not professional advice. Figures are approximate, and the case studies are
          teaching designs, not any company's real systems. Product names and trademarks belong to their
          owners. Provided "as is", without warranty.
        </p>
        <p>
          Content <a href={REPO + '/blob/main/data/LICENSE.md'} target="_blank" rel="noreferrer">CC BY 4.0</a> ·
          Code <a href={REPO + '/blob/main/LICENSE'} target="_blank" rel="noreferrer">MIT</a> ·{' '}
          <a href={REPO + '/blob/main/DISCLAIMER.md'} target="_blank" rel="noreferrer">Full disclaimer</a> ·{' '}
          <a href={REPO} target="_blank" rel="noreferrer">Source on GitHub</a>
        </p>
      </footer>
    </div>
  )
}

function LevelPage({ id }) {
  const { isDone } = useProgress()
  const level = LEVELS.find((l) => l.id === id)
  if (!level) return <NotFound />
  const s = levelStats(level, isDone)
  const List = ({ items }) => (
    <div className="lesson-list">
      {items.map((p, i) => (
        <a key={p} href={docLink(p)} className={'lesson' + (isDone(p) ? ' done' : '')}>
          <span className="num">{isDone(p) ? <LuCircleCheck /> : i + 1}</span>
          <span className="lesson-body">
            <b>{docs[p].title}</b>
            {docs[p].summary && <span className="muted small">{docs[p].summary}</span>}
          </span>
          <span className="muted small nowrap">{docs[p].minutes} min</span>
        </a>
      ))}
    </div>
  )
  return (
    <div className="page">
      <nav className="crumbs" aria-label="Breadcrumb"><a href={homeUrl()}>Dashboard</a> / {level.name}</nav>
      <h1><level.icon className="title-icon" aria-hidden="true" /> {level.name}</h1>
      <p className="muted">{level.blurb}</p>
      <Bar pct={s.pct} />
      <p className="small">{s.done}/{s.total} lessons done</p>
      <h2>Topics</h2>
      <List items={level.topics} />
      <h2>Case studies</h2>
      <List items={level.cases} />
    </div>
  )
}

function DocPage({ path, dark }) {
  const { isDone, toggleDone, markDone, visit } = useProgress()
  const articleRef = useRef()
  const [toc, setToc] = useState([])
  const doc = docs[path]
  const idx = courseOrder.indexOf(path)
  const prev = idx > 0 ? courseOrder[idx - 1] : null
  const next = idx >= 0 && idx < courseOrder.length - 1 ? courseOrder[idx + 1] : null
  const level = levelOf(path)
  const done = isDone(path)

  useEffect(() => {
    visit(path)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path])

  useEffect(() => {
    const el = articleRef.current
    setToc([...el.querySelectorAll('h2[id]')].map((h) => ({ id: h.id, text: h.textContent })))
    const anchor = decodeURIComponent(window.location.hash.slice(1))
    if (anchor) document.getElementById(anchor)?.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [path])

  return (
    <div className="doc-layout">
      <ReadingBar />
      <div className="page doc">
        <nav className="crumbs" aria-label="Breadcrumb">
          <a href={homeUrl()}>Dashboard</a>
          {level && <> / <a href={levelUrl(level.id)}>{level.name}</a></>}
          {path.includes('case-studies') && ' / Case studies'}
        </nav>
        <div className="doc-meta">
          <span><LuClock /> {doc.minutes} min read</span>
          {doc.questions > 0 && <span><LuBrain /> {doc.questions} questions</span>}
          {idx >= 0 && (
            <button className={'pill' + (done ? ' on' : '')} onClick={() => toggleDone(path)}>
              {done ? <><LuCircleCheck /> Completed</> : <><LuCircle /> Mark complete</>}
            </button>
          )}
        </div>
        <article className="markdown" ref={articleRef}>
          <Markdown doc={path} dark={dark} />
        </article>
        {idx >= 0 && (
          <nav className="doc-footer" aria-label="Lesson navigation">
            {prev ? (
              <a className="nav-card prev" href={docLink(prev)}>
                <span className="nav-card-label"><LuArrowLeft /> Previous</span>
                <span className="nav-card-title">{docs[prev].title}</span>
              </a>
            ) : (
              <span className="nav-card placeholder" aria-hidden="true" />
            )}
            {next ? (
              <a className="nav-card next" href={docLink(next)} onClick={() => markDone(path)}>
                <span className="nav-card-label">{done ? 'Next' : 'Complete & continue'} <LuArrowRight /></span>
                <span className="nav-card-title">{docs[next].title}</span>
              </a>
            ) : (
              <button className="nav-card next" onClick={() => { markDone(path); navigate(homeUrl()) }}>
                <span className="nav-card-label">Complete & finish <LuPartyPopper /></span>
                <span className="nav-card-title">Back to the dashboard</span>
              </button>
            )}
          </nav>
        )}
      </div>
      {toc.length > 2 && (
        <aside className="toc">
          <div className="nav-sub">On this page</div>
          {toc.map((t) => (
            <a key={t.id} href={'#' + t.id}>{t.text}</a>
          ))}
        </aside>
      )}
    </div>
  )
}

function NotFound() {
  return (
    <div className="page">
      <h1>Page not found</h1>
      <p className="muted">That page doesn't exist, or it has moved.</p>
      <div className="row">
        <a className="btn" href={homeUrl()}>Go to the dashboard</a>
        <a className="btn ghost" href={docUrl('README.md')}>About this course</a>
      </div>
    </div>
  )
}

/* ---------- shell ---------- */
export default function App({ url }) {
  const route = useRoute(url)
  const { state, setTheme } = useProgress()
  const [query, setQuery] = useState('')
  const [menu, setMenu] = useState(false)
  const dark = state.theme === 'dark'

  useLinkInterception()

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  }, [dark])

  // Keep <title>, description, canonical and structured data in step with the page.
  useEffect(() => {
    applyHead(pageMeta(route))
    setMenu(false)
  }, [route])

  return (
    <div className={'app' + (menu ? ' menu-open' : '')}>
      <header className="topbar">
        <button className="icon menu-btn" onClick={() => setMenu((m) => !m)} aria-label="Toggle menu"><LuMenu /></button>
        <a href={homeUrl()} className="brand" aria-label="System Design course home">System Design<span>.</span></a>
        <div className="spacer" />
        <button className="icon" onClick={() => setTheme(dark ? 'light' : 'dark')} aria-label="Toggle theme">
          {dark ? <LuSun /> : <LuMoon />}
        </button>
      </header>
      <Analytics {...analyticsPage(route)} />
      <Sidebar route={route} query={query} setQuery={setQuery} onNavigate={() => setMenu(false)} />
      <main>
        {route.page === 'home' && <Home />}
        {route.page === 'level' && <LevelPage id={route.id} />}
        {route.page === 'doc' && <DocPage key={route.doc} path={route.doc} dark={dark} />}
        {route.page === 'notfound' && <NotFound />}
      </main>
    </div>
  )
}
