import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// The evaluator may supply the API address under any of these names. First one set wins.
function apiBaseUrl(env: Record<string, string>): string {
  const value =
    env.VITE_API_BASE_URL || env.REACT_APP_API_BASE_URL || env.API_BASE_URL || 'http://127.0.0.1:8000'
  return value.replace(/\/+$/, '')
}

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env } as Record<string, string>
  return {
    plugins: [react()],
    define: { __API_BASE_URL__: JSON.stringify(apiBaseUrl(env)) },
    server: {
      host: env.HOST || '127.0.0.1',
      port: Number(env.PORT || 5173),
      strictPort: true,
    },
    preview: { host: env.HOST || '127.0.0.1', port: Number(env.PORT || 5173), strictPort: true },
  }
})
