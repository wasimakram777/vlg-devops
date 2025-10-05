SHELL := /bin/bash

.PHONY: help
help:
	@echo "Targets:"
	@echo "  deps           Install local deps (frontend pnpm, backend composer)"
	@echo "  dev            Start both apps locally (requires PHP 8.1+, Swoole ext, Node 20+)"
	@echo "  docker-up      Build and run via docker-compose"
	@echo "  docker-down    Stop containers"
	@echo "  test           Run unit tests (frontend Vitest)"
	@echo "  lint           Run linters"

deps:
	cd packages/frontend && corepack enable && pnpm install
	cd packages/backend && composer install

dev:
	(php -v >/dev/null 2>&1 && php -m | grep -qi swoole) || (echo 'Missing PHP Swoole extension. Use docker: make docker-up' && exit 1)
	php packages/backend/bin/server.php &
	cd packages/frontend && NUXT_PUBLIC_API_ENVIRONMENT=dev pnpm dev

docker-up:
	docker compose up --build -d
	@echo 'Frontend: http://localhost:3000 \nBackend: http://localhost:8080'

docker-down:
	docker compose down -v

test:
	cd packages/frontend && pnpm test

lint:
	cd packages/frontend && pnpm lint
	cd packages/backend && composer lint || true


.PHONY: lint-fe lint-be format-fe
lint-fe:
	cd packages/frontend && pnpm run lint

format-fe:
	cd packages/frontend && pnpm run format

lint-be:
	cd packages/backend && composer run stan

