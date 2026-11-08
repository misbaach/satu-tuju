import Link from "next/link";
import type { ThemeSummary } from "@/application/catalog/theme-catalog-service";
import { themePreviewPath } from "@/config/routes";
import { FeatureBadges } from "./feature-badges";
import { MiniCover } from "./mini-cover";

export function ThemeCard({ theme }: { readonly theme: ThemeSummary }) {
  return (
    <li>
      <Link
        href={themePreviewPath(theme.code)}
        className="group nb-card nb-press block overflow-hidden"
      >
        <div className="border-b-2 border-ink">
          <MiniCover theme={theme.theme} title={theme.coverTitle} />
        </div>
        <div className="space-y-2 p-4">
          <h2 className="font-semibold text-ink group-hover:underline">
            {theme.name}
          </h2>
          <FeatureBadges
            features={theme.features}
            minimumPackage={theme.minimumPackage}
          />
        </div>
      </Link>
    </li>
  );
}
