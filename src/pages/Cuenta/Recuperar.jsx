import { useState } from 'react'
import { Link } from 'react-router-dom'
import './Cuenta.css'
import Field from '../../components/Field/Field.jsx'
import Icon from '../../components/Icon/Icon.jsx'
import { api, ApiError } from '../../lib/api.js'

// Pide por correo un enlace para crear una contraseña nueva. La respuesta no dice si la cuenta existe.
export default function Recuperar() {
  const [correo, setCorreo] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const pedir = async (e) => {
    e.preventDefault()
    setError(''); setEnviando(true)
    try {
      const r = await api.post('/auth/recuperar', { correo: correo.trim().toLowerCase() }, { auth: false })
      setMensaje(r.mensaje)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo pedir el enlace.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <section className="card cuenta" aria-labelledby="recuperar-titulo">
      <h1 id="recuperar-titulo">Recupera tu contraseña</h1>
      {mensaje ? (
        <>
          <p className="cuenta__ok" role="status">{mensaje}</p>
          <p>El enlace vence en 30 minutos. Si no lo ves, revisa la carpeta de correo no deseado.</p>
        </>
      ) : (
        <>
          <p>Escribe el correo de tu cuenta y te enviaremos un enlace para crear una nueva.</p>
          <form onSubmit={pedir} noValidate>
            <Field id="correo" label="Correo electrónico" error={error}>
              {(a) => <input {...a} type="email" name="correo" autoComplete="email" inputMode="email" spellCheck={false} maxLength={160} required value={correo} onChange={(e) => setCorreo(e.target.value)} />}
            </Field>
            <button type="submit" className="btn btn-primary" disabled={enviando || !correo.trim()}>{enviando ? 'Enviando…' : 'Enviar enlace'}</button>
          </form>
        </>
      )}
      <Link className="btn btn-ghost" to="/acceso"><Icon name="arrowLeft" size={18} /> Volver al acceso</Link>
    </section>
  )
}
