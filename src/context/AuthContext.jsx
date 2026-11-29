import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api, token, TOKEN_KEY, ApiError } from '../lib/api.js'
import { sesionInactiva } from '../lib/seguridad.js'

const AuthContext = createContext(null)
export const INACTIVIDAD_MIN = Number(import.meta.env.VITE_INACTIVIDAD_MINUTOS) || 30
// La última actividad se guarda para que valga entre pestañas y al reabrir el navegador
const ACTIVIDAD_KEY = 'tuplus-portal-actividad'
const REGISTRO_CADA_MS = 5000
const REVISION_CADA_MS = 15000
// Mientras haya actividad se avisa al servidor, que también cierra las sesiones sin uso
const AVISO_AL_SERVIDOR_MS = 3 * 60 * 1000

const actividad = {
  leer: () => { try { return localStorage.getItem(ACTIVIDAD_KEY) } catch { return null } },
  marcar: () => { try { localStorage.setItem(ACTIVIDAD_KEY, String(Date.now())) } catch { /* sin almacenamiento */ } },
  borrar: () => { try { localStorage.removeItem(ACTIVIDAD_KEY) } catch { /* sin almacenamiento */ } },
}

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [errorSesion, setErrorSesion] = useState('')
  const [motivoSalida, setMotivoSalida] = useState(null) // "vencida" | "inactividad" | null

  const salir = useCallback((motivo = null) => {
    // El token se lee al instante, antes de borrarlo. Si falla, el servidor la cerrará por inactividad.
    if (token.get()) api.post('/auth/salir', undefined, { cierraSesion: false }).catch(() => {})
    token.set(null)
    actividad.borrar()
    setUsuario(null)
    setErrorSesion('')
    if (motivo) setMotivoSalida(motivo)
  }, [])

  // Carga la sesión guardada, salvo que ya haya pasado el plazo de inactividad
  const recuperarSesion = useCallback(() => {
    if (!token.get()) { setCargando(false); return }
    if (sesionInactiva(actividad.leer(), Date.now(), INACTIVIDAD_MIN)) {
      salir('inactividad'); setCargando(false); return
    }
    setCargando(true); setErrorSesion('')
    api.get('/auth/yo')
      .then((r) => setUsuario(r.dato))
      .catch((err) => {
        if (err instanceof ApiError && [401, 403].includes(err.status)) salir('vencida')
        else setErrorSesion(err.message) // un fallo de red no borra la sesión guardada
      })
      .finally(() => setCargando(false))
  }, [salir])
  useEffect(recuperarSesion, [recuperarSesion])

  // Si cualquier llamada a la API recibe un 401, la sesión ya no es válida
  useEffect(() => {
    const onVencida = () => salir('vencida')
    window.addEventListener('tuplus:sesion-vencida', onVencida)
    return () => window.removeEventListener('tuplus:sesion-vencida', onVencida)
  }, [salir])

  // Cerrar sesión o cambiar de cuenta en otra pestaña se refleja aquí
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== TOKEN_KEY && e.key !== null) return
      if (!token.get()) { setUsuario(null); setErrorSesion('') }
      else if (e.oldValue !== e.newValue) window.location.reload()
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  // Cierre por inactividad. Se compara la hora real: no depende de que el temporizador siga vivo
  // mientras el equipo duerme o la pestaña está en segundo plano.
  useEffect(() => {
    if (!usuario) return
    let ultimoRegistro = 0
    let ultimoAviso = 0
    const revisar = () => {
      if (!sesionInactiva(actividad.leer(), Date.now(), INACTIVIDAD_MIN)) return false
      salir('inactividad')
      return true
    }
    const registrar = () => {
      if (Date.now() - ultimoRegistro < REGISTRO_CADA_MS || revisar()) return
      ultimoRegistro = Date.now()
      actividad.marcar()
      if (Date.now() - ultimoAviso < AVISO_AL_SERVIDOR_MS) return
      ultimoAviso = Date.now()
      api.get('/auth/yo').catch(() => {}) // un 401 cierra la sesión desde el cliente de la API
    }
    const alVolver = () => { if (document.visibilityState === 'visible') revisar() }
    const eventos = ['pointerdown', 'keydown', 'scroll', 'touchstart']
    eventos.forEach((e) => window.addEventListener(e, registrar, { capture: true, passive: true }))
    document.addEventListener('visibilitychange', alVolver)
    const reloj = setInterval(revisar, REVISION_CADA_MS)
    return () => {
      clearInterval(reloj)
      document.removeEventListener('visibilitychange', alVolver)
      eventos.forEach((e) => window.removeEventListener(e, registrar, { capture: true }))
    }
  }, [usuario, salir])

  const abrirSesion = (r) => {
    actividad.marcar() // antes del token, para que ninguna pestaña la vea como inactiva
    token.set(r.token)
    setUsuario(r.usuario)
    setErrorSesion('')
    setMotivoSalida(null)
  }

  const iniciarSesion = async (correo, contrasena) => {
    const r = await api.post('/auth/login', { correo, contrasena }, { auth: false })
    if (r.requiereCodigo) return { requiereCodigo: true, usuarioId: r.usuarioId }
    abrirSesion(r)
    return { requiereCodigo: false }
  }

  const confirmarCodigo = async (usuarioId, codigo) => {
    abrirSesion(await api.post('/auth/codigo', { usuarioId, codigo }, { auth: false }))
  }

  // Al cambiar la contraseña la API cierra las sesiones anteriores y entrega un token nuevo para esta.
  // Una API sin actualizar responde 401 tanto si la contraseña actual está mal como si venció la sesión:
  // se pregunta por la sesión aparte, y solo esa respuesta puede cerrarla.
  const cambiarContrasena = async (actual, nueva) => {
    try {
      const r = await api.patch('/auth/contrasena', { actual, nueva }, { cierraSesion: false })
      if (r.token) token.set(r.token)
      setUsuario((u) => u && { ...u, debeCambiarContrasena: false })
      return r
    } catch (err) {
      if (err.status === 401) await api.get('/auth/yo').catch(() => {})
      throw err
    }
  }

  const limpiarMotivoSalida = () => setMotivoSalida(null)

  return (
    <AuthContext.Provider value={{ usuario, cargando, errorSesion, recuperarSesion, motivoSalida, iniciarSesion, confirmarCodigo, cambiarContrasena, salir, limpiarMotivoSalida }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}

// Reexportado para que las páginas distingan un error de la API de uno de red/inesperado
export { ApiError }
