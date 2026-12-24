import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The lessons live in ../data (outside this app), so let Vite read the parent folder.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: { chunkSizeWarningLimit: 1500 },
  server: { fs: { allow: ['..'] }, port: 5173, open: true },
})
