/** Structured, single-line JSON logs so hosting log search can filter by `event`. */
export function logError(
  event: string,
  details: Record<string, unknown> = {},
): void {
  console.error(
    JSON.stringify({
      level: "error",
      event,
      time: new Date().toISOString(),
      ...details,
    }),
  );
}
