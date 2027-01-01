import { describe, expect, test } from "vitest";
import { mapSourceDomain } from "../../apps/api/src/index";

describe("mapSourceDomain", () => {
	test("maps Technical category to PROJECT_LISTING", () => {
		expect(mapSourceDomain("Technical")).toBe("PROJECT_LISTING");
	});

	test("maps Legal category to DUE_DILIGENCE", () => {
		expect(mapSourceDomain("Legal")).toBe("DUE_DILIGENCE");
	});

	test("maps Commercial category to PROJECT_LISTING", () => {
		expect(mapSourceDomain("Commercial")).toBe("PROJECT_LISTING");
	});

	test("maps Regulatory category to KYC_COMPLIANCE", () => {
		expect(mapSourceDomain("Regulatory")).toBe("KYC_COMPLIANCE");
	});

	test("maps ESG category to KYC_COMPLIANCE", () => {
		expect(mapSourceDomain("ESG")).toBe("KYC_COMPLIANCE");
	});

	test("maps Compliance category to KYC_COMPLIANCE", () => {
		expect(mapSourceDomain("Compliance")).toBe("KYC_COMPLIANCE");
	});

	test("maps Other category to PROJECT_LISTING", () => {
		expect(mapSourceDomain("Other")).toBe("PROJECT_LISTING");
	});

	test("returns PROJECT_LISTING for unknown categories", () => {
		expect(mapSourceDomain("Unknown")).toBe("PROJECT_LISTING");
	});
});
