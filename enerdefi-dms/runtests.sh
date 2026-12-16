#!/usr/bin/env bash
# runtests.sh - Local test runner for EnerDeFi DMS

set -euo pipefail

echo "🔄 Starting local test environment..."

# 1. Stop any running containers and remove volumes
echo "🧹 Stopping and removing containers..."
docker compose down -v --remove-orphans || true

# ----------------------------------------------------------------------
# 1️⃣ Build images
# ----------------------------------------------------------------------
echo "🔨 Building Docker images..."
docker compose build

# ----------------------------------------------------------------------
# 1️⃣2️⃣ Start services (detached)
# ----------------------------------------------------------------------
echo "🚀 Starting services..."
docker compose up -d

# Wait for health checks (max 90s)
echo "⏳ Waiting for services to become healthy..."
for i in {1..18}; do
  if curl -s http://localhost:80/healthz > /dev/null 2>&1; then
    echo "✅ Health endpoint reachable"
    break
  fi
  sleep 5
done

# ----------------------------------------------------------------------
# 2️⃣ Run unit tests (inside containers)
# ----------------------------------------------------------------------
echo "🧪 Running unit tests..."
docker compose exec api pnpm run test
docker compose exec worker pnpm run test
docker compose exec web pnpm run test

# ----------------------------------------------------------------------
# 2️⃣4️⃣ Run integration tests (API + DB + Redis)
# ----------------------------------------------------------------------
echo "🔧 Running integration tests (API + DB + Redis)..."
docker compose exec api pnpm run test:integration

# ----------------------------------------------------------------------
# 2️⃣5️⃣ Verify API health and sample requests
# ----------------------------------------------------------------------
echo "🔎 Verifying API health..."
curl -f http://localhost:80/healthz || { echo "❌ Health check failed"; exit 1; }

echo "🧪 Verifying sample API request (create document)..."
if ! curl -s -o /dev/null -w "%{http_code}" http://localhost:80/documents/presigned-url > /dev/null; then
  echo "❌ API endpoint not reachable"
  exit 1
fi

echo "✅ All local tests passed!"