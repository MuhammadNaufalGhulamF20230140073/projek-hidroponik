/**
 * Ambil pesan dari nilai yang dilempar (throw) tanpa memakai tipe `any`.
 */
export function getErrorMessage(error: unknown, fallback = ''): string {
  if (error instanceof Error) return error.message || fallback;
  if (typeof error === 'string') return error || fallback;
  return fallback;
}
