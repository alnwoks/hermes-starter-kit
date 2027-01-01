import { createClient } from "@supabase/supabase-js";

// ============================================================================
// Supabase Client (singleton)
// ============================================================================

const supabaseUrl =
	process.env.SUPABASE_URL || "https://placeholder.supabase.co";
const supabaseServiceKey =
	process.env.SUPABASE_SERVICE_ROLE_KEY || "placeholder-key";

export const supabase = createClient(supabaseUrl, supabaseServiceKey, {
	auth: {
		autoRefreshToken: false,
		persistSession: false,
	},
});

// ============================================================================
// Helpers
// ============================================================================

export async function getDocument(documentId: string) {
	const { data, error } = await supabase
		.from("document_records")
		.select("*")
		.eq("id", documentId)
		.single();

	if (error) throw error;
	return data;
}

export async function updateDocumentStatus(
	documentId: string,
	status: "Queued" | "Parsing" | "Analyzing" | "Completed" | "Failed",
) {
	const { error } = await supabase
		.from("document_records")
		.update({ processing_status: status, updated_at: new Date().toISOString() })
		.eq("id", documentId);

	if (error) throw error;
}

export async function insertAiProcessingResult(
	documentId: string,
	result: {
		modelVersion: string;
		detectedDocType: string;
		confidenceScore: number;
		executiveSummary?: string;
		qualityFeedback: unknown;
		extractedMetrics: unknown[];
		riskFlags: unknown[];
	},
) {
	const { data, error } = await supabase
		.from("ai_processing_results")
		.insert({
			document_id: documentId,
			model_version: result.modelVersion,
			detected_doc_type: result.detectedDocType,
			confidence_score: result.confidenceScore,
			executive_summary: result.executiveSummary,
			quality_feedback: result.qualityFeedback,
			extracted_metrics: result.extractedMetrics,
			risk_flags: result.riskFlags,
			processed_at: new Date().toISOString(),
		})
		.select()
		.single();

	if (error) throw error;
	return data;
}

export interface TextChunk {
	content: string;
	index: number;
	charStart: number;
	charEnd: number;
}

export function splitIntoChunks(text: string, minLength = 50): TextChunk[] {
	const paragraphs = text.split("\n\n");
	const chunks: TextChunk[] = [];
	let charStart = 0;

	for (const paragraph of paragraphs) {
		const trimmed = paragraph.trim();
		if (trimmed.length > minLength) {
			chunks.push({
				content: trimmed,
				index: chunks.length,
				charStart,
				charEnd: charStart + trimmed.length,
			});
		}
		charStart += paragraph.length + 2;
	}

	return chunks;
}

export async function chunkAndEmbed(
	documentId: string,
	text: string,
	embedding: number[],
) {
	const chunks = splitIntoChunks(text);

	const chunkData = chunks.map((chunk) => ({
		document_id: documentId,
		chunk_index: chunk.index,
		content: chunk.content,
		embedding,
		metadata: { charStart: chunk.charStart, charEnd: chunk.charEnd },
		created_at: new Date().toISOString(),
	}));

	const { error } = await supabase.from("document_chunks").insert(chunkData);

	if (error) throw error;
	return chunkData.length;
}

export async function matchDocumentChunks(
	queryEmbedding: number[],
	projectId: string,
	maxTier: number,
	limit = 10,
	threshold = 0.7,
) {
	const { data, error } = await supabase.rpc("match_document_chunks", {
		query_embedding: queryEmbedding,
		match_threshold: threshold,
		match_count: limit,
		project_id: projectId,
		max_tier: maxTier,
	});

	if (error) throw error;
	return data;
}

export async function getDocumentsByProject(
	projectId: string,
	maxTier: number,
) {
	const { data, error } = await supabase
		.from("document_records")
		.select("*")
		.eq("project_id", projectId)
		.lte("data_room_tier", maxTier)
		.order("created_at", { ascending: false });

	if (error) throw error;
	return data;
}

export async function getDocumentWithAiResults(documentId: string) {
	const { data, error } = await supabase
		.from("document_records")
		.select("*, ai_processing_results(*)")
		.eq("id", documentId)
		.single();

	if (error) throw error;
	return data;
}
