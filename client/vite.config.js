import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const port = loadEnv(mode, process.cwd(), 'PORT').PORT || 5000
  return {
    server: {
      host: '127.0.0.1',
      fs: { allow: [process.cwd()] },
      proxy: { '/api': 'http://127.0.0.1:' + port },
    },
  }
})
