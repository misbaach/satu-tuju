import type { Instrumentation } from "next";

/** Every server error, logged and (with SENTRY_DSN) sent to Sentry. */
export const onRequestError: Instrumentation.onRequestError = async (
  error,
  request,
  context,
) => {
  const { reportServerError } = await import("@/composition/error-reporting");
  await reportServerError(error, request, context);
};
