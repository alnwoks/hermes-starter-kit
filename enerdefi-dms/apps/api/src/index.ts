import { randomUUID } from "node:crypto";
import { supabase } from "@enerdefi/db";
import { Queue } from "bullmq";
import Fastify, {
	type FastifyInstance,
	type FastifyRequest,
	type FastifyReply,
} from "fastify";
import { z } from "zod";

// ============================================================================
// Types
// ============================================================================

export type DocumentRecord = {
	id: string;
	projectId: string;
	sourceDomain: string;
	originType: "USER_UPLOADED" | "SYSTEM_GENERATED";
	fileName: string;
	mimeType: string;
	sizeBytes: number;
	sha256Hash: string;
	version: number;
	dataRoomTier: number;
	category: string;
	drmPolicy: {
		allowDownload: boolean;
		dynamicWatermark: boolean;
		sessionTtlSeconds: number;
	};
	verificationStatus: string;
	processingStatus: string;
	expiresAt: string | null;
	createdAt: string;
};

export type ApiResponse<T> = {
	success: boolean;
	data?: T;
	error?: string;
};

// ============================================================================
// Helper Types
// ============================================================================

export type QueueLike = {
	add: (name: string, data: unknown) => Promise<unknown>;
};

export interface CreateAppOptions {
	queue?: QueueLike;
}

// ============================================================================
// Helper Functions
// ============================================================================

export function mapSourceDomain(category: string): string {
	const map: Record<string, string> = {
		Technical: "PROJECT_LISTING",
		Legal: "DUE_DILIGENCE",
		Commercial: "PROJECT_LISTING",
		Regulatory: "KYC_COMPLIANCE",
		ESG: "KYC_COMPLIANCE",
		Compliance: "KYC_COMPLIANCE",
		Other: "PROJECT_LISTING",
	};
	return map[category] || "PROJECT_LISTING";
}

export function parseRedisUrl(url: string): {
	host: string;
	port: number;
	password?: string;
} {
	const parsed = new URL(url);
	return {
		host: parsed.hostname,
		port: parsed.port ? Number.parseInt(parsed.port, 10) : 6379,
		...(parsed.password ? { password: parsed.password } : {}),
	};
}

// ============================================================================
// Helper Functions
// ============================================================================

export function documentRegisterSchema() {
	return z.object({
		projectId: z.string().uuid(),
		organizationId: z.string(),
		uploadedByUserId: z.string(),
		sourceDomain: z.string(),
		originType: z
			.enum(["USER_UPLOADED", "SYSTEM_GENERATED"])
			.default("USER_UPLOADED"),
		fileName: z.string(),
		displayTitle: z.string().optional(),
		mimeType: z.string(),
		sizeBytes: z.number().int().min(1),
		sha256Hash: z.string().regex(/^[a-f0-9]{64}$/),
		dataRoomTier: z.number().int().min(0).max(5),
		category: z.enum([
			"Technical",
			"Legal",
			"Commercial",
			"Regulatory",
			"ESG",
			"Compliance",
			"Other",
		]),
	});
}

export function presignedUrlSchema() {
	return z.object({
		projectId: z.string().uuid(),
		dataRoomTier: z.number().int().min(0).max(5),
		category: z.string(),
		drmPolicy: z
			.object({
				allowDownload: z.boolean().default(false),
				dynamicWatermark: z.boolean().default(true),
				sessionTtlSeconds: z.number().int().default(7200),
			})
			.optional(),
	});
}

export function projectIdParamsSchema() {
	return z.object({ projectId: z.string().uuid() });
}

export function documentIdParamsSchema() {
	return z.object({ id: z.string().uuid() });
}

// ============================================================================
// Auth middleware (no-op placeholders; real JWT/tier enforcement is a follow-up ticket)
// ============================================================================

declare module "fastify" {
	interface FastifyRequest {
		user?: { id: string };
	}

	interface FastifyInstance {
		queue: QueueLike;
	}
}

async function authenticate(request: FastifyRequest, _reply: FastifyReply) {
	// In production: verify Supabase JWT, populate request.user
	request.user = { id: "placeholder-user-id" };
}

async function requireTierAccess(
	_request: FastifyRequest,
	_reply: FastifyReply,
) {
	// Placeholder: ensure user's authorized tier >= document tier
}

async function getUserMaxTier(
	_userId: string,
	_projectId: string,
): Promise<number> {
	// Placeholder: query InvestorDataRoomAccess or projects table
	return 5;
}

async function checkInvestorAccess(
	_userId: string,
	_projectId: string,
	_tier: number,
): Promise<boolean> {
	// Placeholder: check InvestorDataRoomAccess NDA + tier
	return true;
}

// ============================================================================
// App factory
// ============================================================================

export async function createApp(
	options: CreateAppOptions = {},
): Promise<FastifyInstance> {
	const app = Fastify({ logger: false });

	// Queue decoration (BullMQ) — connection from REDIS_URL. A caller may inject
	// a queue implementation (used by unit tests to avoid a live Redis).
	const parseQueue: QueueLike =
		options.queue ??
		(new Queue("parse-document", {
			connection: parseRedisUrl(
				process.env.REDIS_URL || "redis://localhost:6379",
			),
		}) as unknown as QueueLike);
	app.decorate("queue", parseQueue);

	// ========================================================================
	// Health Check
	// ========================================================================
	app.get("/healthz", async () => {
		return { status: "ok", timestamp: new Date().toISOString() };
	});

	// ========================================================================
	// Presigned Upload URL (client uploads direct to Supabase Storage)
	// ========================================================================
	app.post(
		"/documents/presigned-url",
		{ preHandler: [authenticate, requireTierAccess] },
		async (request, reply) => {
			const parsed = presignedUrlSchema().safeParse(request.body);
			if (!parsed.success) {
				return reply.code(400).send({
					success: false,
					error: "Invalid request body",
					details: parsed.error.flatten(),
				});
			}
			const body = parsed.data;

			// Generate a unique path in Supabase Storage
			const objectKey = `${body.projectId}/${randomUUID()}`;

			// Create signed URL valid for sessionTtlSeconds (default 7200 = 2h)
			const { data, error } = await supabase.storage
				.from("documents")
				.createSignedUploadUrl(objectKey);

			if (error) {
				app.log.error({ error }, "Failed to create signed upload URL");
				return reply.code(500).send({ success: false, error: error.message });
			}

			return reply.send({
				success: true,
				data: {
					uploadUrl: data.signedUrl,
					token: data.token,
					expiresIn: body.drmPolicy?.sessionTtlSeconds ?? 7200,
				},
			});
		},
	);

	// ========================================================================
	// Register Document After Client Upload Completes
	// ========================================================================
	app.post(
		"/documents",
		{ preHandler: [authenticate, requireTierAccess] },
		async (request, reply) => {
			const parsed = documentRegisterSchema().safeParse(request.body);
			if (!parsed.success) {
				return reply.code(400).send({
					success: false,
					error: "Invalid request body",
					details: parsed.error.flatten(),
				});
			}
			const body = parsed.data;

			// Insert into document_records via Supabase
			const { data, error } = await supabase
				.from("document_records")
				.insert({
					project_id: body.projectId,
					organization_id: body.organizationId,
					uploaded_by_user_id: body.uploadedByUserId,
					source_domain: mapSourceDomain(body.category),
					origin_type: body.originType,
					file_name: body.fileName,
					display_title: body.displayTitle || body.fileName,
					mime_type: body.mimeType,
					size_bytes: body.sizeBytes,
					sha256_hash: body.sha256Hash,
					data_room_tier: body.dataRoomTier,
					category: body.category,
					processing_status: "Queued",
					verification_status: "Pending",
					created_at: new Date().toISOString(),
				})
				.select()
				.single();

			if (error) {
				app.log.error({ error }, "Failed to register document");
				return reply.code(500).send({ success: false, error: error.message });
			}

			// Enqueue parse job to BullMQ queue
			await app.queue.add("parse-document", {
				documentId: data.id,
			});

			// Broadcast realtime feedback (best effort)
			try {
				await supabase.channel(`document:${data.id}`).send({
					type: "broadcast",
					event: "document_registered",
					payload: {
						documentId: data.id,
						projectId: body.projectId,
						tier: body.dataRoomTier,
					},
				});
			} catch (broadcastError) {
				app.log.warn({ error: broadcastError }, "Realtime broadcast failed");
			}

			return reply.send({
				success: true,
				data: {
					documentId: data.id,
					status: "Queued",
				},
			});
		},
	);

	// ========================================================================
	// Tier-Gated Document List
	// ========================================================================
	app.get(
		"/projects/:projectId/documents",
		{ preHandler: [authenticate] },
		async (request, reply) => {
			const parsed = projectIdParamsSchema().safeParse(request.params);
			if (!parsed.success) {
				return reply.code(400).send({
					success: false,
					error: "Invalid project id",
					details: parsed.error.flatten(),
				});
			}
			const { projectId } = parsed.data;
			const userId = request.user?.id ?? "placeholder-user-id";

			// Determine user's max authorized tier
			const maxTier = await getUserMaxTier(userId, projectId);

			// Query documents filtered by tier
			const { data, error } = await supabase
				.from("document_records")
				.select("*")
				.eq("project_id", projectId)
				.lte("data_room_tier", maxTier)
				.order("created_at", { ascending: false });

			if (error) {
				app.log.error({ error }, "Failed to fetch documents");
				return reply.code(500).send({ success: false, error: error.message });
			}

			return reply.send({
				success: true,
				data: data as DocumentRecord[],
			});
		},
	);

	// ========================================================================
	// Secure View Session (signed URL + watermark config)
	// ========================================================================
	app.post(
		"/documents/:id/view-session",
		{ preHandler: [authenticate] },
		async (request, reply) => {
			const parsed = documentIdParamsSchema().safeParse(request.params);
			if (!parsed.success) {
				return reply.code(400).send({
					success: false,
					error: "Invalid document id",
					details: parsed.error.flatten(),
				});
			}
			const { id } = parsed.data;
			const userId = request.user?.id ?? "placeholder-user-id";

			// Fetch document with auth check
			const { data: doc, error } = await supabase
				.from("document_records")
				.select("*")
				.eq("id", id)
				.single();

			if (error || !doc) {
				return reply
					.code(404)
					.send({ success: false, error: "Document not found" });
			}

			const record = doc as {
				project_id: string;
				data_room_tier: number;
				storage_uri: string;
				drm_policy: { allowDownload: boolean; sessionTtlSeconds: number };
			};

			// Check tier/NDA access for investors (placeholder)
			if (
				!(await checkInvestorAccess(
					userId,
					record.project_id,
					record.data_room_tier,
				))
			) {
				return reply
					.code(403)
					.send({ success: false, error: "Not authorized for this tier" });
			}

			// Create signed URL
			const { data: signedData, error: signError } = await supabase.storage
				.from("documents")
				.createSignedUrl(
					record.storage_uri,
					record.drm_policy.sessionTtlSeconds,
				);

			if (signError) {
				app.log.error({ error: signError }, "Failed to create signed view URL");
				return reply
					.code(500)
					.send({ success: false, error: signError.message });
			}

			return reply.send({
				success: true,
				data: {
					viewUrl: signedData.signedUrl,
					watermark: { userId, timestamp: Date.now() },
					allowDownload: record.drm_policy.allowDownload,
				},
			});
		},
	);

	return app;
}
