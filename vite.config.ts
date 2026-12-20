import pair from './api/pair.ts'
import { defineConfig, loadEnv, type PreviewServer, type ViteDevServer } from 'vite'
import react from '@vitejs/plugin-react'
import { ask } from './api/ask.ts'
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'NEBIUS_')
  function attach(server: ViteDevServer | PreviewServer) {
    server.middlewares.use('/api/pair', (req, res) => {
      void pair(req, res)
    })
    server.middlewares.use('/api/ask', (req, res) => {
      void ask(req, res, env)
    })
  }
  return {
    plugins: [react(), { name: 'room-api', configureServer: attach, configurePreviewServer: attach }],
    build: { chunkSizeWarningLimit: 750 },
  }
})
