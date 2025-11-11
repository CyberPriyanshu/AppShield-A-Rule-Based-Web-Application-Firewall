# AppShield WAF - Build Automation Makefile

.PHONY: help install build dev test lint clean setup start stop logs docker health

# Default target
help:
	@echo "AppShield WAF - Available Commands:"
	@echo ""
	@echo "Setup & Installation:"
	@echo "  make install     - Install all dependencies"
	@echo "  make setup       - Complete project setup (install + db setup)"
	@echo ""
	@echo "Development:"
	@echo "  make dev         - Start development servers"
	@echo "  make build       - Build all packages"
	@echo "  make start       - Start production servers"
	@echo "  make stop        - Stop all servers"
	@echo ""
	@echo "Quality & Testing:"
	@echo "  make test        - Run all tests"
	@echo "  make lint        - Run linting checks"
	@echo "  make format      - Format code with Prettier"
	@echo "  make type-check  - Run TypeScript type checking"
	@echo ""
	@echo "Maintenance:"
	@echo "  make clean       - Clean build artifacts"
	@echo "  make logs        - Show application logs"
	@echo "  make health      - Check application health"
	@echo ""
	@echo "Database:"
	@echo "  make db-setup    - Initialize database"
	@echo "  make db-seed     - Seed database with test data"
	@echo "  make db-reset    - Reset database"

# Installation & Setup
install:
	@echo "📦 Installing dependencies..."
	pnpm install

setup: install
	@echo "🔧 Setting up project..."
	pnpm db:generate
	pnpm db:push
	@echo "✅ Project setup complete!"

# Development
dev:
	@echo "🚀 Starting development servers..."
	pnpm dev

build:
	@echo "🏗️  Building all packages..."
	pnpm build

start:
	@echo "▶️  Starting production servers..."
	pnpm start

stop:
	@echo "⏹️  Stopping servers..."
	@pkill -f "node.*waf-proxy" || true
	@pkill -f "node.*vuln-app" || true
	@echo "✅ Servers stopped"

# Quality & Testing
test:
	@echo "🧪 Running tests..."
	pnpm test

lint:
	@echo "🔍 Running linter..."
	pnpm lint

format:
	@echo "🎨 Formatting code..."
	pnpm format

type-check:
	@echo "📝 Running type checks..."
	pnpm type-check

# Maintenance
clean:
	@echo "🧹 Cleaning build artifacts..."
	pnpm clean
	@find . -name "node_modules" -type d -prune -exec rm -rf {} +
	@find . -name "dist" -type d -prune -exec rm -rf {} +
	@find . -name ".turbo" -type d -prune -exec rm -rf {} +
	@echo "✅ Cleanup complete"

logs:
	@echo "📋 Application logs:"
	@tail -f logs/*.log 2>/dev/null || echo "No log files found"

health:
	@echo "🏥 Checking application health..."
	@curl -s http://localhost:8088/health || echo "WAF Proxy not responding"
	@curl -s http://localhost:3001/health || echo "Vuln App not responding"

# Database
db-setup:
	@echo "🗄️  Setting up database..."
	pnpm db:generate
	pnpm db:push

db-seed:
	@echo "🌱 Seeding database..."
	pnpm db:seed

db-reset: db-setup db-seed
	@echo "♻️  Database reset complete"

# Quick development workflow
quick-start: install db-setup
	@echo "⚡ Quick start complete - run 'make dev' to start development"

# Production deployment
deploy: clean install build
	@echo "🚀 Deployment build complete"