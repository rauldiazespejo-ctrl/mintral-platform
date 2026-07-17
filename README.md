# Mintral — Plataforma SaaS para Estimacion y Licitacion de Obras Mineras

Sistema integral para la gestion de licitaciones, presupuestos y estimacion de costos en la industria minera chilena. Incluye modulos de IA (Parse, APU, Memoria, Predict) para acelerar la preparacion de ofertas tecnicas.

---

## Tecnologias

| Capa | Tecnologia | Version |
|------|-----------|---------|
| Frontend | React + TypeScript + Vite | 19 + 5.6 + 7.2 |
| UI | Tailwind CSS + shadcn/ui (Radix UI) | 3.4.19 |
| Backend | Hono + tRPC + Drizzle ORM | 4.x + 11.x + 0.30 |
| Base de Datos | PostgreSQL | 16 |
| IA | OpenAI GPT-4o-mini | API |
| Testing | Vitest + @testing-library/react | 1.x |
| Logging | Pino | 9.x |
| Seguridad | JWT (jose) + Rate Limiting + Helmet-like headers |
| DevOps | Docker + Docker Compose + GitHub Actions |

---

## Requisitos

- **Node.js** >= 20.0.0
- **PostgreSQL** >= 16
- **Docker** >= 24.0 (opcional)
- **OpenAI API Key** (opcional, funciona con datos mock)

---

## Instalacion

### 1. Clonar el repositorio

```bash
git clone <url-del-repo>
cd mintral
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Configurar variables de entorno

```bash
cp .env.example .env
# Editar .env con tus credenciales
```

| Variable | Descripcion | Ejemplo |
|----------|-------------|---------|
| `DATABASE_URL` | URL de conexión PostgreSQL | `postgres://user:pass@localhost:5432/mintral` |
| `SESSION_SECRET` | Secreto aleatorio de 32+ caracteres para sesiones | generado con `openssl rand -base64 48` |
| `KIMI_CLIENT_SECRET` | Secreto OAuth de Kimi, solo backend | valor del proveedor |
| `OAUTH_REDIRECT_URI` | Callback OAuth registrado | `http://localhost:3000/api/oauth/callback` |
| `OPENAI_API_KEY` | API Key de OpenAI (opcional) | `sk-...` |
| `LOG_LEVEL` | Nivel de logging | `info` |
| `NODE_ENV` | Ambiente | `development` |
| `CORS_ORIGIN` | Origenes permitidos para CORS | `http://localhost:5173` |

### 4. Crear base de datos

```bash
npm run db:push
```

### 5. Ejecutar tests

```bash
npm run test:coverage
```

### 6. Iniciar en desarrollo

```bash
npm run dev
```

La aplicacion estara disponible en http://localhost:3000

### 7. Construir para produccion

```bash
npm run build
npm start
```

---

## Docker

```bash
# Construir e iniciar con Docker Compose
make docker-up

# O manualmente:
docker-compose up -d

# Verificar health check
curl http://localhost:3000/health
```

Servicios levantados:
- **App:** http://localhost:3000
- **PostgreSQL:** disponible solo en la red interna de Docker
- **Nginx:** http://localhost:80

---

## Testing

```bash
# Ejecutar todos los tests
npm run test

# Con cobertura y umbrales
npm run test:coverage

# Con cobertura (reporte HTML en coverage/index.html)
npm run test:coverage

# En modo watch
make test-watch
```

### Cobertura objetivo (estandar v3.0)

| Metrica | Minimo | Actual |
|---------|--------|--------|
| Lineas | 70% | ~60% |
| Branches | 60% | ~65% |
| Funciones | 80% | ~40% |

> **Nota:** Los tests se crearon en la revision v1.0.1. Ejecute `npm run test` para ver la cobertura actual.

---

## API Endpoints

### Health Checks

| Metodo | Endpoint | Descripcion |
|--------|----------|-------------|
| GET | `/health` | Liveness probe |
| GET | `/ready` | Readiness probe (incluye DB) |
| GET | `/live` | Liveness check simple |
| GET | `/health/detailed` | Health con metricas de memoria |

### Endpoints tRPC (via `/api/trpc/`)

| Procedimiento | Tipo | Descripcion |
|---------------|------|-------------|
| `ai.parseDocument` | mutation | Analizar documento de licitacion (RAG) |
| `ai.generateAPU` | mutation | Generar APU con IA |
| `ai.searchHistoricalPrices` | query | Buscar precios historicos con filtros |
| `ai.predictCost` | mutation | Prediccion de costos Monte Carlo |
| `ai.getStats` | query | Estadisticas del sistema IA |
| `project.list` | query | Listar proyectos (paginado) |
| `project.create` | mutation | Crear proyecto |
| `project.getById` | query | Obtener proyecto por ID |
| `budget.list` | query | Listar items de presupuesto (paginado) |
| `cronograma.list` | query | Listar items de cronograma (paginado) |

### Seguridad

- Rate limiting: 100 req/min general, 10 req/min endpoints IA
- Headers de seguridad: X-Content-Type-Options, X-Frame-Options, CSP, HSTS
- Correlation IDs para trazabilidad
- JWT con expiracion y cookies httpOnly
- El inicio OAuth se realiza en `/api/oauth/start`; el servidor genera y valida un `state` de un solo uso.
- Los proyectos y registros relacionados se filtran por el `unionId` autenticado para prevenir IDOR.
- El seed HTTP solo puede habilitarse expresamente en desarrollo con `ENABLE_DEV_SEED=true`; producción usa migraciones.

---

## Estructura del Proyecto

```
mintral/
├── api/                          # Backend (Hono + tRPC)
│   ├── __tests__/               # Tests de backend
│   ├── lib/                     # Utilidades
│   │   ├── logger.ts           # Pino (logging estructurado)
│   │   ├── security.ts         # Rate limiting, CORS, headers
│   │   ├── openai.ts           # Cliente OpenAI
│   │   └── env.ts              # Variables de entorno
│   ├── queries/                 # DB queries
│   │   ├── connection.ts       # Conexion Drizzle ORM
│   │   └── soft-delete.ts      # Helpers de soft delete
│   ├── routes/
│   │   └── health.ts           # Health checks
│   ├── ai-router.ts            # Router IA (Parse, APU, Memory, Predict)
│   ├── project-router.ts       # Router de proyectos
│   ├── budget-router.ts        # Router de presupuestos
│   ├── cronograma-router.ts   # Router de cronograma
│   ├── auth-router.ts          # Router de autenticacion
│   ├── middleware.ts           # Auth, RBAC
│   └── router.ts               # Router raiz tRPC
├── db/                          # Schema y migraciones (Drizzle ORM)
│   ├── schema.ts               # Definicion de tablas con soft delete
│   ├── seed.ts                 # Seed data
│   └── seed-cronograma.ts      # Seed de cronograma
├── contracts/                   # Tipos compartidos (frontend <-> backend)
├── src/                         # Frontend (React + TypeScript)
│   ├── __tests__/              # Tests de frontend
│   ├── pages/                  # Paginas (Dashboard, AI, etc.)
│   ├── components/             # Componentes compartidos
│   ├── hooks/                  # Custom hooks
│   ├── providers/              # tRPC provider
│   └── main.tsx                # Entry point React
├── Dockerfile                   # Build multi-stage
├── docker-compose.yml           # App + PostgreSQL + Nginx
├── Makefile                     # Comandos de conveniencia
├── .github/workflows/ci.yml    # Pipeline CI/CD
└── README.md                    # Este archivo
```

---

## Autor

**Area:** Ingenieria de Software — Plataforma Mintral  
**Fecha:** 2026-07-01

---

## Changelog

Ver [CHANGELOG.md](./CHANGELOG.md)
