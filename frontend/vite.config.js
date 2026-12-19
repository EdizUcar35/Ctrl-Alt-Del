import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    // Lokalde geliştirirken /api isteklerini lokal backend'e yönlendirir
    proxy: { '/api': 'http://localhost:8000' },
  },
})
