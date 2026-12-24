import { createContext, useContext, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeRaw from 'rehype-raw'
import rehypeSlug from 'rehype-slug'
import Mermaid from './Mermaid.jsx'
import { assets, docs, LEVELS, resolvePath } from './content.js'
import { useProgress } from './progress.jsx'
import { iconize } from './icons.jsx'
import { LuCircleCheck, LuMinus, LuPlus, LuRotateCcw } from 'react-icons/lu'

// Elements whose leading emoji is swapped for a react-icons icon.
const withIcon = (Tag) => function Iconized({ node, children, ...rest }) {
  return <Tag {...rest}>{iconize(children)}</Tag>
}
const ICONIZED = Object.fromEntries(['h1', 'h2', 'h3', 'h4', 'strong', 'sub'].map((t) => [t, withIcon(t)]))

const textOf = (node) =>
  !node ? '' : node.type === 'text' ? node.value : (node.children || []).map(textOf).join('')

/** Turn a link written in a Markdown file into an LMS route. */
export function routeFor(fromDoc, href) {
  const [path, hash] = href.split('#')
  if (!path) return null // same-page anchor
  const target = resolvePath(fromDoc, path)
  if (docs[target]) return '#/doc/' + target + (hash ? '::' + hash : '')
  const level = LEVELS.find((l) => target === l.id + '/README.md')
  if (level) return '#/level/' + level.id
  if (target === 'README.md') return '#/'
  return null
}

const QuizState = createContext({ open: false, rating: null })

function QuizSummary({ node, children, ...rest }) {
  const { open, rating } = useContext(QuizState)
  const Icon = rating === 'knew' ? LuCircleCheck : rating === 'review' ? LuRotateCcw : open ? LuMinus : LuPlus
  return (
    <summary {...rest}>
      <Icon className={'quiz-marker ' + (rating || '')} aria-hidden="true" />
      <span>{children}</span>
    </summary>
  )
}

function QuizCard({ node, children, doc }) {
  const { rate, rating } = useProgress()
  const [open, setOpen] = useState(false)
  const question = textOf(node.children.find((c) => c.tagName === 'summary')).trim()
  const r = rating(doc, question)
  return (
    <details className={'quiz ' + (r || '')} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <QuizState.Provider value={{ open, rating: r }}>{children}</QuizState.Provider>
      {open && (
        <div className="quiz-rate">
          <span>How did you do?</span>
          <button className={r === 'knew' ? 'on knew' : ''} onClick={() => rate(doc, question, 'knew')}><LuCircleCheck /> I knew it</button>
          <button className={r === 'review' ? 'on review' : ''} onClick={() => rate(doc, question, 'review')}><LuRotateCcw /> Review later</button>
        </div>
      )}
    </details>
  )
}

export default function Markdown({ doc, dark }) {
  const components = {
    ...ICONIZED,
    a({ node, href = '', children, ...rest }) {
      if (/^(https?:|mailto:)/.test(href))
        return <a href={href} target="_blank" rel="noreferrer" {...rest}>{children}</a>
      if (href.startsWith('#'))
        return (
          <a href={href} onClick={(e) => { e.preventDefault(); document.getElementById(href.slice(1))?.scrollIntoView({ behavior: 'smooth' }) }}>
            {children}
          </a>
        )
      const route = routeFor(doc, href)
      return route ? <a href={route}>{children}</a> : <span className="dead-link">{children}</span>
    },
    img({ node, src = '', alt, ...rest }) {
      const url = /^(https?:|data:)/.test(src) ? src : assets[resolvePath(doc, src)]
      return <img src={url} alt={alt} loading="lazy" {...rest} />
    },
    pre({ node, children, ...rest }) {
      const code = node.children?.[0]
      const cls = code?.properties?.className || []
      if (cls.includes('language-mermaid')) return <Mermaid code={textOf(code).trim()} dark={dark} />
      return <pre {...rest}>{children}</pre>
    },
    summary: QuizSummary,
    details({ node, children }) {
      return <QuizCard node={node} doc={doc}>{children}</QuizCard>
    },
    table({ node, ...rest }) {
      return <div className="table-wrap"><table {...rest} /></div>
    },
  }
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw, rehypeSlug]} components={components}>
      {docs[doc].body}
    </ReactMarkdown>
  )
}
