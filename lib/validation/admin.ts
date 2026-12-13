import { z } from 'zod';

/** Zod schema for POST /api/admin/verification/[tutorId]/decision. */
export const decisionSchema = z
  .object({
    decision: z.enum(['verified', 'rejected']),
    note: z.string().trim().max(500).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.decision === 'rejected' && (data.note ?? '').length < 10) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'A rejection note of at least 10 characters is required.',
        path: ['note'],
      });
    }
  });
export type DecisionInput = z.infer<typeof decisionSchema>;

/** Zod schema for POST /api/admin/team (super admin only). */
export const setAdminSchema = z.object({
  userId: z.string().uuid(),
  makeAdmin: z.boolean(),
});

export const REJECTION_TEMPLATES = [
  'Document unreadable — please upload a clearer photo or scan.',
  'Name mismatch — the name on this document does not match your profile.',
  'Missing police certificate — please upload it to continue.',
] as const;
