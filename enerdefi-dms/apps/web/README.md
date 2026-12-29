# EnerDeFi DMS Web – DataRoom UI

> **Web Frontend** for the EnerDeFi Document Management & Intelligence System (DMS). React/Next.js + Tailwind CSS 6-tier Data Room with AI-powered feedback and tiered views.

---

## 📋 Overview

| Aspect | Details |
|--------|---------|
| **Framework** | Next.js 14 + App Router + Tailwind CSS |
| **Port** | 3002 (via nginx proxy) |
| **Features** | Tiered DataRoom (Tiers 0-5), real-time upload quality drawer, secure DRM viewer, RAG Q&A, WCAG 2.1 AA |

---

## 🗂️ Project Structure

```
apps/web/
├── src/
│   ├── components/
│   │   ├── document-card/        # View/Download buttons with real onClick handlers
│   │   ├── upload-feedback-drawer/  # Real-time instant feedback drawer
│   │   └── ...
│   ├── routes/                   # API route mounts
│   └── lib/                      # Shared utilities
├── Dockerfile                    # Next.js build image
└── tsconfig.json
```

---

## 🔌 API Endpoints (proxied via Nginx)

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/healthz` | Health check |
| `POST` | `/documents/presigned-url` | Get signed upload URL |
| `POST` | `/documents` | Register document after client upload |
| `GET` | `/projects/:projectId/documents` | List documents (tier-filtered) |
| `POST` | `/documents/:id/view-session` | Secure watermarked view session |

---

## 🚀 Local Development

```bash
cd /opt/data/hermes-starter-kit/enerdefi-dms/apps/web
pnpm install
pnpm dev          # Start dev server on :3002
pnpm test         # Run tests
```

---

## 🧪 Testing

| Test Type | Command |
|-----------|---------|
| Unit | `pnpm run tsc --noEmit` |
| Integration | `pnpm run test:integration` |
| E2E | Playwright against `http://localhost:80/` |

---

## 🔒 Security

- **WCAG 2.1 AA** compliance scaffolding
- **Signed/watermarked PDF viewers**
- **No hardcoded secrets** — env vars only
- **Accessible fallback** for embedded iframes

---

## 📚 Related Docs

| Doc | Path |
|-----|------|
| Root README | `../../README.md` |
| Deployment Runbook | `../../runbooks/k8s-deploy-runbook.md` |
| Supabase Migrations | `../../supabase/migrations/20261215000001_core_schema.sql` |
