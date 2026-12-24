import { useEffect, useId, useState } from 'react'
let mermaidPromise
const loadMermaid = () => (mermaidPromise ||= import('mermaid').then((m) => m.default))

export default function Mermaid({ code, dark }) {
  const id = 'm' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const [svg, setSvg] = useState('')
  const [error, setError] = useState(null)

  useEffect(() => {
    let alive = true
    loadMermaid()
      .then((mermaid) => {
        mermaid.initialize({ startOnLoad: false, theme: dark ? 'dark' : 'neutral', securityLevel: 'strict', fontFamily: 'inherit' })
        return mermaid.render(id + (dark ? 'd' : 'l'), code)
      })
      .then(({ svg }) => alive && (setSvg(svg), setError(null)))
      .catch((e) => alive && setError(String(e?.message || e)))
    return () => {
      alive = false
    }
  }, [code, dark, id])

  if (error) return <pre className="mermaid-error">{code}</pre>
  return <div className="mermaid" aria-busy={!svg} dangerouslySetInnerHTML={{ __html: svg }} />
}
