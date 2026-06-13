import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Force a single copy of React across all deps (framer-motion, drei, r3f).
  // Without this, a stale pre-bundle can surface a second React instance and
  // throw "Invalid hook call" at runtime.
  resolve: {
    dedupe: ['react', 'react-dom'],
  },
  server: {
    // Honor an externally assigned port (e.g. the preview launcher's
    // autoPort) and fall back to Vite's default otherwise
    port: Number(process.env.PORT) || 5173,
  },
})
