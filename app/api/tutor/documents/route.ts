import { NextResponse } from 'next/server';
import { dbError, fail, ok, parseBody, requireRole } from '@/lib/api';
import { createDocumentSchema } from '@/lib/validation/documents';
import type { TutorDocument, Verification } from '@/lib/types';

/** GET /api/tutor/documents (tutor) → { documents, verification } */
export async function GET() {
  const auth = await requireRole(['tutor']);
  if (auth instanceof NextResponse) return auth;
  const { supabase, user } = auth;

  const [documents, verification] = await Promise.all([
    supabase.from('documents').select('*').eq('tutor_id', user.id).order('created_at', { ascending: false }),
    supabase.from('verifications').select('*').eq('tutor_id', user.id).maybeSingle(),
  ]);
  if (documents.error) return dbError(documents.error);
  if (verification.error) return dbError(verification.error);
  if (!verification.data) return fail('not_found', 'Your verification record was not found.', 404);

  return ok({
    documents: documents.data as TutorDocument[],
    verification: verification.data as Verification,
  });
}

/**
 * POST /api/tutor/documents (tutor). The file is uploaded browser -> Storage first; this only
 * records metadata for the signed-in tutor's own row. Re-validates mime/size and that the
 * storage path is inside the caller's own folder, so a forged path can never record someone
 * else's upload.
 */
export async function POST(req: Request) {
  const auth = await requireRole(['tutor']);
  if (auth instanceof NextResponse) return auth;
  const parsed = parseBody(createDocumentSchema, await req.json().catch(() => null));
  if (!parsed.ok) return parsed.res;
  const { supabase, user } = auth;
  const v = parsed.data;

  if (!v.storagePath.startsWith(`${user.id}/`)) {
    return fail('validation', 'storagePath: Upload the file again.', 400);
  }

  const { data, error } = await supabase
    .from('documents')
    .insert({
      tutor_id: user.id,
      doc_type: v.docType,
      storage_path: v.storagePath,
      original_name: v.originalName,
      mime_type: v.mimeType,
      size_bytes: v.sizeBytes,
      consent_given: v.consent,
    })
    .select('*')
    .single();
  if (error) return dbError(error);

  return ok({ document: data as TutorDocument }, 201);
}
