import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sesionInactiva, celdaCsv, enlaceSeguro, requisitosContrasena, contrasenaLista, leerBorrador, empaquetarBorrador, politicaContenido } from '../src/lib/seguridad.js'

const MIN = 60 * 1000

test('sesionInactiva: vence solo al superar el plazo', () => {
  assert.equal(sesionInactiva(1000, 1000 + 29 * MIN, 30), false)
  assert.equal(sesionInactiva(1000, 1000 + 30 * MIN, 30), true)
})
test('sesionInactiva: sin marca o con marca inválida, se considera vencida', () => {
  for (const marca of [null, undefined, '', 'abc']) assert.equal(sesionInactiva(marca, 5000, 30), true)
})
test('celdaCsv: neutraliza fórmulas, también tras espacios', () => {
  for (const v of ['=1+1', '+51', '-2', '@x', '  =HYPERLINK("a")', '\tx', '\rx', '\n=1']) assert.ok(celdaCsv(v).startsWith('"\''), JSON.stringify(v))
  assert.equal(celdaCsv('Comercial "Sur"'), '"Comercial ""Sur"""')
  assert.equal(celdaCsv(null), '""')
  assert.equal(celdaCsv(1500.5), '"1500.5"')
})
test('enlaceSeguro: solo https sin credenciales', () => {
  assert.equal(enlaceSeguro('https://video.example/a'), 'https://video.example/a')
  for (const v of ['javascript:alert(1)', 'http://x.com', 'data:text/html,hi', 'https://user:pw@x.com', 'no es enlace', '', null]) assert.equal(enlaceSeguro(v), null, String(v))
})
test('requisitosContrasena: exige largo, letras y número, y distinta de la actual', () => {
  const ok = (n, a) => requisitosContrasena(n, a).every((r) => r.cumple)
  assert.equal(ok('abcdefgh12', 'otra'), true)
  assert.equal(ok('abc12', 'otra'), false)
  assert.equal(ok('abcdefghij', 'otra'), false)
  assert.equal(ok('1234567890', 'otra'), false)
  assert.equal(ok('abcdefgh12', 'abcdefgh12'), false)
  assert.equal(ok('a1' + 'x'.repeat(80), 'otra'), false) // bcrypt ignora más de 72 bytes
})
test('contrasenaLista: además de los requisitos, deben coincidir', () => {
  assert.equal(contrasenaLista('abcdefgh12', 'abcdefgh12'), true)
  assert.equal(contrasenaLista('abcdefgh12', 'abcdefgh13'), false)
  assert.equal(contrasenaLista('abcdefgh12', 'abcdefgh12', 'abcdefgh12'), false)
})
test('borrador: caduca a las 24 horas y nunca conserva consentimientos', () => {
  const texto = empaquetarBorrador({ nombre: 'Ana', privacidad: true, terminos: true }, 1000)
  assert.deepEqual(leerBorrador(texto, 1000 + 60 * MIN), { nombre: 'Ana' })
  assert.equal(leerBorrador(texto, 1000 + 25 * 60 * MIN), null)
})
test('borrador: descarta formato antiguo, basura y campos que no son texto', () => {
  assert.equal(leerBorrador('{"nombre":"Ana"}', 0), null)
  assert.equal(leerBorrador('no json', 0), null)
  assert.equal(leerBorrador(null, 0), null)
  assert.deepEqual(leerBorrador(JSON.stringify({ guardado: 0, datos: { nombre: { x: 1 }, correo: 'a@b.pe', otro: 'x' } }), 1), { correo: 'a@b.pe' })
})
test('politicaContenido: solo permite conectar con el propio portal y la API', () => {
  const csp = politicaContenido('https://api.tuplus.pe/api')
  assert.match(csp, /default-src 'self'/)
  assert.match(csp, /script-src 'self'(;|$)/)
  assert.match(csp, /connect-src 'self' https:\/\/api\.tuplus\.pe(;|$)/)
  assert.match(csp, /object-src 'none'/)
  assert.match(politicaContenido('/api'), /connect-src 'self'(;|$)/)
})
