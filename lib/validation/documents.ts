import { z } from 'zod';
import { ALLOWED_DOC_MIME, DOC_TYPES, MAX_DOC_MB } from '@/lib/constants';
import type { DocType } from '@/lib/types';

/** Zod schema for POST /api/tutor/documents (metadata only — the file itself is already uploaded). */

const DOC_TYPE_VALUES = DOC_TYPES.map((d) => d.value) as [DocType, ...DocType[]];
const MIME_VALUES = ALLOWED_DOC_MIME as unknown as [string, ...string[]];

export const createDocumentSchema = z.object({
  docType: z.enum(DOC_TYPE_VALUES),
  storagePath: z.string().trim().min(1).max(300),
  originalName: z.string().trim().min(1, 'Missing file name.').max(200),
  mimeType: z.enum(MIME_VALUES, { errorMap: () => ({ message: 'That file type is not allowed.' }) }),
  sizeBytes: z.coerce
    .number()
    .int()
    .positive()
    .max(MAX_DOC_MB * 1024 * 1024, `File must be ${MAX_DOC_MB} MB or smaller.`),
  consent: z.literal(true, { errorMap: () => ({ message: 'You must give consent before uploading.' }) }),
});
export type CreateDocumentInput = z.infer<typeof createDocumentSchema>;

/** Every required document type (by the `required: 'always'` / `one_of` rule) is present. */
export function missingRequiredDocs(present: DocType[]): string[] {
  const have = new Set(present);
  const missing: string[] = [];
  if (!have.has('identity')) missing.push('Identity document');
  if (!have.has('police_certificate')) missing.push('Police character certificate');
  if (!have.has('academic') && !have.has('professional')) missing.push('Academic or professional qualification');
  return missing;
}
