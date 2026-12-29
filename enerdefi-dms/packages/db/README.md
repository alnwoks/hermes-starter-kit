# Supabase PostgreSQL + pgvector – DMS Database

> **Database** – RLS-enforced document registry, AI processing results, customer reports, and RAG chunks.
> Built on top of Supabase (PostgreSQL 16 + pgvector extension).

---

## 📋 Overview

| Aspect | Details |
|--------|---------|
| **Provider** | Supabase (PostgreSQL 16 + pgvector) |
| **RLS** | Row-Level Security policies enforced at DB level |
| **Tables** | `document_records`, `ai_processing_results`, `customer_reports`, `document_chunks` |

---

## 🗂️ Project Structure

```
supabase/
├── migrations/                # Migration scripts (20261215000001_core_schema.sql)
└── src/                      # Supabase client helpers & DB operations
```

### Migrations (`20261215000001_core_schema.sql`)

| Table | Key Columns |
|-------|-------------|
| `document_records` | id, project_id, organization_id, uploaded_by_user_id, source_domain, origin_type, file_name, mime_type, size_bytes, sha256_hash, storage_uri, version, data_room_tier, category, drm_policy, verification_status, processing_status, expires_at, created_at |
| `ai_processing_results` | id, document_id, model_version, detected_doc_type, confidence_score, executive_summary, quality_feedback, extracted_metrics, risk_flags, processed_at |
| `customer_reports` | id, project_id, target_persona, report_type, data_room_tier, summary_markdown, sections, source_document_ids, export_pdf_url, generated_at |
| `document_chunks` | id, document_id, chunk_index, content, embedding vector(1024), metadata, created_at |

### RLS Policies (enabled via `alter table ... enable row level security`)

| Policy Name | Scope |
|-------------|-------|
| `operator_full_access` | All docs in user's project |
| `investor_tier_access` | Docs up to NDA-signed tier for the investor |
| `service_provider_access` | Docs from service projects |

---

## 🔄 Operations

1. **Migrate schema** → run `supabase shell switch to dms && psql $DATABASE_URL <<EOF ... EOF`
2. **Create document record** → insert into `document_records`
3. **Parse** → worker enqueues `parse-document` job
4. **AI process** → enqueue `ai-analyze` → Ollama inference
5. **Chunk & embed** → `chunkAndEmbed` creates `document_chunks`
6. **Report refresh** → `refresh-reports`

---

## 🧪 Testing

```bash
cd packages/db
pnpm test   # unit tests against supabase shell
```

---

## 📚 Related Docs

- Root README: `../../README.md`
- Supabase Migrations: `../../supabase/migrations/20261215000001_core_schema.sql`