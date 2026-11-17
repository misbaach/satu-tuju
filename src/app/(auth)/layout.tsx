import Link from "next/link";
import { uiSans } from "@/components/app/ui-font";
import { ROUTES } from "@/config/routes";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main
      className={`${uiSans.variable} flex min-h-dvh items-center justify-center bg-paper px-4 py-10 font-ui`}
    >
      <div className="w-full max-w-sm space-y-6">
        <Link
          href={ROUTES.home}
          // Signing in is the job here; prefetching the home page would preload its
          // covers and theme styles for nothing (browser console warnings).
          prefetch={false}
          className="inline-flex min-h-11 items-center justify-center font-display text-xl text-ink"
        >
          Undangan Digital Kita
        </Link>
        <div className="space-y-6 nb-card p-6">{children}</div>
      </div>
    </main>
  );
}
