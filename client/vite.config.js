import { defineConfig, loadEnv } from 'vite'
import { resolve } from 'node:path'

export default defineConfig(({ mode }) => {
  const port = loadEnv(mode, process.cwd(), 'PORT').PORT || 5000
  return {
    server: {
      host: '127.0.0.1',
      fs: { allow: [resolve('client'), resolve('shared'), resolve('node_modules')] },
      proxy: { '/api': 'http://127.0.0.1:' + port },
    },
  }
})
