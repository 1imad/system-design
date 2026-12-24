import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Public URL of the site, used for canonical links, social cards and the sitemap.
// Order: SITE_URL (set it for a custom domain) > Vercel's production domain > local preview.
const siteUrl = (
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL && 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL) ||
  'http://localhost:4173'
).replace(/\/$/, '')

// Path the site is served from: "/" on Vercel, "/<repo>/" on GitHub Pages.
const base = process.env.BASE_PATH || '/'

export default defineConfig({
  plugins: [react()],
  base,
  define: { 'import.meta.env.VITE_SITE_URL': JSON.stringify(siteUrl) },
  build: { chunkSizeWarningLimit: 1500 },
  server: { fs: { allow: ['..'] }, port: 5173, open: true },
})
