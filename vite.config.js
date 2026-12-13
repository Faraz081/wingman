import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const region = (process.env.VITE_REGION || env.VITE_REGION || (mode === 'us' ? 'us' : 'pk')).toLowerCase()

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@current-locale': path.resolve(__dirname, region === 'us' ? 'src/locales/us.js' : 'src/locales/pk.js'),
      },
    },
    server: {
      proxy: {
        '/api': 'http://127.0.0.1:5000',
        '/socket.io': {
          target: 'http://127.0.0.1:5000',
          ws: true,
        },
      },
    },
  }
})
