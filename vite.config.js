import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    apply: 'serve',
  },
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'https://rupp-payment-systerm-backend-1.onrender.com',
        changeOrigin: true,
        secure: true,
      },
    },
  },
})
