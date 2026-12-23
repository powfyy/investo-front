import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'
import { apiBaseUrl } from './src/shared/config/api.ts'

export default defineConfig(({ mode }) => {
  const { API_TARGET } = loadEnv(mode, process.cwd(), 'API_')

  return {
    plugins: [react(), tailwind()],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: {
      proxy: {
        [apiBaseUrl]: {
          target: API_TARGET || 'http://localhost:8080',
          changeOrigin: true,
          rewrite: (path) => path.slice(apiBaseUrl.length),
        },
      },
    },
    test: { environment: 'jsdom' },
  }
})
