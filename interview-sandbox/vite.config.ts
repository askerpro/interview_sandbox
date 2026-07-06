import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    // Ходим на бэкенд через same-origin /api — прокси снимает вопрос CORS в dev.
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
})
