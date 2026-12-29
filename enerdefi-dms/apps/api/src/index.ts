import Fastify from 'fastify';
import fp from 'fastify-plugin';
import type { ZodTypeAny } from 'zod';
import { createWriteStream } from 'fs';
import path from 'path';

// ============================================================================
// Types from DMS schemas (mirroring the Supabase contract)
// ============================================================================

type DocumentRecord = {
  id: string;
  projectId: string;
  sourceDomain: string;
  originType: 'USER_UPLOADED' | 'SYSTEM_GENERATED';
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

type ApiResponse<T> = {
  success: boolean;
  data?: T;
  error?: string;
};

// ============================================================================
// Fastify App Setup
// ============================================================================

export async function createApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: true,
    ajv: {
      // Strip undefined from objects to avoid Zod/ajv mismatch
      removeUndefined: true,
    },
  });

  // ========================================================================
  // Health Check
  // ========================================================================
  app.get('/healthz', async (request, reply) => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  });

  // ========================================================================
  // Presigned Upload URL (client uploads direct to Supabase Storage)
  // ========================================================================
  app.post(
    '/documents/presigned-url',
    {
      schema: {
        body: z.object({
          projectId: z.string().uuid(),
          dataRoomTier: z.number().int().min(0).max(5),
          category: z.enum([
            'Technical', 'Legal', 'Commercial', 'Regulatory', 'ESG', 'Compliance', 'Other',
          ]),
          drmPolicy: z
            .object({
              allowDownload: z.boolean().default(false),
              dynamicWatermark: z.boolean().default(true),
              sessionTtlSeconds: z.number().int().default(7200),
            })
            .optional(),
        }),
        response: {
          200: z.object({
            uploadUrl: z.string(),
            token: z.string(),
            expiresIn: z.number(),
          }),
        },
      },
    },
    async (request, reply) => {
      const body = request.body as {
        projectId: string;
        dataRoomTier: number;
        category: string;
        drmPolicy?: {
          allowDownload?: boolean;
          dynamicWatermark?: boolean;
          sessionTtlSeconds?: number;
        };
      };

      // Generate a unique path in Supabase Storage
      const objectKey = `${body.projectId}/${crypto.randomUUID()}`;

      // Create signed URL valid for sessionTtlSeconds (default 7200 = 2h)
      const { data, error } = await supabase.storage
        .from('documents')
        .createSignedUploadUrl(objectKey);

      if (error) {
        app.log.error({ error }, 'Failed to create signed upload URL');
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
    }
  );

  // ========================================================================
  // Register Document After Client Upload Completes
  // ========================================================================
  app.post(
    '/documents',
    {
      preHandler: [authenticate, requireTierAccess],
      schema: {
        body: z.object({
          projectId: z.string().uuid(),
          dataRoomTier: z.number().int().min(0).max(5),
          category: z.enum([
            'Technical', 'Legal', 'Commercial', 'Regulatory', 'ESG', 'Compliance', 'Other',
          ]),
          fileName: z.string(),
          mimeType: z.string(),
          sizeBytes: z.number().int().min(1),
          sha256Hash: z.string().regex(/^[a-f0-9]{64}$/),
          originType: z.enum(['USER_UPLOADED', 'SYSTEM_GENERATED']).default('USER_UPLOADED'),
        }),
        response: {
          200: z.object({
            documentId: z.string(),
            status: z.string(),
          }),
        },
      },
    },
    async (request, reply) => {
      const body = request.body as z.infer<typeof documentRegisterSchema>;

      // Insert into document_records via Supabase
      const { data, error } = await supabase
        .from('document_records')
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
          processing_status: 'Queued',
          verification_status: 'Pending',
          created_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) {
        app.log.error({ error }, 'Failed to register document');
        return reply.code(500).send({ success: false, error: error.message });
      }

      // Enqueue parse job to BullMQ queue
      await app.queue.add('parse-document', {
        documentId: data.id,
      });

      // Broadcast realtime feedback
      await supabase.channel(`document:${data.id}`).send({
        type: 'broadcast',
        event: 'document_registered',
        payload: {
          documentId: data.id,
          projectId: body.projectId,
          tier: body.dataRoomTier,
        },
      });

      return reply.send({
        success: true,
        data: {
          documentId: data.id,
          status: 'Queued',
        },
      });
    }
  );

  // ========================================================================
  // Tier-Gated Document List
  // ========================================================================
  app.get(
    '/projects/:projectId/documents',
    {
      preHandler: [authenticate],
      schema: {
        params: z.object({ projectId: z.string().uuid() }),
        response: {
          200: z.array(
            z.object({
              id: z.string(),
              fileName: z.string(),
              displayTitle: z.string().optional(),
              mimeType: z.string(),
              sizeBytes: z.number(),
              dataRoomTier: z.number(),
              category: z.string(),
              processingStatus: z.string(),
              verificationStatus: z.string(),
              createdAt: z.string(),
            })
          ),
        },
      },
    },
    async (request, reply) => {
      const { projectId } = request.params as { projectId: string };
      const userId = (request.user as { id: string }).id;

      // Determine user's max authorized tier
      const maxTier = await getUserMaxTier(userId, projectId);

      // Query documents filtered by tier
      const { data, error } = await supabase
        .from('document_records')
        .select('*')
        .eq('project_id', projectId)
        .lte('data_room_tier', maxTier)
        .order('created_at', { ascending: false });

      if (error) {
        app.log.error({ error }, 'Failed to fetch documents');
        return reply.code(500).send({ success: false, error: error.message });
      }

      return reply.send({
        success: true,
        data: data as DocumentRecord[],
      });
    }
  );

  // ========================================================================
  // Secure View Session (signed URL + watermark config)
  // ========================================================================
  app.post(
    '/documents/:id/view-session',
    {
      preHandler: [authenticate],
      schema: {
        params: z.object({ id: z.string().uuid() }),
        response: {
          200: z.object({
            viewUrl: z.string(),
            watermark: z.object({ userId: z.string(), timestamp: z.number() }),
            allowDownload: z.boolean(),
          }),
        },
      },
    },
    async (request, reply) => {
      const { id } = request.params as { id: string };
      const userId = (request.user as { id: string }).id;

      // Fetch document with auth check
      const { data: doc, error } = await supabase
        .from('document_records')
        .select('*')
        .eq('id', id)
        .single();

      if (error || !doc) {
        return reply.code(404).send({ success: false, error: 'Document not found' });
      }

      // Check tier/NDA access for investors
      if (!await checkInvestorAccess(userId, doc.project_id, doc.data_room_tier)) {
        return reply.code(403).send({ success: false, error: 'Not authorized for this tier' });
      }

      // Create signed URL
      const { data: signedData, error: signError } = await supabase
        .from('documents')
        .createSignedUrl(doc.storage_uri, doc.drm_policy.sessionTtlSeconds);

      if (signError) {
        app.log.error({ error: signError }, 'Failed to create signed view URL');
        return reply.code(500).send({ success: false, error: signError.message });
      }

      return reply.send({
        success: true,
        data: {
          viewUrl: signedData.signedUrl,
          watermark: { userId, timestamp: Date.now() },
          allowDownload: doc.drm_policy.allowDownload,
        },
      });
    }
  );

  // ========================================================================
  // Auth middleware stubs (integrate with Supabase Auth JWT)
  // ========================================================================
  app.decorate('authenticate', async (request: any, reply: any) => {
    // In production: verify Supabase JWT, populate request.user
    // For now: placeholder that assumes authenticated session
    request.user = { id: 'placeholder-user-id' };
    await reply.next();
  });

  app.decorate('requireTierAccess', async (request: any, reply: any) => {
    // Placeholder: ensure user's authorized tier >= document tier
    await reply.next();
  });

  app.decorate('getUserMaxTier', async (userId: string, projectId: string): Promise<number> => {
    // Placeholder: query InvestorDataRoomAccess or projects table
    return 0; // Allow all tiers by default in placeholder
  });

  app.decorate('checkInvestorAccess', async (userId: string, projectId: string, tier: number): Promise<boolean> => {
    // Placeholder: check InvestorDataRoomAccess NDA + tier
    return true;
  });

  return app;
}

// ============================================================================
// Source Domain Mapping (from category)
// ============================================================================
function mapSourceDomain(category: string): string {
  const map: Record<string, string> = {
    Technical: 'PROJECT_LISTING',
    Legal: 'DUE_DILIGENCE',
    Commercial: 'PROJECT_LISTING',
    Regulatory: 'KYC_COMPLIANCE',
    ESG: 'KYC_COMPLIANCE',
    Compliance: 'KYC_COMPLIANCE',
    Other: 'PROJECT_LISTING',
  };
  return map[category] || 'PROJECT_LISTING';
}

const documentRegisterSchema = z.object({
  projectId: z.string().uuid(),
  organizationId: z.string(),
  uploadedByUserId: z.string(),
  sourceDomain: z.string(),
  originType: z.enum(['USER_UPLOADED', 'SYSTEM_GENERATED']).default('USER_UPLOADED'),
  fileName: z.string(),
  displayTitle: z.string().optional(),
  mimeType: z.string(),
  sizeBytes: z.number().int().min(1),
  sha256Hash: z.string().regex(/^[a-f0-9]{64}$/),
});

export type { DocumentRecord, ApiResponse };
