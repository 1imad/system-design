import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import App from './App.jsx'
import { ProgressProvider } from './progress.jsx'
import './styles.css'

const app = (
  <StrictMode>
    <ProgressProvider>
      <App />
    </ProgressProvider>
  </StrictMode>
)

const root = document.getElementById('root')
// Pages are pre-rendered at build time: attach to that HTML instead of re-drawing it.
if (root.firstElementChild) hydrateRoot(root, app)
else createRoot(root).render(app)
