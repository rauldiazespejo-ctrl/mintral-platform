# Despliegue gratuito en Render.com

Render.com ofrece un plan gratuito real (sin tarjeta de crédito):
- Web service gratis (se duerme tras 15 min de inactividad, se activa al recibir tráfico)
- PostgreSQL gratis por 90 días

## Opción A: Deploy automático vía Blueprint (recomendada)

1. Ve a **https://dashboard.render.com/blueprint**
2. Haz click en **"New Blueprint Instance"**
3. Conecta tu repo `rauldiazespejo-ctrl/mintral-platform`
4. Selecciona la rama `main`
5. Render leerá automáticamente el archivo `render.yaml`
6. Configura las variables marcadas como `sync: false`:
   - `APP_ID`
   - `KIMI_CLIENT_SECRET`
   - `KIMI_AUTH_URL`
   - `KIMI_OPEN_URL`
   - `ADMIN_EMAIL`
   - `ADMIN_PASSWORD_HASH`
   - (Opcional) `ADMIN_NAME`
7. Haz click en **"Apply"**
8. Espera a que el deploy termine (~5-10 min)

## Opción B: Manual

1. Ve a **https://dashboard.render.com/**
2. Crea un **New PostgreSQL** → free plan → nombre `mintral-db`
3. Crea un **New Web Service**
4. Conecta tu repo
5. Configura:
   - Runtime: **Docker**
   - Dockerfile Path: `./Dockerfile`
   - Plan: **Free**
6. Agrega las variables de entorno (incluyendo `DATABASE_URL` de la DB creada)
7. Deploy

## Variables de entorno necesarias

Obtén los valores actuales desde Railway:
- Ve a https://railway.com/project/1711f03e-d50d-4304-b316-f1c7af25a3ac
- Servicio `mintral-app` → pestaña `Variables`

Variables:
```
APP_ID=
KIMI_CLIENT_SECRET=
SESSION_SECRET=           # mínimo 32 caracteres; Render genera uno si usas Blueprint
KIMI_AUTH_URL=https://kimi.com
KIMI_OPEN_URL=https://kimi.com
ADMIN_EMAIL=
ADMIN_PASSWORD_HASH=
ADMIN_NAME=Administrador Mintral
DATABASE_URL=             # Render lo genera automáticamente desde mintral-db
OAUTH_REDIRECT_URI=https://mintral-platform.onrender.com/api/oauth/callback
```

## Verificación post-deploy

```bash
curl https://mintral-platform.onrender.com/health
curl -o /dev/null -w "%{http_code}\n" https://mintral-platform.onrender.com/api/trpc/tender.analyze
# Debe devolver 401 (no 404)
```

## Consideraciones del plan gratuito

- El servicio web se suspende tras 15 min sin tráfico. El primer request puede tardar ~30s.
- La base de datos gratis expira a los 90 días. Antes de eso, migra a plan paid o exporta los datos.
- No apto para producción crítica, pero perfecto para validar el pipeline sin pagar.
