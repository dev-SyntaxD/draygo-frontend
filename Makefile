.PHONY: help install dev build start lint type-check clean docker-dev docker-prod docker-build docker-stop docker-logs test

help:
	@echo "Draygo Frontend - Available Commands"
	@echo "===================================="
	@echo ""
	@echo "Setup:"
	@echo "  make install          Install dependencies"
	@echo ""
	@echo "Development:"
	@echo "  make dev              Start development server (http://localhost:3021, or PORT from .env)"
	@echo "  make lint             Run ESLint"
	@echo "  make type-check       Run TypeScript type checking"
	@echo ""
	@echo "Production:"
	@echo "  make build            Build for production"
	@echo "  make start            Start production server"
	@echo ""
	@echo "Docker:"
	@echo "  make docker-dev       Run development in Docker"
	@echo "  make docker-prod      Run production in Docker"
	@echo "  make docker-build     Build Docker image"
	@echo "  make docker-stop      Stop all Docker containers"
	@echo "  make docker-logs      View Docker container logs"
	@echo ""
	@echo "Cleanup:"
	@echo "  make clean            Remove build artifacts and caches"
	@echo "  make clean-install    Clean install (remove node_modules and reinstall)"
	@echo ""

install:
	npm ci

dev:
	npm run dev

build:
	npm run build

start:
	npm start

lint:
	npm run lint

type-check:
	npx tsc --noEmit

clean:
	rm -rf .next out dist build coverage .turbo node_modules/.cache

clean-install: clean
	rm -rf node_modules package-lock.json
	npm install

docker-dev:
	docker-compose up dev

docker-prod:
	docker-compose up app

docker-build:
	docker build -t draygo-frontend:latest .

docker-build-dev:
	docker build -f Dockerfile.dev -t draygo-frontend:dev .

docker-stop:
	docker-compose down

docker-logs:
	docker-compose logs -f

docker-clean:
	docker-compose down -v
	docker rmi draygo-frontend:latest draygo-frontend:dev

all-checks: lint type-check build
	@echo "✓ All checks passed"

.DEFAULT_GOAL := help
