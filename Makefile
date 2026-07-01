.PHONY: install dev build test test-coverage lint db-push db-migrate db-seed docker-build docker-up docker-down docker-logs clean

# ========================================
# Desarrollo
# ========================================

install:
	npm install

dev:
	npm run dev

build:
	npm run build

# ========================================
# Testing
# ========================================

test:
	npx vitest run

test-coverage:
	npx vitest run --coverage

test-watch:
	npx vitest

lint:
	npm run lint

# ========================================
# Base de Datos
# ========================================

db-push:
	npm run db:push

db-migrate:
	npm run db:migrate

db-generate:
	npm run db:generate

db-seed:
	npx tsx db/seed.ts

# ========================================
# Docker
# ========================================

docker-build:
	docker-compose build

docker-up:
	docker-compose up -d

docker-down:
	docker-compose down -v

docker-logs:
	docker-compose logs -f

# ========================================
# Utilidades
# ========================================

clean:
	rm -rf dist coverage node_modules/.cache
