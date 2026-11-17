import Link from "next/link";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";

/** A tool the invitation's package does not include, said plainly, with a way back. */
export function PackageNotice({
  title,
  body,
  backHref,
  backLabel,
}: {
  readonly title: string;
  readonly body: string;
  readonly backHref: string;
  readonly backLabel: string;
}) {
  return (
    <section className="nb-card space-y-3 p-5">
      <h2 className="text-lg font-semibold text-ink">{title}</h2>
      <p className="max-w-2xl text-sm text-ink-soft">{body}</p>
      <Link href={backHref} className={BUTTON_CLASSES.secondary}>
        {backLabel}
      </Link>
    </section>
  );
}
