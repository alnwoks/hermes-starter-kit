import { describe, expect, test } from "vitest";
import { splitIntoChunks } from "../../packages/db/src/index";

describe("splitIntoChunks (chunk threshold logic)", () => {
	test("splits text into paragraphs > 50 chars", () => {
		const text =
			"Short paragraph\n\nThis is a longer paragraph that exceeds the 50 character threshold\n\nAnother short one";
		const chunks = splitIntoChunks(text);
		// Should have 1 chunk (only the long paragraph)
		expect(chunks).toHaveLength(1);
		expect(chunks[0].content).toContain("This is a longer paragraph");
	});

	test("filters out paragraphs shorter than 50 characters", () => {
		const text =
			"Short\n\nVery short\n\nMedium length paragraph that is longer than 50 characters\n\nTiny";
		const chunks = splitIntoChunks(text);
		expect(chunks).toHaveLength(1);
		expect(chunks[0].content).toContain("Medium length paragraph");
	});

	test("returns empty array for text with no long paragraphs", () => {
		expect(splitIntoChunks("Short\n\nVery short")).toEqual([]);
	});

	test("handles custom minimum length", () => {
		const text = "aaaaaaaaaa\n\nbbbbbbbbbb";
		const chunks = splitIntoChunks(text, 5);
		expect(chunks).toHaveLength(2);
		expect(chunks.map((c) => c.index)).toEqual([0, 1]);
	});

	test("assigns sequential indices to chunks", () => {
		const text = `${"x".repeat(51)}\n\n${"y".repeat(52)}\n\n${"z".repeat(10)}`;
		const chunks = splitIntoChunks(text);
		expect(chunks.map((c) => c.index)).toEqual([0, 1]);
	});
});
