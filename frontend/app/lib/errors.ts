/**
 * errors.ts
 *
 * Shared error-message extraction utility.
 * Use in place of `catch (err: any) { err.message }` patterns.
 */

/** Extract a human-readable message from an unknown thrown value. */
export function getErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'string') return err;
  return 'An unexpected error occurred';
}
