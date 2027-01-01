import { describe, expect, test } from "vitest";
import { createApp } from "../../apps/api/src";
import { mapSourceDomain } from "../../apps/api/src";

describe("integration: API healthz contract", () => {
	test("GET /healthz returns ok with ISO timestamp", async () => {
		const app = await createApp({ queue: { add: async () => {} } });
		const res = await app.inject({ method: "GET", url: "/healthz" });
		expect(res.statusCode).toBe(200);
		const body = JSON.parse(res.payload);
		expect(body.status).toBe("ok");
		expect(typeof body.timestamp).toBe("string");
		expect(new Date(body.timestamp).toISOString()).toBe(body.timestamp);
		await app.close();
	});
});

describe("integration: document validation contract", () => {
	test("POST /documents/presigned-url rejects invalid body with 400", async () => {
		const app = await createApp({ queue: { add: async () => {} } });
		const res = await app.inject({
			method: "POST",
			url: "/documents/presigned-url",
			payload: { projectId: "not-a-uuid" },
		});
		expect(res.statusCode).toBe(400);
		const body = JSON.parse(res.payload);
		expect(body.success).toBe(false);
		expect(body.error).toBe("Invalid request body");
		await app.close();
	});

	test("POST /documents rejects invalid body with 400", async () => {
		const app = await createApp({ queue: { add: async () => {} } });
		const res = await app.inject({
			method: "POST",
			url: "/documents",
			payload: { projectId: "not-a-uuid" },
		});
		expect(res.statusCode).toBe(400);
		const body = JSON.parse(res.payload);
		expect(body.success).toBe(false);
		expect(body.error).toBe("Invalid request body");
		await app.close();
	});

	test("GET /projects/:projectId/documents rejects invalid project id with 400", async () => {
		const app = await createApp({ queue: { add: async () => {} } });
		const res = await app.inject({
			method: "GET",
			url: "/projects/not-a-uuid/documents",
		});
		expect(res.statusCode).toBe(400);
		const body = JSON.parse(res.payload);
		expect(body.success).toBe(false);
		await app.close();
	});

	test("POST /documents/:id/view-session rejects invalid document id with 400", async () => {
		const app = await createApp({ queue: { add: async () => {} } });
		const res = await app.inject({
			method: "POST",
			url: "/documents/not-a-uuid/view-session",
		});
		expect(res.statusCode).toBe(400);
		const body = JSON.parse(res.payload);
		expect(body.success).toBe(false);
		await app.close();
	});
});

describe("integration: mapSourceDomain mapping table", () => {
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
