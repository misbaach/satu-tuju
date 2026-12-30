import "@/components/landing/landing.css";
import type { PackageOffer } from "@/application/catalog/catalog-repository";
import {
  FloatingConsult,
  LandingClosing,
} from "@/components/landing/landing-closing";
import { LandingFeatures } from "@/components/landing/landing-features";
import { LandingHeader } from "@/components/landing/landing-header";
import { LandingHero } from "@/components/landing/landing-hero";
import { LandingPersonalLink } from "@/components/landing/landing-personal-link";
import { LandingPricing } from "@/components/landing/landing-pricing";
import { LandingSteps } from "@/components/landing/landing-steps";
import { LandingThemes } from "@/components/landing/landing-themes";
import { RevealOnScroll } from "@/components/landing/reveal-on-scroll";
import { FaqSection } from "@/components/site/faq-section";
import { SiteFooter } from "@/components/site/site-footer";
import { formatRupiah } from "@/components/ui/format";
import { getConsultationChatUrl, listHomeCatalog } from "@/composition/catalog";

/** "10–20 foto", or "10 foto" when every package allows the same. */
function photoRange(offers: readonly PackageOffer[]): string {
  const counts = offers.flatMap((pkg) =>
    pkg.maxPhotos === null ? [] : [pkg.maxPhotos],
  );
  if (counts.length === 0) return "jumlah foto";
  const min = Math.min(...counts);
  const max = Math.max(...counts);
  return min === max ? `${min} foto` : `${min}–${max} foto`;
}

function lowestPrice(offers: readonly PackageOffer[]): string | null {
  if (offers.length === 0) return null;
  return formatRupiah(Math.min(...offers.map((pkg) => pkg.priceIdr)));
}

export default async function HomePage() {
  const { themes, offers, hero } = await listHomeCatalog();
  const consultationUrl = getConsultationChatUrl();

  return (
    <div className={consultationUrl ? "lp pb-24" : "lp"}>
      <RevealOnScroll />
      <LandingHeader consultationUrl={consultationUrl} />
      <main>
        <LandingHero
          hero={hero}
          lowestPriceText={lowestPrice(offers)}
          consultationUrl={consultationUrl}
        />
        <LandingThemes themes={themes} />
        <LandingFeatures photoRange={photoRange(offers)} />
        <LandingPersonalLink hero={hero} />
        <LandingPricing offers={offers} />
        <LandingSteps />
        <div data-ui="soft" className="page-shell pb-20 sm:pb-28">
          <FaqSection />
        </div>
        <LandingClosing consultationUrl={consultationUrl} />
      </main>
      <SiteFooter helpUrl={consultationUrl} />
      <FloatingConsult consultationUrl={consultationUrl} />
    </div>
  );
}
