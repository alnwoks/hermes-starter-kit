import { describe, expect, test } from "vitest";
import { classifyDocument } from "../../packages/ai/src/index";

describe("classifyDocument heuristic", () => {
	const baseMetadata = {
		pageCount: 1,
		fileSize: 100,
		mimeType: "text/plain",
		hasOcr: false,
	};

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
		expect(result.confidenceScore).toBe(0.5);
	});

	test("returns Unknown for excel content without model/financial sheet names", async () => {
		const result = await classifyDocument(
			{
				text: "",
				pages: [],
				tables: [{ sheetName: "Data", data: [["a", "b"]] }],
				metadata: {
					...baseMetadata,
					mimeType:
						"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
				},
			},
			"",
		);
		expect(result.detectedDocType).toBe("Unknown");
	});

	test("returns FinancialModel when model sheet present and xls mime", async () => {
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
				metadata: { ...baseMetadata, mimeType: "application/vnd.ms-excel" },
			},
			"",
		);
		expect(result.detectedDocType).toBe("FinancialModel");
		expect(result.confidenceScore).toBeGreaterThan(0.5);
	});
});
