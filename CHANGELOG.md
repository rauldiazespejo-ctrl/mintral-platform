# Changelog

## 1.1.0 - Cierre de brechas de licitación

- Bloqueo de reportes incompletos, monedas mixtas y valores ausentes convertidos en cero.
- Segregación efectiva entre autor y revisor para documentos, hechos, partidas, APU y precios históricos.
- Revisión granular de hechos y resolución auditable de observaciones críticas.
- Matriz de cumplimiento, RFI, GO/NO-GO y puertas obligatorias G1, G2 y G3.
- Expediente controlado generado únicamente después de aprobar G3.
- OCR local para PDF escaneado y extractor genérico para bases técnicas fuera del formato CDA.
- Cola persistente de reportes programados con trabajador de producción.
- Prueba E2E Chromium y despliegue Railway condicionado al CI del mismo commit.

## 1.0.2 - Security and quality hardening

- Separated OAuth and session secrets, validating issuer, audience and client ID.
- Added server-side, single-use OAuth state validation.
- Disabled the seed endpoint in production.
- Added project ownership checks to project and cronograma routes.
- Gated Railway deployment on TypeScript, lint, tests and build.
- Added route-level code splitting and session regression tests.

Todos los cambios notables de este proyecto seran documentados en este archivo.

El formato esta basado en [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
y este proyecto adhiere a [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.1] - 2026-07-17

### Fixed
- Corregido typo critico en openai.ts (`proces..._KEY` → `process.env.OPENAI_API_KEY`) que inhabilitaba la IA
- Eliminadas 10 dependencias fantasma no utilizadas (ag-grid, @aws-sdk/*, @dnd-kit, @hookform/resolvers, input-otp, vaul)
- Creado GitHub Actions CI/CD real (lint + typecheck + test + build)
- Sincronizada version package.json a 1.0.0 (estaba 0.0.0)
- Creado db/init.sql faltante para docker-compose
- Creados tests unitarios basicos (App, health, helpers)

### Changed
- Actualizada documentacion de tests en README (refleja estado real)

## [1.0.0] - 2026-07-01

### Added
- Modulo IA Parse — Analisis RAG de pliegos de licitacion con extraccion de requisitos, riesgos y documentacion
- Modulo IA APU — Generador de Analisis de Precios Unitarios por lenguaje natural
- Modulo IA Memory — Base historica de precios de APU en licitaciones mineras chilenas (2021-2025)
- Modulo IA Predict — Prediccion de costos con simulacion Monte Carlo (10,000 iteraciones)
- Dashboard con KPIs, graficos de tendencia, alertas de precios y tabla de proyectos
- Editor WBS de presupuestos con 3 paneles (arbol, detalle, resumen)
- Cronograma Gantt para control de documentos de calidad, HSE, ambiental y aprobacion de presupuesto
- Diseno responsive — desktop, tablet y mobile con navegacion inferior
- Autenticacion OAuth 2.0 + JWT con RBAC (roles: user, admin)
- Soft delete en todas las tablas de base de datos (campo `active`)
- Paginacion en endpoints de lista (limit/offset)
- Rate limiting — 100 req/min general, 10 req/min endpoints IA
- Logging estructurado con Pino (5 loggers especializados)
- Health checks (/health, /ready, /live, /health/detailed)
- Seguridad: headers Helmet-like, CORS, correlation IDs, validacion Content-Type
- Docker multi-stage + Docker Compose (app + PostgreSQL + Nginx)
- Pipeline CI/CD con GitHub Actions (lint, test, build, security, docker)
- Makefile con comandos de conveniencia
- Tests unitarios e integracion (126 tests, 75%+ cobertura en paginas)
- README completo con instalacion paso a paso

### Security
- Rate limiting configurable por endpoint
- Headers de seguridad HTTP (X-Content-Type-Options, X-Frame-Options, X-XSS-Protection, CSP, HSTS)
- JWT con expiracion y cookies httpOnly
- Validacion de inputs con Zod en todos los endpoints tRPC
- Redaccion de credenciales en logs (Pino redact)
- Variables de entorno para todas las credenciales (sin hardcode)
- Manejo centralizado de errores sin exponer stack traces en produccion

### Changed
- Stack frontend: React 19 + TypeScript + Vite + Tailwind CSS + shadcn/ui
- Stack backend: Hono + tRPC 11.x + Drizzle ORM + PostgreSQL 16
- Tema de diseno: oscuro minimalista inspirado en Linear.app
