# Prompt reutilizable — Resiliencia de variables de entorno en el arranque del backend

> Documento generado tras corregir los errores de arranque de **Mintral** (React 19 + Vite 7 + Hono + tRPC + Drizzle + PostgreSQL/Neon).
> Úsalo como prompt para instruir a otro agente de IA a aplicar el mismo patrón en proyectos similares.

---

## 1. Síntoma

- El frontend (`GET /`) responde **HTTP 200**, pero **todo** endpoint `/api/*` responde **HTTP 500** con el mensaje `Internal server error: Invalid URL`.
- `tsc` y `eslint` pasan limpios: el error es **100% de runtime**, al evaluar módulos del backend.
- El stack trace apunta a un `new URL()` ejecutado **a nivel de módulo** (top-level), alimentado por una variable de entorno vacía.

## 2. Causa raíz

Una variable de entorno vacía (`KIMI_AUTH_URL`, `DATABASE_URL`, `OPENAI_API_KEY`, etc.) es consumida en **código a nivel de módulo** durante la cadena de importación del servidor:

```
api/boot.ts → api/context.ts → api/kimi/auth.ts
```

Al importarse el módulo, `new URL("")` (o `new OpenAI({ apiKey: "" })`, o un cliente de DB) **lanza una excepción durante la evaluación del módulo**, lo que tumba *todo* el backend aunque el endpoint solicitado no use esa funcionalidad.

**Regla general:** en JavaScript/TypeScript, cualquier `throw` en top-level de un módulo importado por el servidor es un fallo de arranque global.

## 3. Patrón de solución

### 3.1 Inicialización perezosa (lazy init) de clientes y URLs

**ANTES** (crashea al importar si `KIMI_AUTH_URL` está vacía):

```ts
const jwks = jose.createRemoteJWKSet(
  new URL(`${env.kimiAuthUrl}/api/.well-known/jwks.json`),
);

async function verifyAccessToken(token: string) {
  const { payload } = await jose.jwtVerify(token, jwks);
  // ...
}
```

**DESPUÉS** (solo se construye cuando realmente se usa):

```ts
let jwks: ReturnType<typeof jose.createRemoteJWKSet> | null = null;

function getJwks() {
  if (!jwks) {
    jwks = jose.createRemoteJWKSet(
      new URL(`${env.kimiAuthUrl}/api/.well-known/jwks.json`),
    );
  }
  return jwks;
}

async function verifyAccessToken(token: string) {
  const { payload } = await jose.jwtVerify(token, getJwks());
  // ...
}
```

El mismo patrón aplica a clientes SDK cuyo constructor valida credenciales (p. ej. `new OpenAI(...)` lanza si la API key está vacía): envolver en un `getClient()` perezoso.

### 3.2 Degradación elegante en handlers

Un endpoint cuya integración no está configurada debe responder **503 con JSON claro**, nunca 500 por `Invalid URL`:

```ts
export function createOAuthStartHandler() {
  return (c: Context) => {
    if (!oauthConfigured()) {
      return c.json({ error: "OAuth no configurado: defina KIMI_AUTH_URL y APP_ID" }, 503);
    }
    // ... flujo normal
  };
}
```

### 3.3 Salud y readiness con tolerancia a DB ausente

- **Liveness** (`/health`): no toca la DB; siempre 200 si el proceso vive.
- **Readiness** (`/ready`): envuelve la consulta a DB en `try/catch` y responde **503** con `{ checks: { database: { status: "down" } } }` en vez de crashear.

### 3.4 Validación estricta SOLO en producción

Centraliza el acceso a `process.env` en un módulo `env.ts` que:

- En **desarrollo**: devuelve `""` o defaults seguros para variables ausentes.
- En **producción** (`NODE_ENV=production`): lanza `throw` al importar si falta un secret requerido, exige HTTPS en URLs externas y rechaza CORS `*`.

```ts
function required(name: string): string {
  const value = process.env[name];
  if (!value && process.env.NODE_ENV === "production") {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value ?? "";
}
```

**No elimines** las validaciones de producción: el hardening de autenticación es intencional.

### 3.5 Tests herméticos frente al `.env` real

Si el módulo de entorno hace `import "dotenv/config"`, los tests que simulan "variable ausente" deben **mockear dotenv**, porque cada re-import recargaría el `.env` del desarrollador:

```ts
vi.mock("dotenv/config", () => ({}));
```

## 4. Checklist de auditoría y validación

1. Buscar puntos de fallo a nivel de módulo en todo el backend:
   - `new URL(...)` fuera de funciones/handlers.
   - Constructores de SDK (`new OpenAI`, clientes de DB, `createRemoteJWKSet`, etc.) en top-level.
   - `process.env.X` en top-level sin valor por defecto (grep: `^\S.*process\.env`).
2. Verificar con el servidor de desarrollo corriendo (y **detenerlo al terminar**, sin dejar procesos en background):
   - `GET /` → 200
   - `GET /api/health` → 200 (o el endpoint de salud que exista)
   - `GET /api/ready` → 200, o **503 con JSON claro** si falta la DB (nunca 500 `Invalid URL`)
   - Endpoints de integración no configurada → 503/401 con mensaje claro
   - `GET /api/trpc/<procedimiento público>` → 200; procedimientos protegidos → 401, nunca 500 de arranque
3. `tsc` y `eslint` limpios.
4. Suite de tests verde; si un test fallaba ya antes (p. ej. por contaminación del `.env` real), aislarlo con mocks y documentarlo.
5. En producción, confirmar que las variables requeridas siguen siendo obligatorias (los tests de `env.test.ts` cubren estos escenarios).

## 5. Cambios aplicados en Mintral (referencia)

| Archivo | Cambio |
| --- | --- |
| `api/kimi/auth.ts` | JWKS perezoso (`getJwks()`); `oauthConfigured()`; handlers OAuth responden 503 si falta configuración |
| `api/lib/openai.ts` | Cliente OpenAI perezoso (`getOpenAI()`); el constructor ya no se ejecuta al importar |
| `api/boot.ts` | Health probes también montados bajo `/api` (accesibles en dev, donde el dev-server de Vite solo reenvía `/api/*`) |
| `api/__tests__/env.test.ts` | `vi.mock("dotenv/config")` para aislar los tests del `.env` real |
