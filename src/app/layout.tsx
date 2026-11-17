import type { Metadata } from "next";
import { ErrorReporter } from "@/components/app/error-reporter";
import { DISPLAY_FONT_VARIABLE } from "@/components/invitation/fonts";
import { PUBLIC_ASSET_BASE_URL } from "@/composition/assets";
import "./globals.css";
// Tiny (0.5 KB) and used by every page that shows an invitation or a cover preview.
// Global, so prefetching such a page never preloads a stylesheet that sits unused
// (the browser's "preloaded but not used" console warning).
import "@/components/invitation/typography.css";

export const metadata: Metadata = {
  title: {
    default: "Undangan Digital Kita",
    template: "%s · Undangan Digital Kita",
  },
  description: "Jasa pembuatan undangan digital siap pakai.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={DISPLAY_FONT_VARIABLE}>
      <head>
        <link
          rel="preconnect"
          href={new URL(PUBLIC_ASSET_BASE_URL).origin}
          crossOrigin="anonymous"
        />
      </head>
      <body>
        {children}
        <ErrorReporter />
      </body>
    </html>
  );
}
