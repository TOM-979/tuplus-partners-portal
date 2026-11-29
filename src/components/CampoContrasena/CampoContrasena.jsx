import { useState } from 'react'
import './CampoContrasena.css'
import Field from '../Field/Field.jsx'

// Campo de contraseña con botón para mostrarla u ocultarla.
export default function CampoContrasena({ id, label, hint, error, ...props }) {
  const [visible, setVisible] = useState(false)
  return (
    <Field id={id} label={label} hint={hint} error={error}>
      {(a) => (
        <div className="clave">
          <input {...a} name={id} {...props} type={visible ? 'text' : 'password'} spellCheck={false} autoCapitalize="none" autoCorrect="off" />
          <button type="button" className="clave__ver" aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'} aria-pressed={visible} aria-controls={id} onClick={() => setVisible((v) => !v)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />
              {visible && <path d="m3 3 18 18" />}
            </svg>
          </button>
        </div>
      )}
    </Field>
  )
}
