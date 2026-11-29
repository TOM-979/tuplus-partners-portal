import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import './Cuenta.css'
import NuevaContrasena from '../../components/NuevaContrasena/NuevaContrasena.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { api, ApiError } from '../../lib/api.js'
import { contrasenaLista } from '../../lib/seguridad.js'

// El código se guarda solo en memoria. Así sigue disponible aunque la pantalla se vuelva a montar
// (por ejemplo, al cerrar la sesión abierta), después de borrarlo de la barra de direcciones.
let codigoLeido = ''

// Destino del enlace de recuperación. El código llega tras "#", que el navegador no envía a ningún servidor.
export default function Restablecer() {
  const { usuario, salir } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [codigo] = useState(() => {
    const nuevo = new URLSearchParams(location.hash.slice(1)).get('codigo')
    if (nuevo) codigoLeido = nuevo
    return codigoLeido
  })
  const [nueva, setNueva] = useState('')
  const [repetida, setRepetida] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const lista = contrasenaLista(nueva, repetida)

  // Se borra el código de la barra de direcciones y del historial en cuanto se lee
  useEffect(() => {
    if (location.hash) navigate(location.pathname, { replace: true })
  }, [location.hash, location.pathname, navigate])

  const guardar = async (e) => {
    e.preventDefault()
    if (!lista) return
    setError(''); setEnviando(true)
    try {
      const r = await api.post('/auth/restablecer', { codigo, nueva }, { auth: false })
      codigoLeido = ''
      setMensaje(r.mensaje)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo cambiar tu contraseña.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <section className="card cuenta" aria-labelledby="restablecer-titulo">
      <h1 id="restablecer-titulo">Crea una nueva contraseña</h1>
      {mensaje ? (
        <>
          <p className="cuenta__ok" role="status">{mensaje}</p>
          {/* Una sesión que siguiera abierta aquí ya no es válida: se cierra antes de volver al acceso */}
          <Link className="btn btn-primary" to="/acceso" onClick={() => usuario && salir()}>Iniciar sesión</Link>
        </>
      ) : !codigo ? (
        <>
          <p role="alert">Este enlace está incompleto. Ábrelo desde el correo o pide uno nuevo.</p>
          <Link className="btn btn-primary" to="/recuperar">Pedir un enlace nuevo</Link>
        </>
      ) : (
        <>
          <form onSubmit={guardar} noValidate>
            <NuevaContrasena nueva={nueva} repetida={repetida} onNueva={setNueva} onRepetida={setRepetida} />
            {error && <p className="field__error" role="alert">{error}</p>}
            <button type="submit" className="btn btn-primary" disabled={enviando || !lista}>{enviando ? 'Guardando…' : 'Guardar contraseña'}</button>
          </form>
          {error && <Link className="btn btn-ghost" to="/recuperar">Pedir un enlace nuevo</Link>}
        </>
      )}
    </section>
  )
}
