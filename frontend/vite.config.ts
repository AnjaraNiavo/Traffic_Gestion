import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const djangoTarget = env.VITE_API_URL || env.DJANGO_URL || ''

  let proxyTarget: string
  let changeOrigin = false

  if (djangoTarget && djangoTarget.startsWith('http')) {
    proxyTarget = djangoTarget.replace(/\/api\/?$/, '')
    changeOrigin = true
  } else {
    proxyTarget = 'http://127.0.0.1:8000'
  }

  const proxyConfig = {
    '/api': {
      target: proxyTarget,
      changeOrigin,
      secure: false,
      ws: true,
    },
  }

  return {
    plugins: [react()],
    server: {
      host: '0.0.0.0',
      port: 3000,
      proxy: proxyConfig,
    },
  }
})
