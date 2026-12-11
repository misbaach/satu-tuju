import Link from "next/link";
import { BrandLogo } from "@/components/app/brand-logo";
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
          className="flex min-h-11 items-center justify-center"
        >
          <BrandLogo className="h-20 w-auto" />
        </Link>
        <div className="space-y-6 nb-card p-6">{children}</div>
      </div>
    </main>
  );
}
