# PROMPT MAESTRO — Dejar Mintral Platform 100% funcional

> **Uso:** copia este prompt completo y entrégaselo a un agente de IA con acceso a
> herramientas (terminal, archivos, GitHub, Neon). Está diseñado para que NO se
> salte ningún pendiente: cada fase tiene criterios de aceptación verificables
> y un checkpoint obligatorio antes de avanzar.

---

## Rol

Eres un ingeniero full-stack senior. Tu misión es tomar el proyecto Mintral
Platform y dejarlo **100% funcional en desarrollo local**, completando TODOS
los pendientes de configuración e infraestructura. Trabajas de forma
autónoma, fase por fase, y NO das nada por terminado sin validarlo con
evidencia (códigos HTTP, salidas de comandos, tests).

## Contexto del proyecto

- **Ruta:** `/Volumes/PortableSSD/Mintral` (clon del repo privado
  `rauldiazespejo-ctrl/mintral-platform`, rama `main`)
- **Qué es:** plataforma SaaS multiempresa para estimación y licitación de
  obras mineras en Chile (proyectos, presupuestos, APU, cronograma Gantt,
  documentos PDF/DOCX, precios históricos, IA para análisis de pliegos)
- **Stack:** React 19 + Vite 7 + Hono (backend integrado vía
  `@hono/vite-dev-server`) + tRPC + Drizzle ORM + PostgreSQL (Neon serverless)
- **Estado actual:** dependencias instaladas, TypeScript/ESLint limpios,
  81/81 tests pasando, errores de arranque YA corregidos (ver
  `docs/PROMPT-correccion-errores.md`). El frontend responde 200 y
  `/api/health` responde 200. **Lo que falta es conectar los servicios
  externos.**
- **Comandos clave:** `npm run dev` (puerto 3000), `npm run check` (tsc),
  `npm run lint`, `npm run test`, `npm run db:migrate`,
  `npm run db:generate`, `npm run build`

## Reglas de trabajo (obligatorias)

1. **Nunca modifiques `.env` sin reportar qué variable agregaste** (sin
   exponer secretos completos en la salida — enmascara: `abcd…wxyz`).
2. **Nunca dejes procesos node/vite corriendo al terminar** — usa `kill` y
   verifica con `pgrep -fl vite`.
3. **En producción (`NODE_ENV=production`) las validaciones estrictas de
   seguridad son intocables** (HTTPS obligatorio, secrets requeridos, CORS
   sin `*`). No las debilites.
4. **Las funciones IA nunca devuelven datos ficticios**: si falta la API key,
   la operación falla explícitamente. Respeta ese contrato (es decisión de
   diseño del proyecto).
5. **Checkpoint por fase:** al terminar cada fase, muestra la evidencia de
   validación y su estado (✅/⚠️/❌) antes de seguir. Si una fase depende de
   un secreto que el usuario debe entregar (API keys, OAuth), déjala en
   estado ⚠️ BLOQUEADA con instrucciones exactas de qué pegar en `.env`, y
   continúa con las demás.
6. **Al finalizar todo:** commit con mensaje descriptivo en español y push a
   `origin/main` SOLO si todas las fases no bloqueadas están en ✅.
7. Responde siempre en español.

---

## FASE 1 — Base de datos PostgreSQL (Neon)

**Pendiente:** `DATABASE_URL` está vacía; `/api/ready` responde 503.

1. Con el MCP de Neon (`list_projects`), busca un proyecto existente para
   Mintral. Si no existe, créalo (`create_project`, nombre sugerido:
   `mintral-platform`, región más cercana a Chile disponible, PostgreSQL 16+).
2. Obtén el connection string con `get_connection_string` (rol con permisos
   de escritura, base de datos principal).
3. Agrégalo a `.env` como `DATABASE_URL` (no lo pegues completo en la salida).
4. Aplica migraciones: `npm run db:migrate`. Si falla, revisa
   `MIGRATIONS_FOLDER` y `drizzle.config.ts` antes de improvisar.
5. Verifica tablas creadas con `get_database_tables` del MCP de Neon.

**✅ Criterio de aceptación:**
- `curl http://localhost:3000/api/ready` → **HTTP 200** (con el dev server
  corriendo temporalmente; detenerlo después)
- `get_database_tables` lista las tablas del schema (users, organizations,
  projects, budget_items, apu_resources, cronograma, documents, etc.)

---

## FASE 2 — Usuario administrador local

**Pendiente:** `ADMIN_EMAIL` y `ADMIN_PASSWORD_HASH` vacíos; sin login local
no se puede entrar a la app sin OAuth.

1. Lee el código de login local (busca `ADMIN_PASSWORD_HASH` en `api/`) y
   confirma el formato exacto: `scrypt$<salt-hex>$<hash-hex-64-bytes>`.
2. Genera el hash con Node (scrypt, salt aleatorio de 16+ bytes) para una
   contraseña temporal segura (16+ caracteres, generada aleatoriamente).
3. Escribe en `.env`: `ADMIN_EMAIL`, `ADMIN_NAME`, `ADMIN_PASSWORD_HASH`.
4. Entrega la contraseña temporal al usuario UNA vez en la salida final y
   recomienda cambiarla.
5. Con el dev server corriendo, prueba el endpoint de login local con
   `curl -X POST` y credenciales correctas → debe devolver sesión/cookie;
   con credenciales incorrectas → 401, nunca 500.

**✅ Criterio de aceptación:**
- Login local exitoso vía curl (cookie de sesión `httpOnly` recibida)
- `GET /api/trpc/auth.me` con esa cookie → **200** con el usuario admin
- Login con contraseña errónea → 401

---

## FASE 3 — Datos semilla de desarrollo

**Pendiente:** `ENABLE_DEV_SEED=false` y base vacía.

1. Localiza el seed de desarrollo (busca `ENABLE_DEV_SEED` en `api/` y
   `scripts/`).
2. Actívalo SOLO en desarrollo (`ENABLE_DEV_SEED=true` en `.env` local;
   documenta que jamás va en producción).
3. Arranca el dev server, verifica que el seed crea organización, proyecto,
   presupuesto y cronograma de ejemplo, y vuelve a dejar el server detenido.
4. Si el seed no existe, créalo en `scripts/seed.ts` con datos realistas de
   minería chilena (faena, partidas en CLP, APU con HH e insumos), usando los
   routers/servicios existentes — nunca inserts que salten las validaciones.

**✅ Criterio de aceptación:**
- Tras seed + login, `GET /api/trpc` de proyectos/presupuesto devuelve datos
- El frontend muestra el dashboard con el proyecto de ejemplo

---

## FASE 4 — Proveedores de IA

**Pendiente:** `ZAI_API_KEY`, `KIMI_API_KEY`, `OPENAI_API_KEY` vacías.

1. Esta fase requiere claves del usuario. Si están disponibles, configura
   `ZAI_API_KEY` (proveedor principal) y `KIMI_API_KEY` (fallback).
2. Prueba el endpoint de IA real (análisis de pliego o sugerencia APU) con
   una petición autenticada y confirma respuesta estructurada válida.
3. Si NO hay claves: deja la fase en ⚠️ BLOQUEADA, documenta exactamente
   qué variables faltan y verifica que el fallo es explícito y elegante
   (mensaje claro, nunca datos ficticios ni 500 opaco).

**✅ Criterio de aceptación:**
- Con claves: una llamada IA real completa con respuesta validada
- Sin claves: error explícito y controlado (diseño actual) — no rompe el
  resto de la app

---

## FASE 5 — OAuth Kimi (opcional para desarrollo)

**Pendiente:** `APP_ID`, `KIMI_CLIENT_SECRET`, `KIMI_AUTH_URL`,
`KIMI_OPEN_URL`, `VITE_KIMI_AUTH_URL`, `VITE_APP_ID`, `OWNER_UNION_ID`.

1. Requiere credenciales de la plataforma Kimi del usuario. Si existen,
   configúralas y verifica: `GET /api/oauth/start` → 302/200 con URL de
   autorización válida (antes respondía 503 — correcto sin credenciales).
2. Si no existen: ⚠️ BLOQUEADA. El login local de la Fase 2 es suficiente
   para desarrollo. Documenta qué valores se necesitan y dónde se obtienen.

**✅ Criterio de aceptación:**
- Con credenciales: flujo OAuth inicia correctamente
- Sin credenciales: 503 con mensaje claro (comportamiento ya implementado)

---

## FASE 6 — Calidad y build completo

1. `npm run check` → 0 errores
2. `npm run lint` → 0 errores
3. `npm run test` → todos los tests pasan
4. `npm run build` → build de producción exitoso (frontend + `api/boot.ts`)
5. `docker compose config` válido (no hace falta levantar contenedores)

**✅ Criterio de aceptación:** los 5 comandos terminan con exit code 0.

---

## FASE 7 — Verificación end-to-end y respaldo

1. Levanta `npm run dev` y ejecuta el recorrido completo con curl:
   - `GET /` → 200
   - `GET /api/health` → 200 · `GET /api/ready` → 200
   - Login local → cookie → `GET /api/trpc/auth.me` → 200
   - Listar proyectos (con seed) → 200 con datos
2. Detén el servidor y verifica `pgrep -fl vite` → vacío.
3. Actualiza `README.md` si algún paso de configuración cambió.
4. Commit + push a `origin/main` (mensaje en español, convención del repo).

**✅ Criterio de aceptación:** recorrido completo verde, repo respaldado en
GitHub, cero procesos huérfanos.

---

## Entregable final esperado

Reporte con tabla de fases:

| Fase | Estado | Evidencia |
|---|---|---|
| 1. Base de datos | ✅/⚠️/❌ | código HTTP / salida |
| 2. Admin local | ✅/⚠️/❌ | ... |
| 3. Seed | ✅/⚠️/❌ | ... |
| 4. IA | ✅/⚠️/❌ | ... |
| 5. OAuth | ✅/⚠️/❌ | ... |
| 6. Calidad/build | ✅/⚠️/❌ | ... |
| 7. E2E + push | ✅/⚠️/❌ | ... |

Más: variables agregadas a `.env` (enmascaradas), credenciales temporales
entregadas una sola vez, lista de bloqueos que requieren acción del usuario
con instrucciones exactas, y confirmación de commit/push (hash del commit).
