export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? [words[0], words.at(-1)] : [name.trim()];
  return letters
    .map((word) => word?.[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

/** Initials in a circle: tells people apart in lists without loading photos. */
export function Avatar({
  name,
  size = "md",
}: {
  readonly name: string;
  readonly size?: "md" | "lg";
}) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full border-2 border-ink bg-brand-soft font-semibold text-ink ${size === "lg" ? "size-11 text-sm" : "size-9 text-xs"}`}
    >
      {initialsOf(name) || "?"}
    </span>
  );
}
