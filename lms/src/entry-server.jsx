// Used only at build time (scripts/prerender.js) to render each page to static HTML.
import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import App from './App.jsx'
import { ProgressProvider } from './progress.jsx'
import { headHtml, pageMeta, getSiteUrl } from './seo.js'
import { allRoutes, parsePath } from './router.js'

export { allRoutes, getSiteUrl }

export function render(path) {
  const route = parsePath(path)
  const html = renderToString(
    <StrictMode>
      <ProgressProvider>
        <App url={path} />
      </ProgressProvider>
    </StrictMode>,
  )
  const meta = pageMeta(route)
  return { html, head: headHtml(meta), route, noindex: !!meta.noindex }
}
