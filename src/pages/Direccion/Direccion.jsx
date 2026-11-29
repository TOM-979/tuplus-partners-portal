import { useEffect, useState } from 'react'
import './Direccion.css'
import PageHeader from '../../components/PageHeader/PageHeader.jsx'
import StatCard from '../../components/StatCard/StatCard.jsx'
import Badge from '../../components/Badge/Badge.jsx'
import Icon from '../../components/Icon/Icon.jsx'
import { Cargando, ErrorEstado, Vacio } from '../../components/Estado/Estado.jsx'
import Confirmar from '../../components/Confirmar/Confirmar.jsx'
import { Notice } from '../../components/Workspace/Workspace.jsx'
import { useAuth, ApiError } from '../../context/AuthContext.jsx'
import { api } from '../../lib/api.js'
import { EXPERIENCIA, DISPONIBILIDAD, etiqueta } from '../../lib/postulacion.js'

const TERRITORIO_ESTADO = {
  abierta: { label: 'Convocatoria abierta', tone: 'ok' },
  revision: { label: 'Revisión en curso', tone: 'info' },
  proximamente: { label: 'Próximamente', tone: 'warn' },
  cerrada: { label: 'Convocatoria cerrada', tone: 'neutral' },
  activa: { label: 'Operación activa', tone: 'gold' },
}
const POSTULACION_ESTADO = {
  recibida: { label: 'Postulación recibida', tone: 'info' },
  preseleccionado: { label: 'Preseleccionado', tone: 'ok' },
  aclaracion: { label: 'Aclaración pedida', tone: 'warn' },
  no_seleccionado: { label: 'No seleccionado', tone: 'neutral' },
  aprobado: { label: 'Activado como Partner', tone: 'gold' },
}
const decisiones = [
  { estado: 'preseleccionado', label: 'Preseleccionar' },
  { estado: 'aclaracion', label: 'Pedir aclaración' },
  { estado: 'no_seleccionado', label: 'No seleccionar' },
]

export default function Direccion() {
  const { usuario } = useAuth()
  const soloDireccion = usuario.rol === 'direccion'

  const [datos, setDatos] = useState(null)
  const [estado, setEstado] = useState({ cargando: true, error: '' })
  const [procesando, setProcesando] = useState(null)
  const [aviso, setAviso] = useState(null) // { texto, error }
  const [pregunta, setPregunta] = useState(null)

  const cargar = () => {
    setEstado({ cargando: true, error: '' })
    Promise.all([api.get('/direccion/resumen'), api.get('/direccion/postulaciones'), api.get('/direccion/territorios')])
      .then(([r, p, t]) => setDatos({ resumen: r.dato, postulaciones: p.datos, territorios: t.datos }))
      .catch((err) => setEstado({ cargando: false, error: err instanceof ApiError ? err.message : 'No se pudo cargar el panel de Dirección.' }))
      .finally(() => setEstado((e) => ({ ...e, cargando: false })))
  }
  useEffect(cargar, [])

  const decidir = async (id, nuevoEstado) => {
    setProcesando(id)
    try {
      const r = await api.patch(`/direccion/postulaciones/${id}`, { estado: nuevoEstado })
      setDatos((d) => ({ ...d, postulaciones: d.postulaciones.map((p) => (p.id === id ? r.dato : p)) }))
      setAviso({ texto: `${r.dato.codigo}: ${POSTULACION_ESTADO[nuevoEstado].label}.` })
    } catch (err) {
      setAviso({ error: true, texto: err instanceof ApiError ? err.message : 'No se pudo actualizar la postulación.' })
    } finally {
      setProcesando(null)
    }
  }

  const activar = async (id) => {
    setProcesando(id)
    try {
      const r = await api.post(`/direccion/postulaciones/${id}/activar`)
      setDatos((d) => ({ ...d, postulaciones: d.postulaciones.map((p) => (p.id === id ? { ...p, estado: 'aprobado' } : p)) }))
      setAviso({ texto: `Activado como Partner ${r.dato.codigo}. Confirma con la persona que recibió en su correo la contraseña temporal.` })
    } catch (err) {
      setAviso({ error: true, texto: err instanceof ApiError ? err.message : 'No se pudo activar la postulación.' })
    } finally {
      setProcesando(null)
    }
  }

  const cambiarTerritorio = async (id, nuevoEstado) => {
    const anterior = datos.territorios.find((t) => t.id === id).estado
    setDatos((d) => ({ ...d, territorios: d.territorios.map((t) => (t.id === id ? { ...t, estado: nuevoEstado } : t)) }))
    try {
      await api.patch(`/direccion/territorios/${id}`, { estado: nuevoEstado })
      setAviso({ texto: `Estado actualizado: ${TERRITORIO_ESTADO[nuevoEstado].label}.` })
    } catch (err) {
      setDatos((d) => ({ ...d, territorios: d.territorios.map((t) => (t.id === id ? { ...t, estado: anterior } : t)) }))
      setAviso({ error: true, texto: err instanceof ApiError ? err.message : 'No se pudo cambiar el estado del territorio.' })
    }
  }

  const pedirActivacion = (a) => setPregunta({
    titulo: `¿Activar a ${a.nombre} como Partner?`,
    texto: `Se creará su cuenta con el correo ${a.correo} y se le enviará una contraseña temporal. Esta acción no se puede deshacer desde el portal.`,
    accion: 'Sí, activar', alConfirmar: () => activar(a.id),
  })
  const pedirDecision = (a, d) => {
    if (d.estado !== 'no_seleccionado') return decidir(a.id, d.estado)
    setPregunta({
      titulo: `¿No seleccionar a ${a.nombre}?`,
      texto: `La postulación ${a.codigo} quedará como no seleccionada y la decisión se registrará en el historial.`,
      accion: 'No seleccionar', alConfirmar: () => decidir(a.id, d.estado),
    })
  }
  const pedirTerritorio = (t, nuevoEstado) => setPregunta({
    titulo: `¿Cambiar ${t.nombre} a “${TERRITORIO_ESTADO[nuevoEstado].label}”?`,
    texto: 'El cambio se ve de inmediato en la postulación y en la web corporativa.',
    accion: 'Cambiar estado', alConfirmar: () => cambiarTerritorio(t.id, nuevoEstado),
  })

  if (estado.cargando) return <div className="card"><Cargando texto="Cargando el panel de Dirección…" /></div>
  if (estado.error) return <div className="card"><ErrorEstado mensaje={estado.error} onReintentar={cargar} /></div>

  const { resumen, postulaciones, territorios } = datos
  const pendientes = postulaciones.filter((p) => p.estado === 'recibida')

  return (
    <>
      <PageHeader title="Panel de Dirección" description={soloDireccion ? 'Supervisión de la red, los territorios y las postulaciones.' : 'Supervisión de tu territorio como Líder Regional.'} />

      <div className="dir-stats">
        <StatCard icon="users" label="Partners activos" value={resumen.partners.activos ?? 0} note={`de ${resumen.partners.total} en total`} />
        <StatCard icon="mail" label="Postulaciones por revisar" value={pendientes.length} />
        <StatCard icon="check" label="Preseleccionadas" value={resumen.postulaciones.preseleccionadas ?? 0} />
        <StatCard icon="award" label="Activadas como Partner" value={resumen.postulaciones.aprobadas ?? 0} />
      </div>

      <div className="dir-aviso"><Notice error={aviso?.error}>{aviso?.texto}</Notice></div>
      <Confirmar pregunta={pregunta} onCancelar={() => setPregunta(null)} />

      <section className="dir-section" aria-labelledby="territorios">
        <h2 id="territorios">Territorios y convocatorias</h2>
        <p className="muted">Abre, pausa o cierra una convocatoria. La web corporativa muestra el estado elegido.</p>
        <div className="table-wrap dir-table">
          <table>
            <thead><tr><th>Territorio</th><th>Estado</th><th>Cupos</th><th>{soloDireccion ? 'Cambiar estado' : ''}</th></tr></thead>
            <tbody>
              {territorios.map((t) => (
                <tr key={t.id}>
                  <td><strong>{t.nombre}</strong><br /><span className="muted">{t.region}</span></td>
                  <td><Badge tone={(TERRITORIO_ESTADO[t.estado] || TERRITORIO_ESTADO.proximamente).tone}>{(TERRITORIO_ESTADO[t.estado] || TERRITORIO_ESTADO.proximamente).label}</Badge></td>
                  <td className="dir-cap">{t.capacidad ? <span className="muted">Cupo: {t.capacidad}</span> : <span className="muted">Sin cupo definido</span>}</td>
                  <td>{soloDireccion && (
                    <>
                      <label className="visually-hidden" htmlFor={`st-${t.id}`}>Estado de {t.nombre}</label>
                      <select id={`st-${t.id}`} className="dir-select" value={t.estado} onChange={(e) => pedirTerritorio(t, e.target.value)}>
                        {Object.entries(TERRITORIO_ESTADO).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                      </select>
                    </>
                  )}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="dir-grid">
        <section className="dir-section" aria-labelledby="bandeja">
          <h2 id="bandeja">Bandeja de revisión</h2>
          <p className="muted">La decisión la toma una persona y queda registrada en el historial.</p>
          {postulaciones.length === 0 ? (
            <Vacio titulo="No hay postulaciones todavía" texto="Aparecerán aquí en cuanto alguien postule a la Red." icono="info" />
          ) : (
            <ul className="dir-apps">
              {postulaciones.map((a) => (
                <li key={a.id} className="card dir-app">
                  <div className="dir-app__head">
                    <div>
                      <p className="dir-app__id">{a.codigo} · {a.nombre}</p>
                      <p className="muted">{a.territorio} · recibida el {new Date(a.creado_en).toLocaleDateString('es-PE')}</p>
                    </div>
                    <Badge tone={POSTULACION_ESTADO[a.estado].tone}>{POSTULACION_ESTADO[a.estado].label}</Badge>
                  </div>
                  <details className="dir-app__detalle">
                    <summary>Ver postulación</summary>
                    <dl>
                      <div><dt>Correo</dt><dd><a href={`mailto:${a.correo}`}>{a.correo}</a></dd></div>
                      <div><dt>Teléfono</dt><dd>{a.telefono ? <a href={`tel:${a.telefono.replace(/[^+\d]/g, '')}`}>{a.telefono}</a> : 'No indicado'}</dd></div>
                      <div><dt>Experiencia en ventas</dt><dd>{etiqueta(EXPERIENCIA, a.experiencia)}</dd></div>
                      <div><dt>Horas por semana</dt><dd>{etiqueta(DISPONIBILIDAD, a.disponibilidad)}</dd></div>
                      <div><dt>Sectores que conoce</dt><dd>{a.sectores || 'No indicado'}</dd></div>
                      <div className="dir-app__motivo"><dt>Por qué quiere ser Partner</dt><dd>{a.motivo || 'No indicado'}</dd></div>
                    </dl>
                  </details>
                  {a.estado !== 'aprobado' && (
                    <div className="dir-app__actions">
                      {decisiones.map((d) => (
                        <button key={d.estado} type="button" className="btn btn-ghost" disabled={a.estado === d.estado || procesando === a.id}
                          onClick={() => pedirDecision(a, d)}>{d.label}</button>
                      ))}
                      <button type="button" className="btn btn-gold" disabled={procesando === a.id} onClick={() => pedirActivacion(a)}>
                        {procesando === a.id ? 'Procesando…' : 'Activar como Partner'}
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

      </div>
    </>
  )
}
