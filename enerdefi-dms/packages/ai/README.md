# EnerDeFi DMS AI Pipeline

> **Package** – LLM inference layer: document classification, metric extraction, risk detection, quality scoring, and report generation via Ollama.

---

## 📋 Overview

| Aspect | Details |
|--------|---------|
| **LLM Runtime** | Ollama (local, zero-retention inference) |
| **Embedding Model** | bge-m3 |
| **LLM Model** | llama3.1 (or configurable via env) |
| **Pipeline Jobs** | classifyDocument, extractMetrics, detectRisks, assessQuality, generateReport |
| **Output** | `ai_processing_results` + RAG chunks in `document_chunks` |

---

## 🗂️ Project Structure

```
packages/ai/
├── src/index.ts           # AI functions + Ollama client
├── prompts/               # Prompt templates (extraction, classification, report)
├── tests/                 # Unit tests
└── tsconfig.json
```

---

## 🔄 AI Functions

| Function | Purpose | Input | Output |
|----------|---------|-------|--------|
| `classifyDocument` | Classify doc type + tier/category | ParsedDocument + modelVersion | detectedDocType, confidenceScore, suggestedCategory, suggestedTier |
| `extractMetrics` | Extract domain metrics (IRR, CAPEX, etc.) | ParsedDocument | Array of ExtractedMetric |
| `detectRisks` | Detect red-flags (legal/financial/technical) | ParsedDocument | Array of RiskFlag |
| `assessQuality` | Score upload readiness (0-100) | ParsedDocument | readinessScore, status, issues |
| `generateReport` | Persona-tailored AI report | projectId, reportType, results, sourceDocs | CustomerReport JSON |

---

## 🔧 Configuration (Environment Variables)

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `OLLAMA_HOST` | ✅ | `http://ollama:11434` | LLM endpoint |
| `MODEL_VERSION` | ❌ | `bge-m3` | Embedding model tag |
| `NODE_ENV` | ❌ | `production` | Environment mode |

---

## 🧪 Testing

```bash
cd packages/ai
pnpm test   # unit tests
```

---

## 📚 Related Docs

- Root README: `../../README.md`
- Parsing Package: `../parsing/README.md`
- Supabase Migrations: `../../supabase/migrations/20261215000001_core_schema.sql`