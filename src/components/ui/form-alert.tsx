import type { ReactNode } from "react";

const TONE_CLASSES = {
  error: "border-danger bg-danger/5 text-danger",
  success: "border-success bg-success/5 text-success",
} as const;

export function FormAlert({
  tone,
  children,
}: {
  readonly tone: keyof typeof TONE_CLASSES;
  readonly children: ReactNode;
}) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-lg border-2 px-3 py-2 text-sm ${TONE_CLASSES[tone]}`}
    >
      {children}
    </p>
  );
}
