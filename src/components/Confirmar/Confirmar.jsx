import { useEffect, useRef } from 'react'
import './Confirmar.css'

// Pide una segunda confirmación antes de una decisión que afecta a otras personas.
// Usa <dialog> nativo: atrapa el foco, cierra con Escape y devuelve el foco al botón de origen.
export default function Confirmar({ pregunta, onCancelar }) {
  const ref = useRef(null)
  useEffect(() => {
    if (pregunta) ref.current?.showModal()
    else ref.current?.close()
  }, [pregunta])

  return (
    <dialog ref={ref} className="confirmar" aria-labelledby="confirmar-titulo" aria-describedby="confirmar-texto"
      onCancel={(e) => { e.preventDefault(); onCancelar() }}>
      {pregunta && (
        <>
          <h2 id="confirmar-titulo">{pregunta.titulo}</h2>
          <p id="confirmar-texto">{pregunta.texto}</p>
          <div className="confirmar__acciones">
            {/* El foco empieza en Cancelar: un Enter de más no ejecuta la acción */}
            <button type="button" className="btn btn-ghost" autoFocus onClick={onCancelar}>Cancelar</button>
            <button type="button" className="btn btn-primary" onClick={() => { onCancelar(); pregunta.alConfirmar() }}>{pregunta.accion}</button>
          </div>
        </>
      )}
    </dialog>
  )
}
