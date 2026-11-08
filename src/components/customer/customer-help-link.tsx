import { ExternalIcon } from "@/components/ui/icons";

/** A small, consistent way out when the customer is unsure: ask the admin on WhatsApp. */
export function CustomerHelpLink({
  href,
  label = "Butuh bantuan? Chat admin",
}: {
  readonly href: string;
  readonly label?: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-ink underline underline-offset-4"
    >
      {label}
      <ExternalIcon />
      <span className="sr-only"> (WhatsApp, tab baru)</span>
    </a>
  );
}
