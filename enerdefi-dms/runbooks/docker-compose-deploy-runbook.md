# Docker Compose Deployment Runbook

## Overview

Deploy the EnerDeFi DMS full stack via `docker compose up --build` on a single host.

## Prerequisites

- Docker Engine 24+
- Docker Compose v2.0+
- pnpm (for dev)
- PostgreSQL + pgvector installed locally OR use Docker-compatible PG
- Redis server running
- Ollama CLI or container available at `http://localhost:11434`

## Stack Services

| Service | Container Image | Port | Purpose |
|---------|----------------|------|---------|
| postgres | pgvector/pgvector:pg16 | 5432 | Database with pgvector embeddings |
| redis | redis:7-alpine | 6379 | BullMQ queue & cache |
| ollama | ollama/ollama:latest | 11434 | Local LLM inference (zero-retention) |
| api | enerdefi/dms-api:0.1.0 | 3000 | Fastify API (Zod endpoints) |
| worker | enerdefi/dms-worker:0.1.0 | 3001 | BullMQ parse → AI pipeline workers |
| web | enerdefi/dms-web:0.1.0 | 3002 | Next.js DataRoom frontend |

## Steps

### 1. Start Services

```bash
cd /opt/data/hermes-starter-kit/enerdefi-dms
docker compose up --build -d
```

### 2. Wait for Health

```bash
# Check all services are ready
curl http://localhost:80/api/healthz   # should return { status: "ok" }
curl http://localhost:80/healthz      # same
```

### 3. Verify Database Migrations

```bash
# Apply migrations manually (or use supabase CLI)
supabase shell switch to dms
run: psql $DATABASE_URL <<EOF
CREATE TABLE document_records (...) ;  # paste from migration file
INSERT INTO ai_processing_results ... ;
EOF
```

### 4. Test End-to-End

```bash
# Upload a test document
curl -X POST http://localhost:80/documents/presigned-url \
  -H "Content-Type: multipart/form-data" \
  -F projectId=test-project \
  -F dataRoomTier=2 \
  -F category=Commercial \
  -F mimeType=application/pdf \
  -F fileName="test.pdf"

# Check status
curl http://localhost:80/documents/test-project/documents?projectId=test-project
```

### 5. Access Web UI

Open browser to `http://localhost:80/` — it will proxy to `/api/...`.

### 6. Monitor Logs

```bash
# Tail logs
journalctl -u dms-api -f
journalctl -u dms-worker -f
journalctl -u dms-web -f
```

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| `postgres: connection refused` | Ensure Postgres is running and DB name matches env var |
| `redis: connection refused` | Start redis service, check port 6379 |
| `ollama: connection refused` | Ollama container not started; restart or check port 11434 |
| Worker stuck on PDF/OCR | Check Tesseract.js canvas polyfill; add `pip install pdf2image` if needed |
| API returns 403 | Check tier authorization; NDA must be signed in InvestorDataRoomAccess |
| Web UI shows empty Tier 3/4 | Parser needs to classify documents into tiers; ensure Excel formulas extract correctly |

## Rollback

```bash
docker compose down -v
git push origin enerdefi_dms:rerun:latest   # or git revert
```
