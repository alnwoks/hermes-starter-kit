import { describe, expect, test } from "vitest";
import {
	assessQuality,
	buildAssessQualityPrompt,
	buildDetectRisksPrompt,
	buildExtractMetricsPrompt,
	classifyDocument,
	detectRisks,
	extractMetrics,
	generateReport,
} from "../../packages/ai/src/index";

const baseMetadata = {
	pageCount: 1,
	fileSize: 100,
	mimeType: "application/vnd.ms-excel",
	hasOcr: false,
};

describe("extractMetrics", () => {
	test("returns an array for a real parsed document", async () => {
		const result = await extractMetrics({
			text: "Project IRR 15.5% CAPEX 50M Revenue 200M",
			pages: [],
			tables: [
				{
					sheetName: "FinancialModel",
					data: [
						["IRR", "15.5%"],
						["CAPEX", "50000000"],
						["Revenue", "200000000"],
					],
				},
			],
			metadata: baseMetadata,
		});

		expect(Array.isArray(result)).toBe(true);
	});

	test("handles empty document text gracefully", async () => {
		const result = await extractMetrics({
			text: "",
			pages: [],
			tables: [],
			metadata: baseMetadata,
		});

		expect(Array.isArray(result)).toBe(true);
	});
});

describe("detectRisks", () => {
	test("returns an array for a real parsed document", async () => {
		const result = await detectRisks({
			text: "Project has hardcoded IRR sensitivities instead of auto-extracted xlsx formulas",
			pages: [],
			tables: [
				{
					sheetName: "FinancialModel",
					data: [["IRR", "15.5%"]],
				},
			],
			metadata: baseMetadata,
		});

		expect(Array.isArray(result)).toBe(true);
	});

	test("handles minimal document gracefully", async () => {
		const result = await detectRisks({
			text: "",
			pages: [],
			tables: [],
			metadata: baseMetadata,
		});

		expect(Array.isArray(result)).toBe(true);
	});
});

describe("assessQuality", () => {
	test("returns a quality assessment shape", async () => {
		const result = await assessQuality({
			text: "Sample document text",
			pages: [],
			tables: [],
			metadata: baseMetadata,
		});

		expect(typeof result.readinessScore).toBe("number");
		expect(["Pass", "Warning", "ActionRequired"]).toContain(result.status);
		expect(Array.isArray(result.issues)).toBe(true);
	});

	test("handles empty document gracefully", async () => {
		const result = await assessQuality({
			text: "",
			pages: [],
			tables: [],
			metadata: baseMetadata,
		});

		expect(typeof result.readinessScore).toBe("number");
		expect(["Pass", "Warning", "ActionRequired"]).toContain(result.status);
		expect(Array.isArray(result.issues)).toBe(true);
	});
});

describe("prompt builders", () => {
	const parsed = {
		text: "Example project document content",
		pages: [],
		tables: [{ sheetName: "FinancialModel", data: [["IRR", "15.5%"]] }],
		metadata: baseMetadata,
	};

	test("buildExtractMetricsPrompt embeds document text", () => {
		const prompt = buildExtractMetricsPrompt(parsed);
		expect(prompt).toContain("Example project document content");
		expect(prompt).toContain("FinancialModel");
		expect(prompt).toContain("Extract key financial and technical metrics");
	});

	test("buildDetectRisksPrompt embeds document text", () => {
		const prompt = buildDetectRisksPrompt(parsed);
		expect(prompt).toContain("Example project document content");
		expect(prompt).toContain("risk flags");
	});

	test("buildAssessQualityPrompt includes metadata", () => {
		const prompt = buildAssessQualityPrompt(parsed);
		expect(prompt).toContain("readinessScore");
		expect(prompt).toContain("mimeType: application/vnd.ms-excel");
	});
});

describe("classifyDocument", () => {
	test("detects a financial model workbook by sheet name and excel MIME type", async () => {
		const result = await classifyDocument(
			{
				text: "",
				pages: [],
				tables: [
					{
						sheetName: "FinancialModel",
						data: [
							["Metric", "Value"],
							["IRR", "15.5%"],
						],
					},
				],
				metadata: baseMetadata,
			},
			"",
		);

		expect(result.detectedDocType).toBe("FinancialModel");
		expect(result.suggestedCategory).toBe("Commercial");
	});

	test("returns Unknown for non-excel content", async () => {
		const result = await classifyDocument(
			{
				text: "",
				pages: [],
				tables: [],
				metadata: { ...baseMetadata, mimeType: "text/plain" },
			},
			"",
		);

		expect(result.detectedDocType).toBe("Unknown");
		expect(result.confidenceScore).toBeGreaterThan(0.4);
	});
});

describe("generateReport contract", () => {
	test("generates a report with valid contract structure", async () => {
		const result = await generateReport(
			"test-project-id",
			"EXECUTIVE_IM_LITE",
			[{ metric: "IRR" }, { metric: "CAPEX" }],
			["source-doc-1", "source-doc-2"],
		);

		expect(result.projectId).toBe("test-project-id");
		expect(result.reportType).toBe("EXECUTIVE_IM_LITE");
		expect(result.targetPersona).toBe("Investor");
		expect(typeof result.summaryMarkdown).toBe("string");
		expect(Array.isArray(result.sections)).toBe(true);
		expect(Array.isArray(result.sourceDocumentIds)).toBe(true);
		expect(typeof result.generatedAt).toBe("string");
	});

	test("maps REGULATORY_COMPLIANCE_PACK to Regulator persona", async () => {
		const result = await generateReport(
			"project-1",
			"REGULATORY_COMPLIANCE_PACK",
			[],
			[],
		);

		expect(result.targetPersona).toBe("Regulator");
	});
});
