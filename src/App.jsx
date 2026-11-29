import { Route, Routes, Navigate } from 'react-router-dom'
import AppLayout from './layouts/AppLayout/AppLayout.jsx'
import PublicLayout from './layouts/PublicLayout/PublicLayout.jsx'
import Acceso from './pages/Acceso/Acceso.jsx'
import Registro from './pages/Registro/Registro.jsx'
import Panel from './pages/Panel/Panel.jsx'
import Perfil from './pages/Perfil/Perfil.jsx'
import Niveles from './pages/Niveles/Niveles.jsx'
import Academia from './pages/Academia/Academia.jsx'
import Crm from './pages/Crm/Crm.jsx'
import Gestion from './pages/Gestion/Gestion.jsx'
import Direccion from './pages/Direccion/Direccion.jsx'
import NoEncontrado from './pages/NoEncontrado/NoEncontrado.jsx'
import Recuperar from './pages/Cuenta/Recuperar.jsx'
import Restablecer from './pages/Cuenta/Restablecer.jsx'
import CambioObligatorio from './pages/Cuenta/CambioObligatorio.jsx'
import { useAuth } from './context/AuthContext.jsx'
import { Cargando, ErrorEstado } from './components/Estado/Estado.jsx'
import AvisoConexion from './components/AvisoConexion/AvisoConexion.jsx'

// Rutas protegidas por rol. El servidor vuelve a validar cada permiso: esto solo oculta la pantalla.
function SoloPara({ roles, children }) {
  const { usuario } = useAuth()
  if (!roles.includes(usuario.rol)) return <Navigate to={['partner', 'direccion'].includes(usuario.rol) ? '/' : '/direccion'} replace />
  return children
}

export default function App() {
  const { usuario, cargando, errorSesion, recuperarSesion, salir } = useAuth()

  if (cargando) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
        <Cargando texto="Cargando el portal…" />
      </div>
    )
  }

  // Hay una sesión guardada pero no se pudo comprobar (sin red o servidor caído)
  if (!usuario && errorSesion) {
    return (
      <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', alignContent: 'center', gap: 8 }}>
        <ErrorEstado mensaje={errorSesion} onReintentar={recuperarSesion} />
        <button type="button" className="btn btn-ghost" onClick={() => salir()}>Cerrar sesión</button>
      </main>
    )
  }

  if (!usuario) {
    return (
      <>
        <AvisoConexion />
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/acceso" element={<Acceso />} />
            <Route path="/postulacion" element={<Registro />} />
            <Route path="/recuperar" element={<Recuperar />} />
            <Route path="/restablecer" element={<Restablecer />} />
            <Route path="*" element={<Navigate to="/acceso" replace />} />
          </Route>
        </Routes>
      </>
    )
  }

  // Con la contraseña temporal no se ve nada más hasta cambiarla
  if (usuario.debeCambiarContrasena) {
    return (
      <>
        <AvisoConexion />
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/restablecer" element={<Restablecer />} />
            <Route path="*" element={<CambioObligatorio />} />
          </Route>
        </Routes>
      </>
    )
  }

  return (
    <>
      <AvisoConexion />
      <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/restablecer" element={<Restablecer />} />
        <Route path="/recuperar" element={<Navigate to="/perfil" replace />} />
        <Route path="/acceso" element={<Navigate to="/" replace />} />
        <Route path="/postulacion" element={<Registro />} />
      </Route>
      <Route element={<AppLayout />}>
        <Route index element={<SoloPara roles={['partner', 'direccion']}><Panel /></SoloPara>} />
        <Route path="perfil" element={<SoloPara roles={['partner', 'lider_regional', 'direccion']}><Perfil /></SoloPara>} />
        <Route path="direccion" element={<SoloPara roles={['direccion', 'lider_regional']}><Direccion /></SoloPara>} />
        <Route path="gestion" element={<SoloPara roles={['direccion', 'lider_regional']}><Gestion /></SoloPara>} />
        <Route path="crm" element={<Crm />} />
        <Route path="academia" element={<SoloPara roles={['partner', 'lider_regional', 'direccion']}><Academia /></SoloPara>} />
        <Route path="niveles" element={<Niveles />} />
        <Route path="*" element={<NoEncontrado />} />
      </Route>
      </Routes>
    </>
  )
}
