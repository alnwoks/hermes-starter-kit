# EnerDeFi DMS Parsing Package

> **Package** – Multi-format document parser (PDF/OCR, Excel financial models, Word contracts, field images)

---

## 📋 Overview

| Aspect | Details |
|--------|---------|
| **Framework** | Node.js + TypeScript |
| **MIME Support** | `application/pdf`, `xlsx`/`.xls`, `wordprocessingml.document`, `image/*` |
| **Parsers** | pdfjs-dist (layout/tables), SheetJS (Excel formulas/named ranges), mammoth (DOCX → HTML), Tesseract.js (OCR) |
| **Output** | `ParsedDocument` with text, pages, tables, metadata; `PageContent` with bbox/table data |

---

## 🗂️ Project Structure

```
packages/parsing/
├── src/index.ts           # parseDocument() entry point
├── index.ts               # Exports
└── tests/                 # Unit tests
```

### Parser Functions

| Function | Input | Output |
|----------|-------|--------|
| `parseDocument(buffer, mimeType)` | Buffer, MIME type string | `ParsedDocument` |
| `parsePdf(buffer)` | PDF buffer | Text, pages, tables |
| `parseXlsx(buffer)` | XLSX buffer | Text, sheets, formulas, namedRanges |
| `parseDocx(buffer)` | DOCX buffer | Text, messages, tables |
| `parseImage(buffer)` | Image buffer | Text, page 1 content |

---

## 🔄 Pipeline Flow

```
client uploads file → presigned URL → POST /documents → register → enqueue "parse-document" job
worker: download → parse (pdf/xlsx/docx/image) → store parsed_text → enqueue "ai-analyze"
ai-worker: classifyDocument → extractMetrics → detectRisks → assessQuality → generateReport
worker: chunkAndEmbed → matchDocumentChunks → refresh-reports
```

---

## 🧪 Testing

```bash
cd packages/parsing
pnpm test   # unit tests
pnpm run test:integration   # integration against mocked Supabase
```

---

## 📚 Related Docs

- Root README: `../../README.md`
- Supabase Migrations: `../../supabase/migrations/20261215000001_core_schema.sql`
