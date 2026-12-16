import { supabase } from '../db/src/index.js';
import Ollama from 'ollama'; // local LLM via Ollama

// ============================================================================
// AI Processing Functions
// ============================================================================

const EXTRACTION_PROMPT = `
You are a financial analyst extracting structured metrics from renewable energy project documents.
Return ONLY valid JSON matching the schema below.

Key fields:
- detectedDocType: one of ["FinancialModel", "EPCContract", "ESIA", "ISOCertificate", "PPA"]
- confidenceScore: 0.0 to 1.0
- executiveSummary: short summary paragraph
- qualityFeedback: object with readinessScore (0-100), status ("Pass"|"Warning"|"ActionRequired"), issues[]
- extractedMetrics: array of {key, value, unit, confidence}
- riskFlags: array of {category, severity, title, description, citationQuote}

Prompt template for Excel models:
[INSERT EXCEL CONTENT HERE]

Prompt template for PDFs:
[INSERT TEXT/IMAGE CONTENT HERE]
`;

export async function classifyDocument(
  parsed: ParsedDocument,
  modelVersion: string
): Promise<{ detectedDocType: string; confidenceScore: number; suggestedCategory?: string; suggestedTier?: number }> {
  const excelContent = parsed.tables.filter((t) => t.sheetName?.toLowerCase().includes('model') || t.sheetName?.toLowerCase().includes('financial')).flatMap((t) => t.data);

  if (!excelContent || !parsed.mimeType.includes('xls')) {
    return {
      detectedDocType: 'Unknown',
      confidenceScore: 0.5,
      suggestedCategory: 'Other',
      suggestedTier: 2,
    };
  }

  // Placeholder — real implementation uses Ollama chat
  return {
    detectedDocType: 'FinancialModel',
    confidenceScore: 0.7,
    suggestedCategory: 'Commercial',
    suggestedTier: 3,
  };
}

export async function extractMetrics(parsed: ParsedDocument): Promise<any[]> {
  // Placeholder — real implementation uses Ollama chat
  return [
    { key: 'base_case_irr', value: '15.5%', unit: '%', confidence: 0.8, citation: null },
    { key: 'capex_usd', value: '50000000', unit: 'USD', confidence: 0.6, citation: null },
  ];
}

export async function detectRisks(parsed: ParsedDocument): Promise<any[]> {
  // Placeholder — real implementation uses Ollama chat
  return [
    { category: 'Technical', severity: 'Medium', title: 'Missing sensitivity tab in financial model', description: 'IRR sensitivities hardcoded instead of auto-extracted from xlsx formulas', citationQuote: null, humanReviewed: false },
  ];
}

export async function assessQuality(parsed: ParsedDocument): Promise<{
  readinessScore: number;
  status: 'Pass' | 'Warning' | 'ActionRequired';
  issues: Array<{ code: string; severity: string; message: string; remediation: string; pageRef?: number }>;
}> {
  // Placeholder
  return {
    readinessScore: 50,
    status: 'Warning',
    issues: [],
  };
}

export async function generateReport(
  projectId: string,
  reportType: string,
  results: any[],
  sourceDocs: string[]
) {
  // Placeholder — real implementation generates CustomerReport via Zod schema
  return {};
}

// ============================================================================
// Ollama Client Setup
// ============================================================================

async function initOllama() {
  try {
    await Ollama.init();
    console.log('Ollama initialized');
  } catch (e) {
    console.warn('Ollama not available:', e.message);
  }
}

export { supabase, initOllama };
