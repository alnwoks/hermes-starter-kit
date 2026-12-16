# EnerDeFi DMS Worker – Async Document Processing

> **BullMQ Worker Service** for EnerDeFi DMS. Handles the async pipeline: PDF/XLSX/DOCX/Image parsing → AI classification & extraction → result storage → report generation.

---

## 📋 Overview

| Aspect | Details |
|--------|---------|
| **Framework** | Node.js + TypeScript + BullMQ |
| **Port** | 3001 (internal) |
| **Queue Name** | `parse-document` → `ai-analyze` |
| **Dependencies** | Fastify, Supabase, Ollama, Tesseract.js, SheetJS, mammoth |
| **Docker** | Exposes port 3001, requires redis & postgres |

---

## 🗂️ Project Structure

```
apps/worker/
├── src/
│   ├── index.ts               # Worker entry point (starts BullMQ queue + worker)
│   ├── jobs/
│   │   ├── parse-document.ts   # Receive job, download from storage, parse PDF/XLSX/DOCX/Image
│   │   └── ai-analyze.ts       # Receive parsed data, call Ollama, store results, generate reports
│   ├── services/
│   │   ├── supabase-service.ts # DB + storage helpers
│   │   └── ollama-service.ts   # Chat/completion with Ollama
│   ├── parsing/                # Core parseDocument function + PDF/XLSX/DOCX/Image parsers
│   └── ai/                     # classifyDocument, extractMetrics, detectRisks, assessQuality, generateReport
├── Dockerfile
├── package.json
└── tsconfig.json
```

---

## 🔄 Worker Pipeline Flow

1. **Job arrives** on `parse-document` queue with `documentId`
2. **Worker fetches** document metadata from Supabase (`document_records` table)
3. **Downloads** file from Supabase Storage using signed URL
4. **Parses** buffer via `packages/parsing` (PDF → text/OCR, XLSX → sheet data, DOCX → HTML, Image → Tesseract OCR)
5. **Stores** parsed text + metadata back to `document_records` (`extracted_text`, `processing_status` → `Analyzing`)
6. **Enqueues** job to `ai-analyze` with `{documentId, parsed}`
7. **AI worker** processes: classification, metrics extraction, risk flags, report generation
8. **Stores** `ai_processing_results` row + chunks/embeddings in `document_chunks`
9. **Broadcasts** realtime feedback via Supabase Realtime
10. **Triggers** report refresh (if needed)

---

## ⚙️ Configuration (Environment Variables)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `SUPABASE_URL` | ✅ | – | PostgreSQL + Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ | – | Admin access for DB writes |
| `REDIS_URL` | ✅ | `redis://redis:6379` | BullMQ queue connection |
| `OLLAMA_HOST` | ✅ | `http://ollama:11434` | LLM endpoint |
| `PORT` | ❌ | `3001` | App port (listening for health) |
| `NODE_ENV` | ❌ | `production` | Environment mode |
| `MODEL_VERSION` | ❌ | `bge-m3` | Embedding model identifier |

---

## 🛠️ Development

```bash
cd /opt/data/hermes-starter-kit/enerdefi-dms/apps/worker
pnpm install
pnpm dev          # Start worker (listens on BullMQ queue)
pnpm test         # Run unit tests
pnpm run test:integration  # Integration with Supabase + Ollama mocks
```

### Starting Locally (with Docker Compose)

```bash
# Ensure stack is up
docker compose up -d

# Start worker inside the network
docker compose exec worker pnpm dev
```

### Running the Parse Worker Manually

```bash
# From repo root
cd /opt/data/hermes-starter-kit/enerdefi-dms/apps/worker

# Trigger a parse job via the queue (scripted)
pnpm exec bullmq send parse-document --job-data '{"documentId":"<uuid>"}'
```

---

## 🐳 Docker

```bash
# Build
docker build -t enerdefi/dms-worker:latest .

# Run (requires redis + postgres + ollama)
docker run -d \
  --name dms-worker \
  -p 3001:3001 \
  -e SUPABASE_URL=postgres://... \
  -e REDIS_URL=redis://redis:6379 \
  -e OLLAMA_HOST=http://ollama:11434 \
  enerdefi/dms-worker:latest
```

---

## 🧪 Testing

| Test Type | Command |
|-----------|---------|
| Unit | `pnpm test` |
| Integration | `pnpm run test:integration` |

### Sample Integration Test Flow

1. **POST** `/documents/presigned-url` → get upload URL
2. **Client uploads** file to Supabase Storage (simulate)
3. **POST** `/documents` → register document → enqueue parse job
4. **Worker processes** → stores parsed text, enqueues AI job
5. **Verify** `document_records.extracted_text`, `ai_processing_results` rows

---

## 📚 Related Docs

| Doc | Path |
|-----|------|
| Root README | `../../README.md` |
| Parsing Package | `../../packages/parsing/README.md` |
| AI Pipeline | `../../packages/ai/README.md` |
| Deployment Runbook | `../../runbooks/docker-compose-deploy-runbook.md` |