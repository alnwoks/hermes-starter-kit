import { createClient } from '@supabase/supabase-js';

// ============================================================================
// Supabase Client (singleton)
// ============================================================================

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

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
    .from('document_records')
    .select('*')
    .eq('id', documentId)
    .single();

  if (error) throw error;
  return data;
}

export async function updateDocumentStatus(
  documentId: string,
  status: 'Queued' | 'Parsing' | 'Analyzing' | 'Completed' | 'Failed'
) {
  const { error } = await supabase
    .from('document_records')
    .update({ processing_status: status, updated_at: new Date().toISOString() })
    .eq('id', documentId);

  if (error) throw error;
}

export async function insertAiProcessingResult(
  documentId: string,
  result: {
    modelVersion: string;
    detectedDocType: string;
    confidenceScore: number;
    executiveSummary?: string;
    qualityFeedback: any;
    extractedMetrics: any[];
    riskFlags: any[];
  }
) {
  const { data, error } = await supabase
    .from('ai_processing_results')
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

export async function chunkAndEmbed(
  documentId: string,
  text: string,
  embedding: number[]
) {
  // Simple chunking by paragraph (can be enhanced)
  const chunks = text.split('\n\n').filter((c) => c.trim().length > 50);
  
  const chunkData = chunks.map((content, index) => ({
    document_id: documentId,
    chunk_index: index,
    content,
    embedding,
    metadata: { charStart: 0, charEnd: content.length },
    created_at: new Date().toISOString(),
  }));

  const { error } = await supabase
    .from('document_chunks')
    .insert(chunkData);

  if (error) throw error;
  return chunkData.length;
}

export async function matchDocumentChunks(
  queryEmbedding: number[],
  projectId: string,
  maxTier: number,
  limit = 10,
  threshold = 0.7
) {
  const { data, error } = await supabase.rpc('match_document_chunks', {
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
  maxTier: number
) {
  const { data, error } = await supabase
    .from('document_records')
    .select('*')
    .eq('project_id', projectId)
    .lte('data_room_tier', maxTier)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
}

export async function getDocumentWithAiResults(documentId: string) {
  const { data, error } = await supabase
    .from('document_records')
    .select('*, ai_processing_results(*)')
    .eq('id', documentId)
    .single();

  if (error) throw error;
  return data;
}