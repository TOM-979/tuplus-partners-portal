import './NuevaContrasena.css'
import CampoContrasena from '../CampoContrasena/CampoContrasena.jsx'
import Icon from '../Icon/Icon.jsx'
import { requisitosContrasena } from '../../lib/seguridad.js'

// Nueva contraseña + requisitos a la vista + repetición.
export default function NuevaContrasena({ nueva, repetida, actual, onNueva, onRepetida }) {
  const noCoincide = repetida.length > 0 && repetida !== nueva
  return (
    <>
      <CampoContrasena id="nueva" label="Nueva contraseña" autoComplete="new-password" maxLength={72} required value={nueva} onChange={(e) => onNueva(e.target.value)} />
      <ul className="requisitos" aria-label="Requisitos de la nueva contraseña">
        {requisitosContrasena(nueva, actual ?? '').filter((r) => actual !== undefined || r.id !== 'distinta').map((r) => (
          <li key={r.id} className={r.cumple ? 'is-ok' : ''}>
            <Icon name={r.cumple ? 'check' : 'close'} size={14} /> {r.texto}
            <span className="visually-hidden">{r.cumple ? ': cumplido' : ': pendiente'}</span>
          </li>
        ))}
      </ul>
      <CampoContrasena id="repetida" label="Repite la nueva contraseña" autoComplete="new-password" maxLength={72} required value={repetida} onChange={(e) => onRepetida(e.target.value)} error={noCoincide ? 'Las contraseñas no coinciden.' : ''} />
    </>
  )
}
