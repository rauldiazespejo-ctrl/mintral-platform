# Mintral Platform

Plataforma multiempresa para gestionar proyectos y licitaciones mineras, presupuestos, APU, cronogramas documentales, parámetros, documentos de contexto y operaciones asistidas por IA.

## Estado funcional

| Módulo | Capacidades actuales |
|---|---|
| Autenticación | OAuth Kimi, sesión JWT en cookie `httpOnly`, estado OAuth de un solo uso |
| Organizaciones | Aislamiento, selector de organización y gestión protegida de miembros/roles |
| Proyectos | Crear, editar, archivar, restaurar, eliminar, importar CSV y controlar estimado versus costo real |
| Presupuesto | Crear, editar y eliminar partidas; totales calculados y persistidos |
| APU | Crear, editar y eliminar recursos por partida; sugerencias IA sujetas a revisión humana |
| Cronograma | Crear, editar, eliminar, filtrar y consultar historial; Gantt basado en fechas persistidas |
| Documentos | Texto, extracción validada de PDF/DOCX y búsqueda de contenido por organización/proyecto |
| IA | Análisis de pliegos, sugerencia APU y predicción con respuesta estructurada validada |
| Reportes | Exportación CSV y PDF paginado desde datos persistidos |
| Precios históricos | Catálogo por organización con fuente obligatoria, búsqueda e importación CSV |
| Operación | Migraciones PostgreSQL al arrancar, health checks, logs estructurados y cierre controlado |

Las funciones IA no usan respuestas ficticias: si `OPENAI_API_KEY` no está configurada o el proveedor devuelve una estructura inválida, la operación falla explícitamente. La búsqueda histórica consulta exclusivamente registros persistidos con fecha y fuente identificada.

## Requisitos

- Node.js 20 o superior
- PostgreSQL 16 o superior
- Credenciales OAuth Kimi
- `OPENAI_API_KEY` para las funciones IA
- Docker 24 o superior si se usa el despliegue en contenedores

## Configuración local

```bash
git clone https://github.com/rauldiazespejo-ctrl/mintral-platform.git
cd mintral-platform
npm ci
cp .env.example .env
npm run db:migrate
npm run dev
```

La aplicación de desarrollo escucha en `http://localhost:3000`.

Variables principales:

| Variable | Uso |
|---|---|
| `DATABASE_URL` | Conexión PostgreSQL |
| `APP_ID` | Identificador de la aplicación OAuth |
| `KIMI_CLIENT_SECRET` | Secreto OAuth, sólo servidor |
| `KIMI_AUTH_URL` | Endpoint de autorización Kimi |
| `KIMI_OPEN_URL` | Endpoint de plataforma Kimi |
| `OAUTH_REDIRECT_URI` | Callback registrado en el proveedor |
| `SESSION_SECRET` | Secreto independiente de al menos 32 caracteres |
| `CORS_ORIGIN` | Lista de orígenes permitidos separada por comas |
| `AI_PROVIDER` | Proveedor IA principal: `zai`, `kimi` u `openai` |
| `AI_FALLBACK_PROVIDERS` | Proveedores de respaldo separados por comas |
| `ZAI_API_KEY` | Credencial Z.AI para las funciones IA |
| `ZAI_API_BASE` | Endpoint general Z.AI; por defecto `https://api.z.ai/api/paas/v4` |
| `ZAI_MODEL` | Modelo Z.AI; por defecto `glm-5.1` |
| `KIMI_API_KEY` | Credencial Moonshot de respaldo |
| `KIMI_API_BASE` | Endpoint Moonshot independiente de `KIMI_OPEN_URL` |
| `OPENAI_API_KEY` | Credencial OpenAI opcional |
| `ADMIN_EMAIL` | Correo del propietario para el acceso local |
| `ADMIN_PASSWORD_HASH` | Contraseña scrypt del propietario; nunca se almacena texto plano |

En producción, las URLs OAuth y el callback deben usar HTTPS, `CORS_ORIGIN` no admite `*` y no existen secretos predeterminados.

## Calidad y verificación

```bash
npm run check
npm run lint -- --max-warnings=0
npm test
npm run test:integration
npm run test:coverage
npm run build
npm audit --omit=dev
```

`test:integration` crea PostgreSQL embebido desde cero, aplica todas las migraciones y comprueba el borrado en cascada de un proyecto con WBS, presupuesto, APU, cronograma, documentos, alertas y actividades.

La CI exige como mínimo 70% de statements, 50% de branches, 50% de funciones y 75% de líneas cubiertas.

## Base de datos

```bash
# Generar una migración después de modificar db/schema.ts
DATABASE_URL=postgres://... npm run db:generate

# Aplicar migraciones pendientes
npm run db:migrate
```

Producción aplica `db/migrations-v2` antes de abrir el servidor. Si una migración o la conexión falla, el proceso termina y no sirve tráfico con un esquema incompleto.

## Docker

Configure las variables requeridas y ejecute:

```bash
docker compose up --build -d
curl --fail http://localhost/health
curl --fail http://localhost/ready
```

PostgreSQL sólo se expone a la red interna de Compose. Nginx publica el puerto 80 y la aplicación mantiene su health check en el puerto 3000.

## Seguridad

- Sesiones con emisor, audiencia, identificador de cliente y expiración de ocho horas.
- CORS por lista exacta, CSP restrictiva, HSTS y protección contra framing.
- Límite general de 100 solicitudes/minuto y 10 solicitudes IA/minuto.
- Validación Zod de entradas y respuestas estructuradas del proveedor IA.
- Consultas y mutaciones filtradas por organización para prevenir acceso cruzado.
- Eliminaciones destructivas restringidas a `owner` y `admin`.
- Seed HTTP deshabilitado en producción; sólo puede activarse expresamente en desarrollo.

## Importación CSV de proyectos

La primera fila debe incluir `nombre` (también se acepta `name` o `proyecto`). Se admiten separadores coma o punto y coma, campos entre comillas y los encabezados opcionales `cliente`, `descripcion`, `tipo`, `estado`, `region`, `comuna`, `altitud`, `distanciaSantiago`, `turno`, `montoTotal`, `costoReal`, `fechaInicio` y `fechaLimite`.

La importación es atómica: si una fila no pasa la validación, no se inserta ninguna.

## Health checks

| Ruta | Propósito |
|---|---|
| `/live` | Proceso en ejecución |
| `/health` | Estado básico |
| `/ready` | Disponibilidad de PostgreSQL |
| `/health/detailed` | Memoria, proceso y base de datos |

## Limitaciones explícitas

- Los documentos almacenan el texto extraído y metadatos; el binario original no se conserva en almacenamiento de objetos.
- Reportes exporta CSV y PDF; XLSX y programación automática todavía no están implementados.

Consulta [CHANGELOG.md](./CHANGELOG.md) para el historial de versiones.
