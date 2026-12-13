import { ALLOWED_DOC_MIME, MAX_DOC_MB } from '@/lib/constants';
import { createClient } from '@/lib/supabase/client';
import type { DocType } from '@/lib/types';

/** Returns an error message for an unsuitable file, or null when it is fine. */
export function checkDocFile(file: File): string | null {
  if (!ALLOWED_DOC_MIME.includes(file.type)) return 'Upload a PDF, JPG or PNG file.';
  if (file.size > MAX_DOC_MB * 1024 * 1024) return `Choose a file under ${MAX_DOC_MB} MB.`;
  return null;
}

function extensionFor(file: File): string {
  const fromName = file.name.split('.').pop();
  if (fromName && fromName.length <= 5) return fromName.toLowerCase();
  if (file.type === 'application/pdf') return 'pdf';
  if (file.type === 'image/png') return 'png';
  return 'jpg';
}

/**
 * Uploads a verification document browser -> private `verification-docs` bucket, at
 * `<uid>/<docType>/<uuid>.<ext>` (storage RLS only allows the user's own folder). Returns the
 * storage path for the caller to record via POST /api/tutor/documents; on API failure the
 * caller must delete this object again (`deleteDocFile`).
 */
export async function uploadDocFile(userId: string, docType: DocType, file: File): Promise<string> {
  const problem = checkDocFile(file);
  if (problem) throw new Error(problem);
  const supabase = createClient();
  const path = `${userId}/${docType}/${crypto.randomUUID()}.${extensionFor(file)}`;
  const { error } = await supabase.storage
    .from('verification-docs')
    .upload(path, file, { contentType: file.type, cacheControl: '3600' });
  if (error) throw new Error('Upload failed. Please try again.');
  return path;
}

export async function deleteDocFile(path: string): Promise<void> {
  const supabase = createClient();
  await supabase.storage.from('verification-docs').remove([path]);
}
