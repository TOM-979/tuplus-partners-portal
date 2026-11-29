// Reglas de seguridad y privacidad del portal, como funciones puras (probadas en tests/).
// El servidor sigue siendo quien decide los permisos: esto protege lo que ocurre en el navegador.

// ¿Pasó el plazo sin actividad? Sin una marca válida, se asume que sí.
export function sesionInactiva(ultimaActividad, ahora, minutos) {
  const marca = Number(ultimaActividad)
  if (!ultimaActividad || !Number.isFinite(marca)) return true
  return ahora - marca >= minutos * 60 * 1000
}

// Celda de CSV: entre comillas y sin que Excel la interprete como fórmula.
export function celdaCsv(valor) {
  const texto = String(valor ?? '').replace(/^(?=\s*[=+\-@]|[\t\r\n])/, "'")
  return `"${texto.replaceAll('"', '""')}"`
}

// Devuelve el enlace solo si es HTTPS y no esconde usuario o contraseña; si no, null.
export function enlaceSeguro(valor) {
  try {
    const url = new URL(valor)
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null
  } catch {
    return null
  }
}

// Requisitos de una contraseña nueva, para mostrarlos mientras se escribe.
export function requisitosContrasena(nueva, actual) {
  const bytes = new TextEncoder().encode(nueva).length
  return [
    { id: 'largo', texto: 'Entre 10 y 72 caracteres', cumple: nueva.length >= 10 && bytes <= 72 },
    { id: 'mezcla', texto: 'Al menos una letra y un número', cumple: /\p{L}/u.test(nueva) && /\d/.test(nueva) },
    { id: 'distinta', texto: 'Distinta de la actual', cumple: nueva.length > 0 && nueva !== actual },
  ]
}

// Borrador de la postulación: guarda datos personales, así que caduca solo.
export const VIGENCIA_BORRADOR_MS = 24 * 60 * 60 * 1000
const CAMPOS_BORRADOR = ['nombre', 'correo', 'telefono', 'territorio', 'experiencia', 'sectores', 'disponibilidad', 'motivo']

const soloCamposDeTexto = (datos) =>
  Object.fromEntries(CAMPOS_BORRADOR.filter((c) => typeof datos?.[c] === 'string').map((c) => [c, datos[c]]))

export function empaquetarBorrador(datos, ahora) {
  return JSON.stringify({ guardado: ahora, datos: soloCamposDeTexto(datos) })
}

// null si no hay borrador, está vencido o tiene un formato que no reconocemos.
export function leerBorrador(texto, ahora) {
  try {
    const { guardado, datos } = JSON.parse(texto)
    if (typeof guardado !== 'number' || ahora - guardado >= VIGENCIA_BORRADOR_MS) return null
    return soloCamposDeTexto(datos)
  } catch {
    return null
  }
}

// Política de seguridad de contenido: el portal solo carga lo suyo y solo habla con su API.
export function politicaContenido(urlApi) {
  let origenApi = ''
  try { origenApi = ` ${new URL(urlApi).origin}` } catch { /* ruta relativa: ya la cubre 'self' */ }
  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self' data:",
    `connect-src 'self'${origenApi}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ')
}

// ¿Se puede enviar? Cumple los requisitos y coincide con la repetición.
export const contrasenaLista = (nueva, repetida, actual = '') =>
  requisitosContrasena(nueva, actual).every((r) => r.cumple) && nueva === repetida
