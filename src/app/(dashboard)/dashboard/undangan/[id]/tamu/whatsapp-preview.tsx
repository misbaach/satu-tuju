import type { ReactNode } from "react";

const FORMAT = /(\*[^*\n]+\*|_[^_\n]+_|~[^~\n]+~)/g;

/** WhatsApp's *bold*, _italic_ and ~strike~, as React text (never HTML). */
function formatted(text: string): ReactNode[] {
  return text.split(FORMAT).map((part, index) => {
    const inner = part.slice(1, -1);
    const key = `${index}-${part}`;
    if (part.length > 2 && part.startsWith("*") && part.endsWith("*")) {
      return <strong key={key}>{inner}</strong>;
    }
    if (part.length > 2 && part.startsWith("_") && part.endsWith("_")) {
      return <em key={key}>{inner}</em>;
    }
    if (part.length > 2 && part.startsWith("~") && part.endsWith("~")) {
      return <s key={key}>{inner}</s>;
    }
    return part;
  });
}

/** How the message looks in a WhatsApp chat (the sample guest's values filled in). */
export function WhatsAppPreview({
  sender,
  text,
}: {
  readonly sender: string;
  readonly text: string;
}) {
  return (
    <div className="rounded-xl bg-[#0b141a] p-3">
      <div className="max-w-full rounded-lg rounded-tl-none bg-[#202c33] px-3 py-2 text-[13px] leading-relaxed text-[#e9edef] shadow">
        <p className="mb-1 text-xs font-semibold text-[#53bdeb]">{sender}</p>
        <p className="break-words whitespace-pre-wrap">
          {text.trim() ? formatted(text) : "Pratinjau pesan muncul di sini."}
        </p>
      </div>
    </div>
  );
}
