import { useState } from 'react'
import './FormularioContrasena.css'
import CampoContrasena from '../CampoContrasena/CampoContrasena.jsx'
import NuevaContrasena from '../NuevaContrasena/NuevaContrasena.jsx'
import { useAuth, ApiError } from '../../context/AuthContext.jsx'
import { contrasenaLista } from '../../lib/seguridad.js'

// Cambio de contraseña con sesión abierta (perfil y cambio obligatorio de la temporal).
export default function FormularioContrasena({ etiquetaActual = 'Contraseña actual', textoBoton = 'Guardar nueva contraseña', onListo }) {
  const { cambiarContrasena } = useAuth()
  const [actual, setActual] = useState('')
  const [nueva, setNueva] = useState('')
  const [repetida, setRepetida] = useState('')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const lista = actual && contrasenaLista(nueva, repetida, actual)

  const guardar = async (e) => {
    e.preventDefault()
    if (!lista) return
    setError(''); setGuardando(true)
    try {
      await cambiarContrasena(actual, nueva)
      setActual(''); setNueva(''); setRepetida('')
      onListo?.()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo cambiar tu contraseña.')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form className="form-clave" onSubmit={guardar} noValidate>
      <CampoContrasena id="actual" label={etiquetaActual} autoComplete="current-password" maxLength={128} required value={actual} onChange={(e) => setActual(e.target.value)} />
      <NuevaContrasena nueva={nueva} repetida={repetida} actual={actual} onNueva={setNueva} onRepetida={setRepetida} />
      {error && <p className="field__error" role="alert">{error}</p>}
      <button type="submit" className="btn btn-primary" disabled={guardando || !lista}>{guardando ? 'Guardando…' : textoBoton}</button>
    </form>
  )
}
