import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Cloudflare Worker serves the app from the domain root.
// Set VITE_BASE_PATH only when building for a sub-path (for example GitHub Pages).
export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE_PATH || '/'
})
