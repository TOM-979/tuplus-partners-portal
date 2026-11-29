// Cliente de la API del Portal. Agrega el token de sesión, y si una respuesta dice
// que la sesión no es válida (401), avisa a toda la app para cerrar sesión sola.
const BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000/api'
const ESPERA_MAXIMA_MS = 20000
export const TOKEN_KEY = 'tuplus-portal-token'

export const token = {
  get: () => { try { return localStorage.getItem(TOKEN_KEY) } catch { return null } },
  set: (valor) => { try { valor ? localStorage.setItem(TOKEN_KEY, valor) : localStorage.removeItem(TOKEN_KEY) } catch { /* sin almacenamiento */ } },
}

export class ApiError extends Error {
  constructor(status, mensaje, detalles) {
    super(mensaje)
    this.status = status
    this.detalles = detalles
  }
}

// cierraSesion: false para las rutas donde un 401 puede significar otra cosa (contraseña actual equivocada).
async function solicitar(ruta, { method = 'GET', body, auth = true, cierraSesion = true } = {}) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const t = token.get()
  if (auth && t) headers.Authorization = `Bearer ${t}`

  let respuesta
  try {
    respuesta = await fetch(`${BASE}${ruta}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: 'no-store', // las respuestas llevan datos personales: no se guardan en el navegador
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(ESPERA_MAXIMA_MS),
    })
  } catch (err) {
    throw new ApiError(0, err?.name === 'TimeoutError'
      ? 'El servidor está tardando demasiado en responder. Inténtalo de nuevo en un momento.'
      : 'No se pudo conectar con el servidor. Revisa tu conexión a internet e inténtalo de nuevo.')
  }

  let datos = null
  try { datos = await respuesta.json() } catch { /* respuesta sin cuerpo */ }

  if (!respuesta.ok) {
    // Si el token cambió mientras esperábamos, este 401 es de una sesión anterior
    if (respuesta.status === 401 && auth && cierraSesion && token.get() === t) {
      window.dispatchEvent(new CustomEvent('tuplus:sesion-vencida'))
    }
    throw new ApiError(respuesta.status, datos?.error || 'Ocurrió un error inesperado.', datos?.detalles)
  }
  if (datos === null && respuesta.status !== 204) {
    throw new ApiError(respuesta.status, 'El servidor respondió de forma inesperada. Inténtalo de nuevo.')
  }
  return datos
}

export const api = {
  get: (ruta, opciones) => solicitar(ruta, { ...opciones, method: 'GET' }),
  post: (ruta, body, opciones) => solicitar(ruta, { ...opciones, method: 'POST', body }),
  patch: (ruta, body, opciones) => solicitar(ruta, { ...opciones, method: 'PATCH', body }),
  del: (ruta, body, opciones) => solicitar(ruta, { ...opciones, method: 'DELETE', body }),
}
