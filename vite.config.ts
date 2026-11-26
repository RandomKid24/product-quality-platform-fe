/// <reference types="vitest/config" />
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), tailwindcss()],
    resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
    server: {
      port: 5173,
      strictPort: true,
      // changeOrigin must stay false: Django's CSRF check compares Origin with Host.
      proxy: { '/api': { target: env.API_PROXY_TARGET || 'http://localhost:8010', changeOrigin: false } },
    },
    test: { environment: 'jsdom', setupFiles: './src/test/setup.ts' },
  }
})
