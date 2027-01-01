import { describe, expect, test } from "vitest";
import { parseDocument } from "../../packages/parsing/src/index";

describe("parseDocument MIME dispatch", () => {
	test("dispatches xlsx buffers to parseXlsx", async () => {
		// Build a minimal real xlsx workbook with SheetJS
		const XLSX = await import("xlsx");
		const wb = XLSX.utils.book_new();
		const ws = XLSX.utils.aoa_to_sheet([
			["Project", "Value"],
			["IRR", "15.5%"],
		]);
		XLSX.utils.book_append_sheet(wb, ws, "FinancialModel");
		const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;

		const parsed = await parseDocument(
			buf,
			"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
		);
		expect(parsed.metadata.hasOcr).toBe(false);
		expect(parsed.tables.length).toBe(1);
		expect(parsed.tables[0].sheetName).toBe("FinancialModel");
		expect(parsed.text).toContain("FinancialModel");
	});

	test("throws for unsupported MIME type", async () => {
		await expect(
			parseDocument(Buffer.from("x"), "application/unknown"),
		).rejects.toThrow("Unsupported MIME type: application/unknown");
	});

	test("normalizes MIME with charset parameters before dispatch", async () => {
		await expect(
			parseDocument(Buffer.from("x"), "application/pdf; charset=utf-8"),
		).rejects.not.toThrow(
			"Unsupported MIME type: application/pdf; charset=utf-8",
		);
	});
});
