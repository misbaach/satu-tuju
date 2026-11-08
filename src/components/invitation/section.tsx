import type { ReactNode } from "react";

const ALIGN_CLASSES = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
} as const;

export function Section({
  children,
  align = "center",
  className = "",
}: {
  readonly children: ReactNode;
  readonly align?: keyof typeof ALIGN_CLASSES;
  readonly className?: string;
}) {
  return (
    <section
      className={`mx-auto w-full max-w-md px-6 py-14 ${ALIGN_CLASSES[align]} ${className}`}
    >
      {children}
    </section>
  );
}

export function SectionTitle({ children }: { readonly children: ReactNode }) {
  return (
    <h2 className="mb-6 inv-heading text-3xl text-(--inv-primary)">
      {children}
    </h2>
  );
}
