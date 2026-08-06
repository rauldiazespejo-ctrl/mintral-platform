#!/usr/bin/env bash
set -euo pipefail

# Despliegue gratuito a Fly.io
# Requisitos: flyctl instalado y autenticado (fly auth login)

APP_NAME="mintral-platform"
REGION="scl"

echo "==> Verificando autenticación en Fly.io"
fly auth whoami

echo "==> Creando app si no existe"
if ! fly apps list | grep -q "^${APP_NAME}"; then
  fly apps create "${APP_NAME}"
fi

echo "==> Creando base de datos Postgres si no existe"
if ! fly apps list | grep -q "^${APP_NAME}-db"; then
  fly postgres create \
    --name "${APP_NAME}-db" \
    --region "${REGION}" \
    --initial-cluster-size 1 \
    --vm-size shared-cpu-1x \
    --volume-size 1
fi

echo "==> Vinculando base de datos a la app"
if ! fly config env -a "${APP_NAME}" 2>/dev/null | grep -q "DATABASE_URL"; then
  fly postgres attach "${APP_NAME}-db" -a "${APP_NAME}"
fi

echo "==> Configurando secretos requeridos"
echo "Por favor ingresa los valores de tus variables de entorno actuales."
echo "Puedes obtenerlos desde Railway: Settings > Variables."

read -rp "APP_ID: " APP_ID
read -rsp "KIMI_CLIENT_SECRET: " KIMI_CLIENT_SECRET; echo
read -rsp "SESSION_SECRET (mín 32 chars): " SESSION_SECRET; echo
read -rp "KIMI_AUTH_URL [https://kimi.com]: " KIMI_AUTH_URL
KIMI_AUTH_URL="${KIMI_AUTH_URL:-https://kimi.com}"
read -rp "KIMI_OPEN_URL [https://kimi.com]: " KIMI_OPEN_URL
KIMI_OPEN_URL="${KIMI_OPEN_URL:-https://kimi.com}"
read -rp "ADMIN_EMAIL: " ADMIN_EMAIL
read -rsp "ADMIN_PASSWORD_HASH: " ADMIN_PASSWORD_HASH; echo
read -rp "ADMIN_NAME [Administrador Mintral]: " ADMIN_NAME
ADMIN_NAME="${ADMIN_NAME:-Administrador Mintral}"

fly secrets set \
  -a "${APP_NAME}" \
  APP_ID="${APP_ID}" \
  KIMI_CLIENT_SECRET="${KIMI_CLIENT_SECRET}" \
  SESSION_SECRET="${SESSION_SECRET}" \
  ADMIN_EMAIL="${ADMIN_EMAIL}" \
  ADMIN_PASSWORD_HASH="${ADMIN_PASSWORD_HASH}" \
  ADMIN_NAME="${ADMIN_NAME}" \
  OAUTH_REDIRECT_URI="https://${APP_NAME}.fly.dev/api/oauth/callback" \
  KIMI_AUTH_URL="${KIMI_AUTH_URL}" \
  KIMI_OPEN_URL="${KIMI_OPEN_URL}"

echo "==> Desplegando aplicación"
fly deploy --app "${APP_NAME}" --region "${REGION}"

echo "==> Verificando salud"
sleep 10
curl -sS "https://${APP_NAME}.fly.dev/health" || true

echo ""
echo "==> Despliegue completado: https://${APP_NAME}.fly.dev"
