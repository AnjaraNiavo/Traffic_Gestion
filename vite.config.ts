import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const djangoTarget = env.VITE_API_URL || env.DJANGO_URL || ''

  // ATTENTION: Le port 8000 interne du conteneur est réservé par AI Studio (control-plane).
  // On ne doit donc jamais proxier vers 127.0.0.1:8000 en interne.
  // On ne proxie que si une URL externe réelle (ex: https://... ou tunnel) est configurée.
  const isExternalTarget =
    Boolean(djangoTarget) &&
    djangoTarget.startsWith('http') &&
    !djangoTarget.includes(':8000') &&
    !djangoTarget.includes('127.0.0.1') &&
    !djangoTarget.includes('localhost')

  const proxyConfig = isExternalTarget
    ? {
        '/api': {
          target: djangoTarget.replace(/\/api\/?$/, ''),
          changeOrigin: true,
          secure: false,
          ws: true,
        },
      }
    : undefined

  return {
    plugins: [react()],
    server: {
      host: '0.0.0.0',
      port: 3000,
      proxy: proxyConfig,
    },
  }
})
