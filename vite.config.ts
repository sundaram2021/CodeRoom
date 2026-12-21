import pair from './api/pair.ts'
import { defineConfig, loadEnv, type PreviewServer, type ViteDevServer } from 'vite'
import react from '@vitejs/plugin-react'
import { ask } from './api/ask.ts'
import { vision } from './api/vision.ts'
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'NEBIUS_')
  function attach(server: ViteDevServer | PreviewServer) {
    server.middlewares.use('/api/pair', (req, res) => {
      void pair(req, res)
    })
    server.middlewares.use('/api/ask', (req, res) => {
      void ask(req, res, env)
    })
    server.middlewares.use('/api/vision', (req, res) => {
      void vision(req, res, env)
    })
  }
  return {
    plugins: [react(), { name: 'room-api', configureServer: attach, configurePreviewServer: attach }],
    optimizeDeps: { exclude: ['onnxruntime-web'] },
    worker: { format: 'es' },
    build: { chunkSizeWarningLimit: 750, rolldownOptions: { input: ['index.html', 'explorer.html'] } },
  }
})
