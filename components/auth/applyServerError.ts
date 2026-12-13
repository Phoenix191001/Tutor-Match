import { toast } from 'sonner';
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { ApiError } from '@/lib/fetcher';

/**
 * API validation messages look like "password: Use at least 8 characters." — put those under the
 * matching field; show everything else as a toast. Returns the message for an optional banner.
 */
export function applyServerError<T extends FieldValues>(
  err: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
): string {
  const message = err instanceof Error ? err.message : 'Something went wrong.';
  if (err instanceof ApiError) {
    const match = /^([a-zA-Z]+): (.+)$/.exec(message);
    if (match && (fields as readonly string[]).includes(match[1])) {
      setError(match[1] as Path<T>, { type: 'server', message: match[2] }, { shouldFocus: true });
      return match[2];
    }
  }
  toast.error(message);
  return message;
}
