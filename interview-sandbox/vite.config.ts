import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    target: 'esnext',
    minify: false,
    sourcemap: true,
    cssCodeSplit: false,
    chunkSizeWarningLimit: 3000,
  },
})
