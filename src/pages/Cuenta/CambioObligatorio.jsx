import './Cuenta.css'
import FormularioContrasena from '../../components/FormularioContrasena/FormularioContrasena.jsx'
import Icon from '../../components/Icon/Icon.jsx'
import { useAuth } from '../../context/AuthContext.jsx'

// Quien entra con la contraseña temporal elige la suya antes de ver el portal.
export default function CambioObligatorio() {
  const { salir } = useAuth()
  return (
    <section className="card cuenta" aria-labelledby="cambio-titulo">
      <h1 id="cambio-titulo">Crea tu propia contraseña</h1>
      <p>Entraste con la contraseña temporal que te enviamos por correo. Cámbiala para continuar.</p>
      <FormularioContrasena etiquetaActual="Contraseña temporal" textoBoton="Guardar y entrar" />
      <button type="button" className="btn btn-ghost" onClick={() => salir()}><Icon name="logout" size={18} /> Cerrar sesión</button>
    </section>
  )
}
