import Link from "next/link";
import { CheckIcon } from "@/components/ui/icons";
import { ROUTES } from "@/config/routes";

const POINTS = [
  {
    title: "Contoh asli, bukan mockup",
    body: "Buka undangan contoh dan coba dengan nama tamu sendiri sebelum memesan.",
  },
  {
    title: "Link personal per tamu",
    body: "Medium & Pro: setiap tamu membuka link yang hanya berlaku untuknya dan langsung menampilkan namanya.",
  },
  {
    title: "Data tamu tetap privat",
    body: "Daftar tamu tidak ditampilkan di undangan publik. Hanya akunmu dan tim yang dapat mengaksesnya.",
  },
  {
    title: "Tim yang menyusun",
    body: "Kamu cukup mengirim data lewat WhatsApp; tim yang mengisi dan merapikan tampilan sampai siap tayang.",
  },
] as const;

/**
 * Reassurance band for the buying pages. Every claim here is something the product
 * already does; it exists so visitors do not have to open the FAQ or chat to find it.
 */
export function TrustSection() {
  return (
    <section
      aria-labelledby="trust-heading"
      className="nb-card overflow-hidden"
    >
      <div className="border-b-2 border-ink bg-brand-soft px-5 py-4">
        <h2
          id="trust-heading"
          className="font-display text-xl text-ink sm:text-2xl"
        >
          Jelas sejak awal, tanpa perlu chat dulu
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-ink-soft">
          Empat hal yang paling sering ditanyakan sebelum memesan, dijawab
          langsung di halaman ini.
        </p>
      </div>
      <ul className="grid gap-px bg-line sm:grid-cols-2">
        {POINTS.map((point) => (
          <li key={point.title} className="flex gap-3 bg-surface p-5">
            <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md border-2 border-ink bg-brand-strong text-ink">
              <CheckIcon />
            </span>
            <div className="min-w-0 space-y-1">
              <h3 className="font-semibold text-ink">{point.title}</h3>
              <p className="text-sm text-ink-soft">{point.body}</p>
            </div>
          </li>
        ))}
      </ul>
      <div className="border-t-2 border-ink bg-paper px-5 py-3 text-sm">
        <Link
          href={ROUTES.gallery}
          className="inline-flex min-h-9 items-center font-medium text-ink underline underline-offset-4"
        >
          Lihat sendiri contoh undangannya
        </Link>
      </div>
    </section>
  );
}
