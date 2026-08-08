# ========================================
# Mintral — Multi-Stage Dockerfile (Railway)
# ========================================

# Stage 1: Build
FROM node:20-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# Stage 2: Production
FROM node:20-alpine AS production
WORKDIR /app
ENV NODE_ENV=production

RUN apk add --no-cache poppler-utils tesseract-ocr tesseract-ocr-data-spa tesseract-ocr-data-eng

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/db/migrations-v2 ./db/migrations-v2
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules

# Reuse the builder's install and strip dev deps — avoids a second full npm ci.
RUN npm prune --omit=dev && npm cache clean --force

RUN chown -R node:node /app
USER node

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost:3000/health || exit 1

EXPOSE 3000

CMD ["npm", "start"]
