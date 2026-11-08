/** One message shape for Supabase failures across repositories. */
export function failure(
  action: string,
  message: string,
  cause: unknown,
): Error {
  return new Error(`Gagal ${action}: ${message}`, { cause });
}
