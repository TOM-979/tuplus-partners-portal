import { useEffect, useRef, useState } from 'react'
import './GestionPartner.css'
import Confirmar from '../../components/Confirmar/Confirmar.jsx'
import { Input, Notice } from '../../components/Workspace/Workspace.jsx'
import { api } from '../../lib/api.js'

const RANGOS = ['L0', 'L1', 'L2', 'L3', 'L4', 'L5']
const ACCION = { activado: 'Activación', cambio_nivel: 'Cambio de rango', asignar_lider_regional: 'Nombrado Líder Regional', quitar_lider_regional: 'Se quitó el Liderazgo Regional' }

// Dirección cambia el rango o la función territorial de un Partner, con motivo e historial.
export default function GestionPartner({ partner, onCambio, onCerrar }) {
  const [nivel, setNivel] = useState(partner.nivel)
  const [motivo, setMotivo] = useState('')
  const [historial, setHistorial] = useState(null)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [pregunta, setPregunta] = useState(null)
  const [ocupado, setOcupado] = useState(false)
  const panelRef = useRef(null)
  const lider = !!partner.es_lider_regional

  const cargarHistorial = () => api.get(`/direccion/historial/partner/${partner.id}`).then((r) => setHistorial(r.datos)).catch((e) => setError(e.message))
  useEffect(() => {
    setNivel(partner.nivel); setMotivo(''); setHistorial(null); setError(''); setAviso('')
    cargarHistorial()
    panelRef.current?.focus({ preventScroll: true })
    panelRef.current?.scrollIntoView({ block: 'nearest' })
  }, [partner.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const aplicar = async (accion, mensaje) => {
    setOcupado(true); setError(''); setAviso('')
    try {
      await accion()
      setMotivo(''); setAviso(mensaje)
      await Promise.all([onCambio(), cargarHistorial()])
    } catch (e) { setError(e.message) } finally { setOcupado(false) }
  }
  const cuerpo = () => ({ motivo: motivo.trim() || undefined })

  const pedirRango = (e) => {
    e.preventDefault()
    setPregunta({
      titulo: `¿Cambiar a ${partner.nombre} de ${partner.nivel} a ${nivel}?`,
      texto: 'El cambio se aplica de inmediato y queda en su historial.',
      accion: 'Cambiar rango',
      alConfirmar: () => aplicar(() => api.patch(`/direccion/partners/${partner.id}/nivel`, { nivel, ...cuerpo() }), `Rango actualizado a ${nivel}.`),
    })
  }
  const pedirLiderazgo = () => setPregunta({
    titulo: lider ? `¿Quitar el Liderazgo Regional a ${partner.nombre}?` : `¿Nombrar a ${partner.nombre} Líder Regional?`,
    texto: lider ? 'Dejará de ver la cartera y las postulaciones de su territorio.' : `Verá la cartera y las postulaciones de todo el territorio ${partner.territorio}.`,
    accion: lider ? 'Quitar función' : 'Nombrar Líder',
    alConfirmar: () => aplicar(
      () => (lider
        ? api.del(`/direccion/partners/${partner.id}/lider-regional`, cuerpo())
        : api.patch(`/direccion/partners/${partner.id}/nivel`, { nivel: 'L6', ...cuerpo() })),
      lider ? 'Se quitó la función de Líder Regional.' : 'Ahora es Líder Regional.'),
  })

  return (
    <section ref={panelRef} tabIndex={-1} className="card work-stack" aria-labelledby="gestion-partner">
      <Confirmar pregunta={pregunta} onCancelar={() => setPregunta(null)} />
      <div className="work-section-head">
        <div>
          <h2 id="gestion-partner">{partner.nombre}</h2>
          <p className="work-muted">{partner.codigo} · {partner.territorio} · {partner.nivel}{lider ? ' · Líder Regional' : ''}</p>
        </div>
        <button type="button" className="btn btn-ghost" onClick={onCerrar}>Cerrar</button>
      </div>
      <Notice error>{error}</Notice>
      <Notice>{aviso}</Notice>
      <form className="work-fields" onSubmit={pedirRango}>
        <Input label="Rango"><select value={nivel} onChange={(e) => setNivel(e.target.value)}>{RANGOS.map((r) => <option key={r}>{r}</option>)}</select></Input>
        <Input label="Motivo (queda en el historial)" maxLength={255} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
        <div className="work-actions">
          <button type="submit" className="btn btn-primary" disabled={ocupado || nivel === partner.nivel}>Cambiar rango</button>
          <button type="button" className="btn btn-ghost" disabled={ocupado} onClick={pedirLiderazgo}>{lider ? 'Quitar Liderazgo Regional' : 'Nombrar Líder Regional'}</button>
        </div>
      </form>
      <h3>Historial</h3>
      {!historial ? <p className="work-muted">Cargando historial…</p> : historial.length === 0 ? <p className="work-muted">Sin cambios registrados.</p> : (
        <ol className="partner-historial">
          {historial.map((h, i) => (
            <li key={i}>
              <strong>{ACCION[h.accion] || h.accion}</strong>
              {h.valor_anterior && h.valor_nuevo ? `: ${h.valor_anterior} → ${h.valor_nuevo}` : h.valor_nuevo ? `: ${h.valor_nuevo}` : ''}
              <br /><span className="work-muted">{new Date(h.creado_en).toLocaleString('es-PE', { timeZone: 'America/Lima', dateStyle: 'short', timeStyle: 'short' })}{h.motivo ? ` · ${h.motivo}` : ''}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
