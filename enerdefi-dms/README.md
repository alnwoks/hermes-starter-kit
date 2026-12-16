# EnerDeFi DMS – AI Document Management & Intelligence System

> **EnerDeFi DMS** is a unified, AI-native Document Management System that ingests, parses, classifies, and extracts intelligence from energy project documents (PDFs, Excel financial models, Word contracts, scanned images) and delivers persona-tailored feedback and reporting to Operators, Investors, Due-Diligence Officers, Service Providers, Off-takers, and Regulators.

---

## 🎯 Project Vision

- **Single source of truth** for all documents across 7 EnerDeFi portals
- **AI-first parsing & extraction** – PDF/OCR, Excel formulas, Word contracts, images
- **Tiered DataRoom (Tiers 0-5)** with real server-side access enforcement
- **Real-time operator feedback** on upload quality (missing signatures, expired certs, low OCR quality)
- **Investor-grade reporting** – IM-Lite, IRR sensitivity, risk matrix, DD pre-assessment, post-close KPI digest
- **Grounded RAG Q&A** – tier-scoped document Q&A with inline citations
- **Open-source stack** – Fastify + BullMQ + Next.js + Supabase (PostgreSQL + pgvector + RLS) + Ollama

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                         EnerDeFi DMS Stack                         │
├─────────────────────────────────────────────────────────────────────┤
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────────┐  │
│  │  API     │  │  Worker  │  │  Web     │  │  Nginx (Proxy)   │  │
│  │  Fastify │  │  BullMQ  │  │  Next.js │  │  :80             │  │
│  │  :3000   │  │  :3001   │  │  :3002   │  │                  │  │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────────┬─────────┘  │
│       │             │             │              │            │
│       ▼             ▼             ▼              ▼            │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │              Docker Compose Network (dms-network)           │ │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌────────────┐  │ │
│  │  │ Postgres │  │  Redis   │  │  Ollama  │  │  Volumes   │  │ │
│  │  │ + pgvector│  │  (BullMQ)│  │  (LLM)   │  │  (data)    │  │ │
│  │  │  :5432   │  │  :6379   │  │  :11434  │  │            │  │ │
│  │  └──────────┘  └──────────┘  └──────────┘  └────────────┘  │ │
│  └────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 📁 Repository Structure

```
enerdefi-dms/
├── apps/
│   ├── api/           # Fastify API (Zod-validated endpoints)
│   ├── web/           # Next.js + Tailwind DataRoom UI
│   └── worker/        # BullMQ workers (parse-document → ai-analyze)
├── packages/
│   ├── parsing/       # PDF/XLSX/DOCX/Image extraction (pdfjs, SheetJS, mammoth, Tesseract.js)
│   ├── ai/            # LLM pipeline (classify, extract, risk, RAG, report generation)
│   └── db/            # Supabase client helpers & migrations
├── charts/
│   └── enerdefi-dms/  # Helm charts for k3s/k8s
├── supabase/
│   └── migrations/    # PostgreSQL + pgvector + RLS schema
├── docker-compose.yml # Full local stack (postgres, redis, ollama, api, worker, web, nginx)
├── .github/workflows/ # CI (lint, test, build, scan) & CD (Helm deploy)
├── runbooks/          # Deployment & test runbooks
├── nginx/             # Reverse proxy config
└── .env.example       # Environment variable template
```

---

## 🚀 Quick Start

### Prerequisites

- Docker Engine ≥ 24.x
- Docker Compose v2 (`docker compose`)
- (Optional) `pnpm` for local development without containers

### 1️⃣ Clone & Configure

```bash
git clone https://github.com/alnwoks/hermes-starter-kit.git
cd hermes-starter-kit/enerdefi-dms

# Copy environment template and fill in values
cp .env.example .env
# Edit .env with your secrets (Supabase keys, JWT secrets, etc.)
```

### 2️⃣ Start the Full Stack (Docker Compose)

```bash
# Build all images
docker compose build

# Start all services in background
docker compose up -d

# Verify health
curl http://localhost:80/healthz
# → {"status":"ok","timestamp":"..."}
```

### 3️⃣ Run Tests Locally

```bash
# Run the automated test suite (build → up → test → teardown)
./runtests.sh
```

### 4️⃣ Access the UI

- **DataRoom Web App**: `http://localhost:80/`
- **API Health**: `http://localhost:80/healthz`
- **API Docs (if enabled)**: `http://localhost:80/docs`

---

## 🔧 Development Workflow

### Local Development (without Docker)

```bash
# Install dependencies (pnpm workspaces)
cd /opt/data/hermes-starter-kit/enerdefi-dms
pnpm install

# Start dev servers
pnpm --filter @enerdefi/api dev     # API on :3000
pnpm --filter @enerdefi/web dev     # Web on :3002
pnpm --filter @enerdefi/worker dev  # Worker on :3001

# Run tests
pnpm test                           # All packages
pnpm --filter @enerdefi/api test    # Single package
```

### Adding New Document Parsers

1. Add parser function in `packages/parsing/src/index.ts`
2. Export from `parseDocument()` switch statement
3. Add unit tests in `packages/parsing/tests/`
4. Update `apps/worker/src/index.ts` to handle new MIME types

### Adding New AI Extraction Tasks

1. Add function in `packages/ai/src/index.ts`
2. Define prompt template and output schema (Zod)
3. Wire into `ai-analyze` worker job
4. Add integration test with sample documents

---

## 📦 Deployment Options

| Environment | Command / Runbook |
|-------------|-------------------|
| **Local (Docker Compose)** | `docker compose up -d` · [runbooks/docker-compose-deploy-runbook.md](runbooks/docker-compose-deploy-runbook.md) |
| **Kubernetes / k3s (Helm)** | `helm upgrade --install enerdefi-dms charts/enerdefi-dms --namespace enerdefi-dms --create-namespace --wait` · [runbooks/k8s-deploy-runbook.md](runbooks/k8s-deploy-runbook.md) |
| **Helm Chart Only** | `helm lint charts/enerdefi-dms` · [runbooks/helm-deploy-runbook.md](runbooks/helm-deploy-runbook.md) |

---

## 🧪 CI/CD Pipeline

| Workflow | Trigger | Key Steps |
|----------|---------|-----------|
| **CI** (`.github/workflows/ci.yml`) | Push to `main`, `develop`, PRs | `pnpm install` → `tsc --noEmit` → `biome check` → `vitest run` → `docker compose build` → Trivy scan |
| **CD** (`.github/workflows/cd.yml`) | Push to `main` | Build & push images to GHCR → Trivy scan → Helm deploy to k3s → Rollback on failure |

---

## 📚 Documentation Index

| Directory | README |
|-----------|--------|
| **Root** | This file |
| **API** | `apps/api/README.md` |
| **Web (DataRoom)** | `apps/web/README.md` |
| **Worker** | `apps/worker/README.md` |
| **Parsing** | `packages/parsing/README.md` |
| **AI Pipeline** | `packages/ai/README.md` |
| **Database** | `packages/db/README.md` |
| **Supabase Migrations** | `supabase/migrations/README.md` |
| **Helm Charts** | `charts/enerdefi-dms/README.md` |
| **Runbooks** | `runbooks/README.md` |
| **CI/CD Workflows** | `.github/workflows/README.md` |

---

## 🛡️ Security & Compliance

- **RLS-enforced PostgreSQL** – tier/NDA access at database level
- **Zero-retention LLM** – Ollama runs locally; no data leaves your infrastructure
- **Secrets via env vars** – `.env` never committed; use GHCR secrets in CI/CD
- **SHA-256 deduplication** – immutable document registry
- **Audit trail** – every upload, view, download logged with user/IP/timestamp

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feat/your-feature`)
3. Make changes with **TDD** (test first, then implementation)
4. Run `pnpm test` and `pnpm lint` locally
5. Submit PR with clear description and test evidence

> **Quality Gates:** All PRs must pass `tsc --noEmit`, `biome check`, `vitest run`, and Docker build.

---

## 📄 License

Proprietary – EnerDeFi Internal Use Only.

---

## 📞 Support

- **Internal Issues**: GitHub Issues in `alnwoks/hermes-starter-kit`
- **Architecture Questions**: See [Product Brief](/opt/data/attachments/web-ef660850140000ab-pasted.txt)
- **Runbooks**: See `runbooks/` directory