-- EnerDeFi DMS Core Schema
-- Unified Document Registry, AI Processing Results, Customer Reports, RAG chunks
-- Matches the JSON schemas from the Product Brief (DocumentRecord, AIProcessingResult, CustomerReport)

create extension if not exists "uuid-ossp";
create extension if not exists "pgvector";
create extension if not exists "pgcrypto";

-- =========================================================================
-- 1. Unified Document Record
-- =========================================================================
create table document_records (
  id uuid primary key default uuid_generate_v4(),
  project_id uuid not null,
  organization_id uuid not null,
  uploaded_by_user_id uuid not null,
  source_domain text not null check (source_domain in (
    'PROJECT_LISTING','DUE_DILIGENCE','KYC_COMPLIANCE','TERM_SHEET',
    'MILESTONE_EVIDENCE','SERVICE_PROVIDER','INVESTOR_NDA','SYSTEM_GENERATED'
  )),
  origin_type text not null check (origin_type in ('USER_UPLOADED','SYSTEM_GENERATED')),
  file_name text not null,
  display_title text,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes >= 1),
  sha256_hash char(64) not null unique,
  storage_uri text not null,
  version int not null default 1,
  parent_document_id uuid references document_records(id),
  data_room_tier int not null check (data_room_tier between 0 and 5),
  category text not null check (category in (
    'Technical','Legal','Commercial','Regulatory','ESG','Compliance','Other'
  )),
  drm_policy jsonb not null default '{"allowDownload": false, "dynamicWatermark": true, "sessionTtlSeconds": 7200}',
  verification_status text not null default 'Pending' check (verification_status in (
    'Pending','AI_PreApproved','NeedsRevision','HumanApproved','Rejected'
  )),
  processing_status text not null default 'Queued' check (processing_status in (
    'Queued','Parsing','Analyzing','Completed','Failed'
  )),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes for fast tier-scoped access
create index idx_document_records_project on document_records(project_id);
create index idx_document_records_org on document_records(organization_id);
create index idx_document_records_tier on document_records(data_room_tier);
create index idx_document_records_sha256 on document_records(sha256_hash);

-- =========================================================================
-- 2. AI Processing & Feedback Result
-- =========================================================================
create table ai_processing_results (
  id uuid primary key default uuid_generate_v4(),
  document_id uuid not null references document_records(id) on delete cascade,
  model_version text not null,
  detected_doc_type text not null,
  confidence_score numeric(3,2) not null check (confidence_score between 0 and 1),
  executive_summary text,
  quality_feedback jsonb not null,
  extracted_metrics jsonb not null default '[]',
  risk_flags jsonb not null default '[]',
  processed_at timestamptz not null default now()
);

create index idx_ai_results_document on ai_processing_results(document_id);

-- =========================================================================
-- 3. Customer Report
-- =========================================================================
create table customer_reports (
  id uuid primary key default uuid_generate_v4(),
  project_id uuid not null,
  target_persona text not null check (target_persona in (
    'Operator','Investor','DueDiligenceOfficer','ServiceProvider','Offtaker','Regulator'
  )),
  report_type text not null check (report_type in (
    'UPLOAD_READINESS_FEEDBACK',
    'EXECUTIVE_IM_LITE',
    'COMMERCIAL_SENSITIVITY_AND_RISK',
    'DD_PRE_ASSESSMENT',
    'POST_CLOSE_LP_DIGEST',
    'REGULATORY_COMPLIANCE_PACK'
  )),
  data_room_tier int not null check (data_room_tier between 0 and 5),
  summary_markdown text not null,
  sections jsonb not null default '[]',
  source_document_ids uuid[] not null default '{}',
  export_pdf_url text,
  generated_at timestamptz not null default now()
);

-- =========================================================================
-- 4. RAG Chunks (with pgvector embeddings)
-- =========================================================================
create table document_chunks (
  id uuid primary key default uuid_generate_v4(),
  document_id uuid not null references document_records(id) on delete cascade,
  chunk_index int not null,
  content text not null,
  embedding vector(1024),
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create index idx_doc_chunks_document on document_chunks(document_id);
create index idx_doc_chunks_embedding on document_chunks USING hnsw (embedding vector_cosine_ops);

-- =========================================================================
-- 5. RLS Policies (enforced at DB level)
-- =========================================================================
alter table document_records enable row level security;

-- Operator sees all docs in their project
create policy "operator_full_access" on document_records
  for all using (
    exists (
      select 1 from projects p
      where p.id = document_records.project_id
        and p.operator_id = auth.uid()
    )
  );

-- Investor sees only docs up to their max authorized tier (NDA signed + approved)
create policy "investor_tier_access" on document_records
  for select using (
    exists (
      select 1 from investor_data_room_access idra
      where idra.project_id = document_records.project_id
        and idra.investor_id = auth.uid()
        and idra.is_nda_signed = true
        and idra.status = 'approved'
        and document_records.data_room_tier <= idra.max_tier
    )
  );

-- service provider sees docs from their service projects
create policy "service_provider_access" on document_records
  for all using (
    exists (
      select 1 from service_projects sp
      where sp.id = document_records.project_id
        and sp.service_provider_id = auth.uid()
    )
  );

-- Enable RLS on ai_processing_results and customer_reports too
alter table ai_processing_results enable row level security;
alter table customer_reports enable row level security;
alter table document_chunks enable row level security;
