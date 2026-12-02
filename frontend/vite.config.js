import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The React app calls the Python backend through relative /api URLs. In development and in
// `vite preview` those are proxied to the backend (default http://127.0.0.1:8000), so the browser
// sees one origin and no CORS setup is needed. For a separate deployment set VITE_API_BASE.
const target = process.env.VITE_BACKEND_URL || 'http://127.0.0.1:8000'
const proxy = { '/api': { target, changeOrigin: false } }

export default defineConfig({
  plugins: [react()],
  server: { proxy },
  preview: { proxy },
  test: { environment: 'node', include: ['tests/**/*.test.js'] },
})
