/// <reference types="vitest/config" />
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // changeOrigin must stay false: Django's CSRF check compares Origin with Host.
  const backend = { target: env.API_PROXY_TARGET || 'http://localhost:8010', changeOrigin: false }
  return {
    plugins: [react(), tailwindcss()],
    resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
    server: {
      port: 5173,
      strictPort: true,
      proxy: {
        '/api': backend,
        // "Who is online". The same Host as the page, so Django's origin check passes.
        '/ws/presence/': { ...backend, ws: true },
        // A survey's share link is made by the server from the address it was asked on, so it points here.
        // The answer page is Django's, with its own hashed files (name.0123456789.css; ours are name-hash.css).
        '/feedback/respond/': backend,
        '^/assets/[\\w-]+\\.[0-9a-f]{10}\\.(css|js)$': backend,
      },
    },
    test: { environment: 'jsdom', setupFiles: './src/test/setup.ts' },
  }
})
