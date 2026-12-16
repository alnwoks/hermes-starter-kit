import { Worker, Queue, QueueScheduler } from 'bullmq';
import { parseDocument } from './index.js';
import { supabase } from '../db/index.js'; // We'll create this connection file next

// ============================================================================
// Queue Configuration
// ============================================================================

const connection = {
  host: 'localhost',
  port: 6379,
  // password: 'your_redis_password',
};

const queue = new Queue('parse-document', { connection });
const queueScheduler = new QueueScheduler('parse-document', { connection });

// ============================================================================
// Worker Definition
// ============================================================================

const parseWorker = new Worker('parse-document', async job => {
  const { documentId } = job.data;
  
  // Get document metadata from DB
  const { data: document } = await supabase
    .from('document_records')
    .select('*')
    .eq('id', documentId)
    .single();

  // Download from storage
  const { data: file } = await supabase.storage
    .from('documents')
    .download(document.storage_uri);
  
  const buffer = Buffer.from(await file.arrayBuffer());
  
  // Parse document
  const parsed = await parseDocument(buffer, document.mime_type);
  
  // Store parsed text for RAG
  await supabase
    .from('document_records')
    .update({
      processing_status: 'Analyzing',
      extracted_text: parsed.text,
    })
    .eq('id', document.id);

  // Enqueue AI job
  await queue.add('ai-analyze', { documentId, parsed });
  
  return { status: 'parsed', pages: parsed.pages.length };
});

// ============================================================================
// Start Queue
// ============================================================================

// Add a scheduler to process jobs every 5 seconds
await queueScheduler.add({ job: 'process', repeat: { cron: '*/5 * * * *' } });

// Start the worker
await parseWorker.start();