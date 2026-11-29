# Seguridad de `tuplus-partners-api`

Auditoría y correcciones del 29/11/2026 sobre la copia local de la API (base `a2736fb`). Los cambios están **sin commit
y sin desplegar**; `npm test` pasa (103 comprobaciones) sobre la base local de pruebas.

## Corregido

| Problema | Corrección |
|---|---|
| Los correos no salían en producción | Envío SMTP con `nodemailer`; si falla, responde 503 y la activación se deshace |
| Un Líder leía historiales de otro territorio | Control de alcance en `historialDe` |
| Un Líder sin territorio veía toda la red | El alcance falla cerrado |
| Postulación sin límite | 10 envíos por hora y por red |
| Cambiar la contraseña no cerraba sesiones | El token lleva una huella de la contraseña (sin migración) |
| Validación débil de la contraseña nueva | Tipos, 10 a 72 caracteres, letra y número, distinta de la actual, límite de intentos |
| El acceso revelaba qué cuentas existían | Respuesta única; la suspensión solo se explica con la clave correcta |
| La cuenta se bloqueaba al 4.º fallo y el contador podía desbordar | Bloquea al 5.º y el contador tiene tope |
| Intentos del código superables en paralelo o variando el identificador | Operaciones condicionales e identificador normalizado |
| Clave de integración sin protección | Comparación en tiempo constante y límite de intentos |
| La contraseña temporal no se obligaba a cambiar | Cambio obligatorio y caducidad de 72 horas |
| La inactividad solo se controlaba en el navegador | Sesiones registradas en la base; `POST /auth/salir` |
| No se podía recuperar la contraseña | `POST /auth/recuperar` y `/auth/restablecer` con enlace de un solo uso (30 minutos) |
| Un motivo demasiado largo provocaba error 500 | Se rechaza con 400 |

## Al desplegar

1. Respaldar la base. La migración `011_seguridad.sql` solo crea tres tablas (`sesiones`, `claves_temporales`,
   `recuperaciones`); la aplica `npm run db:desplegar`.
2. Definir en Railway `SMTP_USER`, `SMTP_PASS` (y `SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM`), y
   `PORTAL_URL=https://tuplus-partners-portal.vercel.app` (o el dominio propio).
3. Confirmar `TRUST_PROXY=1` y que `INACTIVIDAD_MINUTOS` coincida con `VITE_INACTIVIDAD_MINUTOS` del portal.
4. Publicar el portal y, enseguida, la API. Hasta que la API esté publicada, "¿Olvidaste tu contraseña?" mostrará un error.
5. Todas las sesiones abiertas se cierran una vez. Las cuentas ya existentes no quedan obligadas a cambiar contraseña.

## Pendiente

- Probar un envío real de correo con el proveedor de producción.
- Publicar el aviso de privacidad y los términos que acepta la postulación.
- El token sigue en `localStorage`; pasarlo a una cookie `HttpOnly` requiere que portal y API compartan dominio.
- Revisar configuración de Railway, accesos a la base, respaldos y claves de producción.
