import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // In development, /api/... goes to the PHP API in Docker, so the
    // frontend can use relative URLs and no CORS setup is needed locally.
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
})
