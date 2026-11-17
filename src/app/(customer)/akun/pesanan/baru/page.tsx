import type { Metadata } from "next";
import Link from "next/link";
import { firstSearchParam } from "@/app/_shared/search-params";
import { CustomerHelpLink } from "@/components/customer/customer-help-link";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { FormAlert } from "@/components/ui/form-alert";
import { formatNumber, formatRupiah } from "@/components/ui/format";
import { requireCustomer } from "@/composition/auth";
import {
  getConsultationChatUrl,
  getOrderPackageChatUrl,
  listOrderablePackages,
} from "@/composition/catalog";
import {
  customerPackagesPath,
  PACKAGE_CODE_PARAM,
  ROUTES,
} from "@/config/routes";
import { ConfirmOrderForm } from "./confirm-order-form";

export const metadata: Metadata = { title: "Konfirmasi Pesanan" };

/** Blocking render: the loading shell carries the navigation; this page waits for its data. */
export const instant = false;

type Props = PageProps<"/akun/pesanan/baru">;

const ORDER_ERROR_MESSAGES: Readonly<Record<string, string>> = {
  admin: "Akun admin tidak bisa memesan. Masuk dengan akun customer.",
  missing_package: "Pilih paket terlebih dahulu.",
  package_unavailable: "Paket ini sudah tidak tersedia. Pilih paket lain.",
  too_many_unpaid:
    "Selesaikan pembayaran pesanan sebelumnya dulu (maksimal 3 pesanan belum dibayar).",
};

export default async function NewCustomerOrderPage({ searchParams }: Props) {
  await requireCustomer();
  const [query, packages] = await Promise.all([
    searchParams,
    listOrderablePackages(),
  ]);
  const requested = firstSearchParam(query[PACKAGE_CODE_PARAM]);
  const pkg = requested
    ? packages.find((option) => option.code === requested)
    : undefined;
  const errorCode = firstSearchParam(query.error)?.trim();
  const error = errorCode
    ? (ORDER_ERROR_MESSAGES[errorCode] ??
      "Pesanan tidak bisa dibuat. Silakan coba lagi.")
    : undefined;
  const helpUrl = getConsultationChatUrl();

  if (!pkg) {
    return (
      <div className="mx-auto max-w-xl space-y-5">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-ink">Paket tidak ditemukan</h1>
          <p className="text-sm text-ink-soft">
            Paket yang kamu pilih sudah tidak tersedia. Pilih paket lain dari
            daftar pesanan.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={customerPackagesPath} className={BUTTON_CLASSES.primary}>
            Pilih paket
          </Link>
          <Link href={ROUTES.customer} className={BUTTON_CLASSES.secondary}>
            Pesanan saya
          </Link>
        </div>
      </div>
    );
  }

  // Medium & Pro: the price is agreed with the admin first.
  if (!pkg.selfCheckout) {
    const consultUrl = getOrderPackageChatUrl(pkg.name);
    return (
      <div className="mx-auto max-w-xl space-y-5">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-ink">
            {pkg.name} dipesan lewat konsultasi
          </h1>
          <p className="text-sm text-ink-soft">
            Harga paket ini menyesuaikan kebutuhan (jumlah tamu dan cara
            pengisian data). Chat admin untuk mendapatkan harga final; admin
            yang membuatkan pesanannya untukmu.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {consultUrl ? (
            <a
              href={consultUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={BUTTON_CLASSES.primary}
            >
              Konsultasi via WhatsApp
              <span className="sr-only"> (tab baru)</span>
            </a>
          ) : null}
          <Link
            href={customerPackagesPath}
            className={BUTTON_CLASSES.secondary}
          >
            Lihat paket lain
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Link
        href={ROUTES.customer}
        className="inline-flex min-h-11 items-center text-sm text-ink-soft hover:text-ink"
      >
        ← Kembali ke pesanan saya
      </Link>

      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-ink">
          Konfirmasi pesanan {pkg.name}
        </h1>
        <p className="text-sm text-ink-soft">
          Periksa paketnya dulu. Pesanan baru dibuat setelah kamu menekan tombol
          di bawah, lalu kamu akan diarahkan ke halaman pembayaran.
        </p>
      </div>

      {error ? <FormAlert tone="error">{error}</FormAlert> : null}

      <section className="nb-card space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-ink">Paket {pkg.name}</h2>
            <p className="text-sm text-ink-soft">
              {pkg.linkMode === "per_guest"
                ? "Satu link personal untuk setiap tamu, berisi nama tamunya."
                : "Satu link undangan umum untuk disebar sendiri."}
            </p>
          </div>
          <p className="text-2xl font-bold text-accent tabular-nums">
            {formatRupiah(pkg.priceIdr)}
          </p>
        </div>

        <dl className="space-y-2 border-t border-line pt-3 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-ink-soft">Model link</dt>
            <dd className="font-medium text-ink">
              {pkg.linkMode === "per_guest"
                ? "Link personal per tamu"
                : "Satu link umum"}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-soft">Kuota kirim WhatsApp</dt>
            <dd className="font-medium text-ink">
              {pkg.blastQuota > 0
                ? `${formatNumber(pkg.blastQuota)} tamu`
                : "Sebar manual lewat WhatsApp"}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-soft">Susunan undangan</dt>
            <dd className="font-medium text-ink">Disusun tim kami</dd>
          </div>
        </dl>

        <div className="rounded-lg border-2 border-line bg-paper p-3 text-sm text-ink-soft">
          <p className="font-medium text-ink">Setelah pesanan dibuat</p>
          <ol className="mt-1 list-decimal space-y-1 pl-5">
            <li>Transfer sesuai nominal, lalu unggah bukti pembayaran.</li>
            <li>
              Kirim data undangan ke admin lewat WhatsApp; tim yang mengisinya.
            </li>
            <li>Tim menyusun undangan, lalu undangan tayang.</li>
          </ol>
        </div>

        <ConfirmOrderForm packageId={pkg.id} packageCode={pkg.code} />

        {helpUrl ? (
          <CustomerHelpLink href={helpUrl} label="Tanya admin soal paket ini" />
        ) : null}
      </section>
    </div>
  );
}
