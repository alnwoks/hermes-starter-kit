# Supabase Migrations – EnerDeFi DMS Database Schema

> PostgreSQL schema + RLS policies for the EnerDeFi Document Management & Intelligence System.

---

## 📋 Overview

| Aspect | Details |
|--------|---------|
| **SQL Standard** | PostgreSQL 16 compatible |
| **Extensions** | `uuid-ossp`, `pgvector`, `pgcrypto` |
| **Versioned** | Single migration file `20261215000001_core_schema.sql` |
| **RLS Policies** | `operator_full_access`, `investor_tier_access`, `service_provider_access` |

---

## 🗂️ Migration File

```
supabase/migrations/20261215000001_core_schema.sql
```

### Tables

| Table | Key Columns | Purpose |
|-------|-------------|---------|
| `document_records` | id, project_id, source_domain, origin_type, sha256_hash, data_room_tier, category, drm_policy, verification_status, processing_status | Unified document registry |
| `ai_processing_results` | document_id, model_version, detected_doc_type, confidence_score, executive_summary, quality_feedback, extracted_metrics, risk_flags, processed_at | AI analysis output per document |
| `customer_reports` | project_id, target_persona, report_type, data_room_tier, summary_markdown, sections, source_document_ids, export_pdf_url | Persona-tailored feedback briefs |
| `document_chunks` | document_id, chunk_index, content, embedding vector(1024), metadata | RAG chunks for Q&A |

### RLS Policies

```sql
-- Enable RLS on core tables
alter table document_records enable row level security;
create policy "operator_full_access" on document_records
  for all using (exists (select 1 from projects p where p.id = document_records.project_id and p.operator_id = auth.uid()));
create policy "investor_tier_access" on document_records
  for select using (exists (select 1 from investor_data_room_access idra where idra.project_id = document_records.project_id and idra.investor_id = auth.uid() and idra.is_nda_signed = true and idra.status = 'approved' and document_records.data_room_tier <= idra.max_tier));
```

---

## 🔄 Migration Steps

```bash
# 1. Install Supabase CLI
brew install supabase/tap/supabase

# 2. Authenticate + link project
supabase login
supabase link --project-ref <project-ref>

# 3. Run migration
supabase db reset --import-collections 20261215000001_core_schema.sql

# 4. Verify
supabase status
```

---

## 🧪 Testing

```bash
# Run via psql
psql "postgres://postgres:postgres@localhost:5432/postgres" -f supabase/migrations/20261215000001_core_schema.sql
```

---

## 📚 Related Docs

- Root README: `../../README.md`
- DB Package: `../db/README.md`
