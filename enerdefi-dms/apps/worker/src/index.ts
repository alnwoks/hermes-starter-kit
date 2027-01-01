import { supabase } from "@enerdefi/db";
import { parseDocument } from "@enerdefi/parsing";
import { Queue, Worker } from "bullmq";
import { parseRedisUrl } from "./utils";

// ============================================================================
// Queue Configuration (REDIS_URL aware)
// ============================================================================

const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";
const connection = parseRedisUrl(redisUrl);

// Queue constructor is lazy — connection established on first job.
const queue = new Queue("parse-document", { connection });

const parseWorker = new Worker("parse-document", async (job) => {
	const { documentId } = job.data;

	// Get document metadata from DB
	const { data: document } = await supabase
		.from("document_records")
		.select("*")
		.eq("id", documentId)
		.single();

	// Download from storage
	const { data: file } = await supabase.storage
		.from("documents")
		.download(document.storage_uri);
	if (!file) {
		throw new Error("File download failed: file is null");
	}
	const buffer = Buffer.from(await file.arrayBuffer());

	// Parse document
	const parsed = await parseDocument(buffer, document.mime_type);

	// Store parsed text for RAG
	await supabase
		.from("document_records")
		.update({
			processing_status: "Analyzing",
			extracted_text: parsed.text,
		})
		.eq("id", document.id);

	// Enqueue AI job
	await queue.add("ai-analyze", { documentId, parsed });

	return { status: "parsed", pages: parsed.pages.length };
});

// Start Queue (starts automatically when jobs arrive in BullMQ v6)

// ============================================================================
// Export for integration testing
// ============================================================================

export { parseWorker, queue, parseRedisUrl };
