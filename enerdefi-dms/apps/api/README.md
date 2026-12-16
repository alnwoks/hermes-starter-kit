# EnerDeFi DMS API – Fastify Backend

> **API Service** for the EnerDeFi Document Management & Intelligence System (DMS). Provides Zod-validated REST endpoints for document ingestion, tier-gated access, secure view sessions, and real-time feedback.

---

## 📋 Overview

| Aspect | Details |
|--------|---------|
| **Framework** | Fastify + TypeScript |
| **Port** | 3000 (internal), 80 (via nginx) |
| **Validation** | Zod schemas (request/response) |
| **Auth** | Supabase JWT + custom tier/NDA middleware |
| **Queue** | BullMQ (Redis) for async document processing |
| **Database** | Supabase (PostgreSQL + pgvector + RLS) |
| **LLM** | Ollama (local, zero-retention) |

---

## 🗂️ Project Structure

```
apps/api/
├── src/
│   ├── index.ts           # Fastify app entry point
│   ├── routes/
│   │   ├── documents.ts   # Document CRUD + presigned URLs
│   │   ├── projects.ts    # Project-scoped document listing
│   │   ├── view-session.ts # Secure watermarked view sessions
│   │   └── health.ts      # Health check endpoint
│   ├── middleware/
│   │   ├── auth.ts        # Supabase JWT verification
│   │   └── tier-access.ts # Tier/NDA authorization
│   ├── services/
│   │   ├── document-service.ts
│   │   ├── storage-service.ts
│   │   └── queue-service.ts
│   └── utils/
│       └── zod-schemas.ts # Shared Zod validation schemas
├── Dockerfile
├── package.json
└── tsconfig.json
```

---

## 🔌 API Endpoints

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| `GET` | `/healthz` | Health check | Public |
| `POST` | `/documents/presigned-url` | Get signed upload URL for Supabase Storage | JWT + Tier |
| `POST` | `/documents` | Register document after client upload | JWT + Tier |
| `GET` | `/projects/:projectId/documents` | List documents (tier-filtered) | JWT |
| `POST` | `/documents/:id/view-session` | Create secure view session (signed URL + watermark) | JWT + Tier |

---

## 📦 Request/Response Examples

### Create Presigned Upload URL

```bash
POST /documents/presigned-url
Content-Type: application/json
Authorization: Bearer <supabase_jwt>

{
  "projectId": "uuid",
  "dataRoomTier": 2,
  "category": "Technical",
  "drmPolicy": { "allowDownload": false, "dynamicWatermark": true, "sessionTtlSeconds": 7200 }
}

# Response 200
{
  "success": true,
  "data": {
    "uploadUrl": "https://storage.supabase.co/...",
    "token": "upload_token",
    "expiresIn": 7200
  }
}
```

### Register Document (after client upload)

```bash
POST /documents
Content-Type: application/json
Authorization: Bearer <supabase_jwt>

{
  "projectId": "uuid",
  "organizationId": "uuid",
  "uploadedByUserId": "uuid",
  "sourceDomain": "PROJECT_LISTING",
  "originType": "USER_UPLOADED",
  "fileName": "feasibility_study.pdf",
  "displayTitle": "Feasibility Study - Project Alpha",
  "mimeType": "application/pdf",
  "sizeBytes": 2048576,
  "sha256Hash": "a1b2c3...",
  "dataRoomTier": 2,
  "category": "Technical"
}

# Response 201
{
  "success": true,
  "data": { "documentId": "uuid", "status": "Queued" }
}
```

---

## ⚙️ Configuration (Environment Variables)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `SUPABASE_URL` | ✅ | – | PostgreSQL connection string |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ | – | Service role key for admin access |
| `SUPABASE_ANON_KEY` | ✅ | – | Anon key for client auth |
| `REDIS_URL` | ✅ | `redis://redis:6379` | BullMQ connection |
| `OLLAMA_HOST` | ✅ | `http://ollama:11434` | Local LLM endpoint |
| `PORT` | ❌ | `3000` | HTTP port |
| `NODE_ENV` | ❌ | `production` | Environment mode |
| `JWT_SECRET` | ✅ | – | JWT signing secret |
| `MODEL_VERSION` | ❌ | `bge-m3` | Embedding model tag |

---

## 🏃 Local Development

```bash
# From repo root
cd /opt/data/hermes-starter-kit/enerdefi-dms/apps/api

# Install deps
pnpm install

# Run dev server (hot reload)
pnpm dev

# Run tests
pnpm test

# Type check
pnpm run tsc --noEmit
```

---

## 🐳 Docker

```bash
# Build
docker build -t enerdefi/dms-api:latest .

# Run (requires postgres, redis, ollama)
docker run -d \
  --name dms-api \
  -p 3000:3000 \
  -e SUPABASE_URL=... \
  -e REDIS_URL=redis://redis:6379 \
  -e OLLAMA_HOST=http://ollama:11434 \
  enerdefi/dms-api:latest
```

---

## 🧪 Testing

| Test Type | Command | Coverage |
|-----------|---------|----------|
| Unit | `pnpm test` | Route handlers, services, middleware |
| Integration | `pnpm run test:integration` | Full API ↔ DB ↔ Redis ↔ Ollama |
| E2E | `pnpm run test:e2e` | API + Web UI via Playwright |

---

## 🔒 Security

- **RLS-enforced** – all document queries filtered by `project_id`, `organization_id`, and verified `max_authorized_tier` at DB level
- **JWT validation** – Supabase tokens verified on every request
- **Tier/NDA middleware** – blocks unauthorized tier access before DB query
- **Signed URLs** – document views via short-lived Supabase signed URLs
- **Watermarking** – dynamic user-ID + timestamp on every view session

---

## 📚 Related Docs

| Doc | Path |
|-----|------|
| Root README | `../../README.md` |
| Deployment Runbook | `../../runbooks/docker-compose-deploy-runbook.md` |
| Helm Chart | `../../charts/enerdefi-dms/` |
| Supabase Schema | `../../supabase/migrations/20261215000001_core_schema.sql` |