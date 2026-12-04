import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/**
 * En desarrollo el navegador siempre llama a rutas relativas /api/*
 * y Vite las redirige al microservicio correspondiente.
 * Así no hace falta configurar CORS en los servicios Spring Boot.
 */
const rewriteApiPrefix = (path: string) => path.replace(/^\/api/, '')

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    proxy: {
      '/api/patients': {
        target: 'http://localhost:8081',
        changeOrigin: true,
        rewrite: rewriteApiPrefix,
      },
      '/api/appointments': {
        target: 'http://localhost:8082',
        changeOrigin: true,
        rewrite: rewriteApiPrefix,
      },
      '/api/notifications': {
        target: 'http://localhost:8083',
        changeOrigin: true,
        rewrite: rewriteApiPrefix,
      },
    },
  },
})
