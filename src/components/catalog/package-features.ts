import type {
  InvitationKind,
  PackageOffer,
} from "@/application/catalog/catalog-repository";
import { formatNumber } from "@/components/ui/format";

const INVITATION_KIND_LABELS: Readonly<Record<InvitationKind, string>> = {
  static: "Undangan statis",
  photo_web: "Undangan web foto",
  custom: "Undangan custom",
};

export interface PackageFeature {
  readonly label: string;
  readonly included: boolean;
}

/** What a package includes, in the order customers compare them. */
export function packageFeatures(offer: PackageOffer): PackageFeature[] {
  return [
    { label: INVITATION_KIND_LABELS[offer.invitationKind], included: true },
    {
      label:
        offer.linkMode === "per_guest"
          ? "Link personal per tamu (berisi nama tamu)"
          : "1 link undangan umum",
      included: true,
    },
    {
      label:
        offer.blastQuota > 0
          ? `Kirim WhatsApp ${formatNumber(offer.blastQuota)} tamu`
          : "1 link umum, sebar manual",
      included: true,
    },
    {
      label:
        offer.includesPhotos && offer.maxPhotos !== null
          ? `Galeri ${formatNumber(offer.maxPhotos)} foto`
          : "Foto & galeri",
      included: offer.includesPhotos,
    },
    { label: "Countdown", included: offer.includesCountdown },
    { label: "Sapa nama tamu", included: true },
    { label: "RSVP & ucapan tamu", included: true },
    { label: "Peta lokasi & simpan ke kalender", included: true },
    { label: "Musik otomatis", included: true },
    { label: "Instagram mempelai", included: true },
    { label: "Amplop digital", included: true },
    { label: "Video & animasi", included: offer.includesAdvancedMedia },
    ...(offer.activeMonths !== null
      ? [
          {
            label: `Masa aktif ${formatNumber(offer.activeMonths)} bulan`,
            included: true,
          },
        ]
      : []),
    {
      label: offer.includesFullEditor
        ? "Tampilan disusun tim, bebas diatur"
        : "Kustomisasi tampilan (add-on)",
      included: offer.includesFullEditor,
    },
  ];
}
