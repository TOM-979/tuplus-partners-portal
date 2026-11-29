import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { politicaContenido } from './src/lib/seguridad.js'

// La política de contenido se escribe al compilar porque depende de la URL de la API.
// En desarrollo no se aplica: la recarga en caliente de Vite necesita scripts en línea.
// Las cabeceras que no pueden ir en una etiqueta <meta> están en vercel.json.
function cspDeProduccion(urlApi) {
  return {
    name: 'tuplus-csp',
    apply: 'build',
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: politicaContenido(urlApi) }, injectTo: 'head-prepend' },
    ],
  }
}

export default defineConfig(({ mode, command }) => {
  const urlApi = loadEnv(mode, process.cwd(), 'VITE_').VITE_API_URL || 'http://localhost:4000/api'
  if (command === 'build' && !urlApi.startsWith('https://')) {
    console.warn(`\n[aviso] VITE_API_URL es "${urlApi}". En producción debe empezar con https://\n`)
  }
  return { plugins: [react(), cspDeProduccion(urlApi)] }
})
