import { supabase } from "@enerdefi/db";
import type { ParsedDocument } from "@enerdefi/parsing";
import { Ollama } from "ollama";

// ============================================================================
// Types
// ============================================================================

export interface ExtractedMetric {
	key: string;
	value: string | number;
	unit: string;
	confidence: number;
	citation?: string | null;
}

export interface RiskFlag {
	category: string;
	severity: "Low" | "Medium" | "High" | "Critical";
	title: string;
	description: string;
	citationQuote?: string | null;
	humanReviewed: boolean;
}

export interface QualityIssue {
	code: string;
	severity: string;
	message: string;
	remediation: string;
	pageRef?: number;
}

export interface QualityAssessment {
	readinessScore: number;
	status: "Pass" | "Warning" | "ActionRequired";
	issues: QualityIssue[];
}

export interface ClassificationResult {
	detectedDocType: string;
	confidenceScore: number;
	suggestedCategory?: string;
	suggestedTier?: number;
}

export interface GeneratedReport {
	projectId: string;
	reportType: string;
	targetPersona: string;
	dataRoomTier: number;
	summaryMarkdown: string;
	sections: unknown[];
	sourceDocumentIds: string[];
	exportPdfUrl?: string;
	generatedAt: string;
}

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
|[INSERT EXCEL CONTENT HERE]|

Prompt template for PDFs:
|[INSERT TEXT/IMAGE CONTENT HERE]|
`;

// ----------------------------------------------------------------------------
// Ollama Client Setup
// ----------------------------------------------------------------------------

const ollamaClient = new Ollama({
	host: process.env.OLLAMA_HOST || "http://localhost:11434",
});

export async function initOllama() {
	try {
		await ollamaClient.list();
		console.log("Ollama initialized");
	} catch (e) {
		console.warn("Ollama not available:", (e as Error).message);
	}
}

// ----------------------------------------------------------------------------
// Internal Helpers
// ----------------------------------------------------------------------------

async function callOllamaChat(prompt: string): Promise<string | null> {
	try {
		const response = await ollamaClient.chat({
			model: process.env.OLLAMA_MODEL || "llama3.2",
			messages: [{ role: "user", content: prompt }],
		});
		return response.message.content;
	} catch {
		return null;
	}
}

function extractJsonFromContent(content: string): unknown {
	const match = content.match(/```(?:json)?\s*([\s\S]*?)```/);
	const raw = match ? match[1].trim() : content.trim();
	try {
		return JSON.parse(raw);
	} catch {
		return null;
	}
}

// ----------------------------------------------------------------------------
// Prompt Builders (pure functions, testable without Ollama)
// ----------------------------------------------------------------------------

export function buildExtractMetricsPrompt(parsed: ParsedDocument): string {
	const textPreview = parsed.text.slice(0, 8000);
	const tablesPreview = JSON.stringify(parsed.tables.slice(0, 5)).slice(
		0,
		5000,
	);
	return `${EXTRACTION_PROMPT}

--- DOCUMENT TEXT ---
${textPreview}

--- TABLES (first 5) ---
${tablesPreview}

--- INSTRUCTION ---
Extract key financial and technical metrics as an array of objects with:
{key, value, unit, confidence, citation}
Return ONLY a JSON array.
`;
}

export function buildDetectRisksPrompt(parsed: ParsedDocument): string {
	const textPreview = parsed.text.slice(0, 8000);
	const tablesPreview = JSON.stringify(parsed.tables.slice(0, 5)).slice(
		0,
		5000,
	);
	return `You are a risk analyst reviewing renewable energy project documents.
Return ONLY a JSON array of risk flags with:
{category, severity, title, description, citationQuote, humanReviewed}

--- DOCUMENT TEXT ---
${textPreview}

--- TABLES (first 5) ---
${tablesPreview}
`;
}

export function buildAssessQualityPrompt(parsed: ParsedDocument): string {
	const textPreview = parsed.text.slice(0, 8000);
	return `You are a document quality assessor for energy project due diligence.
Return ONLY a JSON object with:
{
  "readinessScore": number (0-100),
  "status": "Pass" | "Warning" | "ActionRequired",
  "issues": [{code, severity, message, remediation, pageRef}]
}

--- DOCUMENT TEXT ---
${textPreview}

--- METADATA ---
pages: ${parsed.metadata.pageCount}, mimeType: ${parsed.metadata.mimeType}, hasOcr: ${parsed.metadata.hasOcr}
`;
}

export function buildReportPrompt(
	projectId: string,
	reportType: string,
	results: unknown[],
	sourceDocs: string[],
): string {
	return `Generate a ${reportType} report for project ${projectId}.
Source documents: ${sourceDocs.join(", ")}
AI results: ${JSON.stringify(results).slice(0, 5000)}

Return a JSON object matching CustomerReport schema:
{
  "projectId": string,
  "reportType": string,
  "targetPersona": string,
  "dataRoomTier": number,
  "summaryMarkdown": string,
  "sections": [],
  "sourceDocumentIds": string[],
  "exportPdfUrl": string | null,
  "generatedAt": ISO timestamp
}
`;
}

// ----------------------------------------------------------------------------
// Public API Functions
// ----------------------------------------------------------------------------

export async function classifyDocument(
	parsed: ParsedDocument,
	_modelVersion: string,
): Promise<ClassificationResult> {
	const excelContent = parsed.tables
		.filter(
			(t) =>
				t.sheetName?.toLowerCase().includes("model") ||
				t.sheetName?.toLowerCase().includes("financial"),
		)
		.flatMap((t) => t.data);

	const mimeType = parsed.metadata?.mimeType ?? "";
	const isExcelMime =
		mimeType.includes("excel") || mimeType.includes("ms-excel");

	if (excelContent.length === 0 || !isExcelMime) {
		return {
			detectedDocType: "Unknown",
			confidenceScore: 0.5,
			suggestedCategory: "Other",
			suggestedTier: 2,
		};
	}

	return {
		detectedDocType: "FinancialModel",
		confidenceScore: 0.7,
		suggestedCategory: "Commercial",
		suggestedTier: 3,
	};
}

export async function extractMetrics(
	parsed: ParsedDocument,
): Promise<ExtractedMetric[]> {
	const prompt = buildExtractMetricsPrompt(parsed);
	const content = await callOllamaChat(prompt);
	const parsedJson = extractJsonFromContent(content ?? "");
	if (Array.isArray(parsedJson)) {
		return parsedJson as ExtractedMetric[];
	}
	return [];
}

export async function detectRisks(parsed: ParsedDocument): Promise<RiskFlag[]> {
	const prompt = buildDetectRisksPrompt(parsed);
	const content = await callOllamaChat(prompt);
	const parsedJson = extractJsonFromContent(content ?? "");
	if (Array.isArray(parsedJson)) {
		return parsedJson as RiskFlag[];
	}
	return [];
}

export async function assessQuality(
	parsed: ParsedDocument,
): Promise<QualityAssessment> {
	const prompt = buildAssessQualityPrompt(parsed);
	const content = await callOllamaChat(prompt);
	const parsedJson = extractJsonFromContent(content ?? "");
	if (
		parsedJson &&
		typeof parsedJson === "object" &&
		"readinessScore" in parsedJson
	) {
		return parsedJson as QualityAssessment;
	}
	return { readinessScore: 0, status: "Warning", issues: [] };
}

export async function generateReport(
	projectId: string,
	reportType: string,
	results: unknown[],
	sourceDocs: string[],
): Promise<GeneratedReport> {
	// Determine target persona from report type
	const personaMap: Record<string, string> = {
		UPLOAD_READINESS_FEEDBACK: "Investor",
		EXECUTIVE_IM_LITE: "Investor",
		COMMERCIAL_SENSITIVITY_AND_RISK: "DueDiligenceOfficer",
		DD_PRE_ASSESSMENT: "DueDiligenceOfficer",
		POST_CLOSE_LP_DIGEST: "Investor",
		REGULATORY_COMPLIANCE_PACK: "Regulator",
	};

	const targetPersona = personaMap[reportType] || "Investor";

	// Build summary from results
	const summaryParts = [
		`# ${reportType.replace(/_/g, " ")} Report`,
		`**Project:** ${projectId}`,
		`**Generated:** ${new Date().toISOString()}`,
		`**Source Documents:** ${sourceDocs.length}`,
		`**AI Results Analyzed:** ${results.length}`,
	];

	const generatedReport: GeneratedReport = {
		projectId,
		reportType,
		targetPersona,
		dataRoomTier: 3,
		summaryMarkdown: summaryParts.join("\n\n"),
		sections: results,
		sourceDocumentIds: sourceDocs,
		exportPdfUrl: undefined,
		generatedAt: new Date().toISOString(),
	};

	return generatedReport;
}

// ============================================================================
// Exports
// ============================================================================

export { supabase, ollamaClient };
