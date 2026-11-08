import type { Metadata } from "next";
import Link from "next/link";
import { packageFeatures } from "@/components/catalog/package-features";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { formatNumber, formatRupiah } from "@/components/ui/format";
import { requireCustomer } from "@/composition/auth";
import {
  getOrderPackageChatUrl,
  listPackageOffers,
} from "@/composition/catalog";
import { customerNewOrderPath, ROUTES } from "@/config/routes";
import { BLAST_ADDON_STEP } from "@/domain/order/blast-quota";

export const metadata: Metadata = { title: "Paket" };

/** Blocking render: the loading shell carries the navigation; this page waits for its data. */
export const instant = false;

export default async function CustomerPackagesPage() {
  await requireCustomer();
  const offers = await listPackageOffers();
  const featuredCode = [...offers].sort((a, b) => b.priceIdr - a.priceIdr)[0]
    ?.code;

  return (
    <div className="space-y-6">
      <div className="max-w-2xl space-y-1">
        <h1 className="text-2xl font-bold text-ink">Paket</h1>
        <p className="text-sm text-ink-soft">
          Pilih paket, buat pesanan, lalu bayar. Isi data undangan dan daftar
          tamu setelah pembayaran diverifikasi.
        </p>
      </div>

      {offers.length === 0 ? (
        <section className="nb-card space-y-2 p-6 text-center">
          <h2 className="text-lg font-semibold text-ink">
            Paket belum tersedia
          </h2>
          <p className="text-sm text-ink-soft">
            Hubungi admin atau kembali lagi nanti untuk melihat pilihan paket.
          </p>
          <Link href={ROUTES.customer} className={BUTTON_CLASSES.secondary}>
            Kembali ke Pesanan saya
          </Link>
        </section>
      ) : (
        <ul className="grid gap-4 md:grid-cols-3">
          {offers.map((offer) => {
            const chatUrl = getOrderPackageChatUrl(offer.name);
            const featured = offer.code === featuredCode;
            return (
              <li
                key={offer.code}
                className={`relative flex flex-col nb-card p-5 ${
                  featured ? "ring-2 ring-gold" : ""
                }`}
              >
                {featured ? (
                  <span className="absolute -top-3 left-5 rounded-full border-2 border-ink bg-gold px-3 py-0.5 text-xs font-semibold text-ink">
                    Paling lengkap
                  </span>
                ) : null}
                <div className="space-y-1">
                  <h2 className="text-lg font-semibold text-ink">
                    {offer.name}
                  </h2>
                  <p className="text-2xl font-semibold text-accent">
                    {formatRupiah(offer.priceIdr)}
                  </p>
                </div>
                <ul className="my-4 flex-1 space-y-1.5 text-sm">
                  {packageFeatures(offer).map(({ label, included }) => (
                    <li
                      key={label}
                      className={included ? "text-ink" : "text-ink-soft"}
                    >
                      <span aria-hidden="true">{included ? "✓" : "×"}</span>
                      <span className="sr-only">
                        {included ? "Termasuk: " : "Tidak termasuk: "}
                      </span>
                      {label}
                    </li>
                  ))}
                </ul>
                <div className="space-y-2">
                  <Link
                    href={customerNewOrderPath(offer.code)}
                    className={`${
                      featured
                        ? BUTTON_CLASSES.primary
                        : BUTTON_CLASSES.secondary
                    } w-full`}
                  >
                    Pesan paket {offer.name}
                  </Link>
                  {chatUrl ? (
                    <a
                      href={chatUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${BUTTON_CLASSES.quiet} w-full justify-center`}
                    >
                      Tanya admin dulu
                      <span className="sr-only">
                        {" "}
                        tentang paket {offer.name} (WhatsApp, tab baru)
                      </span>
                    </a>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <section className="space-y-1 rounded-xl border-2 border-dashed border-ink bg-muted p-4 text-sm text-ink-soft">
        <h2 className="font-semibold text-ink">Layanan tambahan</h2>
        <p>
          <strong className="text-ink">Tambah kuota kirim WhatsApp</strong> —
          kelipatan {formatNumber(BLAST_ADDON_STEP)} tamu, untuk paket dengan
          link personal per tamu.
        </p>
        <p>
          <strong className="text-ink">Kustomisasi undangan</strong> — tim
          menyesuaikan tampilan di luar template, terutama untuk paket Basic.
        </p>
        <p>
          Layanan tambahan dipesan lewat admin; harganya dikonfirmasi admin.
        </p>
      </section>

      <p className="text-sm text-ink-soft">
        Ingin melihat tampilannya dulu?{" "}
        <Link
          href={ROUTES.gallery}
          className="font-medium text-ink underline underline-offset-4"
        >
          Lihat contoh undangan
        </Link>
        .
      </p>
    </div>
  );
}
