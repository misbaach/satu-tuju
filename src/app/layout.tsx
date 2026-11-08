import type { Metadata } from "next";
import { DISPLAY_FONT_VARIABLE } from "@/components/invitation/fonts";
import { PUBLIC_ASSET_BASE_URL } from "@/composition/assets";
import "./globals.css";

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
      <body>{children}</body>
    </html>
  );
}
