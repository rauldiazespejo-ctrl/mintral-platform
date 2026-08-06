# Política de seguridad

## Versiones soportadas

| Versión | Soportada |
| ------- | --------- |
| 1.1.x   | Sí        |
| < 1.1   | No        |

## Reportar una vulnerabilidad

No abras un issue público para vulnerabilidades de seguridad.

1. Usa la pestaña **Security → Report a vulnerability** de este repositorio
   (GitHub Private Vulnerability Reporting), o
2. Escribe al mantenedor por correo con el asunto `[SECURITY] mintral-platform`.

Incluye: descripción del problema, pasos para reproducirlo, impacto potencial
y, si es posible, una propuesta de mitigación.

**Compromiso de respuesta**: acuse de recibo en 72 horas, evaluación inicial
en 7 días y, si se confirma, un fix o mitigación publicado en 30 días según
severidad.

## Alcance

- Backend Hono/tRPC (`api/`), autenticación y sesiones (`api/kimi/`,
  `api/local-auth.ts`), esquema y migraciones (`db/`), y la cadena de
  despliegue (`Dockerfile`, `docker-compose.yml`, `nginx.conf`, CI).
- Las dependencias se auditan en CI con `npm audit` y Trivy; reportes sobre
  CVEs ya conocidos y cubiertos por esas herramientas no son necesarios.
