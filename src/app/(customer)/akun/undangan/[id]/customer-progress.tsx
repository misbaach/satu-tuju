import Link from "next/link";
import type { ProductionView } from "@/application/invitation/invitation-production-service";
import { CustomerHelpLink } from "@/components/customer/customer-help-link";
import { BUTTON_CLASSES } from "@/components/ui/button-styles";
import { CopyButton } from "@/components/ui/copy-button";
import { formatDateTime, formatNumber } from "@/components/ui/format";
import { StepMarker, type StepMarkerState } from "@/components/ui/step-marker";
import { ProductionStatusBadge } from "@/components/workspace/production-status-badge";
import { customerBriefPath, customerGuestBookPath } from "@/config/routes";

type Step = {
  readonly label: string;
  readonly state: StepMarkerState;
  readonly detail?: string;
};

function dataStep(submittedAt: string | null): Step {
  return {
    label: "Isi data undangan",
    state: submittedAt ? "done" : "current",
    detail: submittedAt
      ? `Dikirim ${formatDateTime(submittedAt)}`
      : "Lengkapi data mempelai dan acara",
  };
}

function guestStep(
  guestsDone: boolean,
  dataDone: boolean,
  guestCount: number,
): Step {
  return {
    label: "Unggah daftar tamu",
    state: guestsDone ? "done" : dataDone ? "suggested" : "todo",
    detail: guestsDone ? `${formatNumber(guestCount)} tamu` : "Belum ada tamu",
  };
}

function teamStep(live: boolean, ready: boolean): Step {
  return {
    label: "Tim menyusun undangan",
    state: live ? "done" : ready ? "current" : "todo",
    detail: live
      ? "Selesai"
      : ready
        ? "Sedang dikerjakan tim"
        : "Menunggu data undangan & daftar tamu",
  };
}

/** "Masa aktif": guests can open the invitation until this date. */
function ActivePeriod({ activeUntil }: { readonly activeUntil: string }) {
  const ended = Date.parse(activeUntil) <= Date.now();
  return (
    <section className="nb-card space-y-1 p-4">
      <h2 className="font-semibold text-ink">Masa aktif</h2>
      <p className="text-sm text-ink-soft">
        {ended
          ? `Sudah berakhir pada ${formatDateTime(activeUntil)}. Tamu tidak bisa membuka undangan lagi; hubungi tim untuk memperpanjang.`
          : `Undangan bisa dibuka tamu sampai ${formatDateTime(activeUntil)}.`}
      </p>
    </section>
  );
}

function publishedStep(publishedAt: string | null): Step {
  return {
    label: "Undangan tayang",
    state: publishedAt ? "done" : "todo",
    detail: publishedAt ? formatDateTime(publishedAt) : "Belum tayang",
  };
}

function progressSteps(
  invitation: ProductionView,
  guestCount: number,
): readonly Step[] {
  const dataDone = invitation.briefSubmittedAt !== null;
  const guestsDone = guestCount > 0;
  const live = invitation.publishedAt !== null;
  return [
    { label: "Pembayaran terverifikasi", state: "done" },
    dataStep(invitation.briefSubmittedAt),
    guestStep(guestsDone, dataDone, guestCount),
    teamStep(live, dataDone && guestsDone),
    publishedStep(invitation.publishedAt),
  ];
}

export function CustomerProgress({
  invitation,
  guestCount,
  publicUrl,
  helpHref,
}: {
  readonly invitation: ProductionView;
  readonly guestCount: number;
  /** Absolute public link, for "salin link" on shared-link invitations. */
  readonly publicUrl?: string;
  readonly helpHref?: string;
}) {
  const live = invitation.publishedAt !== null;
  const dataDone = invitation.briefSubmittedAt !== null;
  const guestsDone = guestCount > 0;
  const steps = progressSteps(invitation, guestCount);
  const briefHref = customerBriefPath(invitation.id);
  const guestHref = customerGuestBookPath(invitation.id);

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
      <div className="space-y-5">
        <NextAction
          invitation={invitation}
          dataDone={dataDone}
          guestsDone={guestsDone}
          live={live}
          briefHref={briefHref}
          guestHref={guestHref}
          publicUrl={publicUrl}
        />

        <section className="nb-card space-y-5 p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-semibold text-ink">Rincian status</h2>
            <ProductionStatusBadge
              status={invitation.status}
              audience="customer"
            />
          </div>
          <ol className="space-y-4">
            {steps.map((step, index) => (
              <li key={step.label} className="flex items-start gap-3">
                <StepMarker
                  state={step.state}
                  number={index + 1}
                  isLast={index === steps.length - 1}
                  orientation="vertical"
                />
                <div className="min-w-0 flex-1">
                  <p
                    className={
                      step.state === "todo"
                        ? "font-medium text-ink-soft"
                        : "font-semibold text-ink"
                    }
                  >
                    {step.label}
                  </p>
                  {step.detail ? (
                    <p className="text-sm text-ink-soft">{step.detail}</p>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="nb-card space-y-2 p-5">
          <h2 className="font-semibold text-teal">Privasi & keamanan</h2>
          <p className="text-sm text-ink-soft">
            {invitation.linkMode === "per_guest"
              ? "Setiap tamu memakai link personal dengan token unik. Link itu hanya berlaku untuk tamu yang dituju dan berisi namanya."
              : "Link undangan ini bersifat umum. Siapa pun yang menerima link dapat membukanya."}
          </p>
          <p className="text-sm text-ink-soft">
            Daftar tamu tidak ditampilkan di halaman undangan publik. Hanya
            akunmu dan tim yang dapat mengaksesnya.
          </p>
        </section>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-20">
        {invitation.activeUntil ? (
          <ActivePeriod activeUntil={invitation.activeUntil} />
        ) : null}
        <section className="nb-card space-y-3 p-4">
          <h2 className="font-semibold text-ink">Bantuan</h2>
          {!live ? (
            <p className="text-sm text-ink-soft">
              Halaman ini diperbarui otomatis. Kamu juga bisa memuat ulang kapan
              saja.
            </p>
          ) : (
            <p className="text-sm text-ink-soft">
              Undangan sudah tayang. Untuk mengubah isi atau tamu, tim akan
              membantu lewat chat.
            </p>
          )}
          {helpHref ? (
            <CustomerHelpLink
              href={helpHref}
              label="Ada yang ingin diubah? Chat admin"
            />
          ) : null}
        </section>
      </aside>
    </div>
  );
}

function NextAction({
  invitation,
  dataDone,
  guestsDone,
  live,
  briefHref,
  guestHref,
  publicUrl,
}: {
  readonly invitation: ProductionView;
  readonly dataDone: boolean;
  readonly guestsDone: boolean;
  readonly live: boolean;
  readonly briefHref: string;
  readonly guestHref: string;
  readonly publicUrl?: string;
}) {
  if (!dataDone) {
    return (
      <section className="nb-card space-y-3 border-gold bg-gold-soft p-5">
        <h2 className="text-lg font-semibold text-ink">
          Langkah berikutnya: isi data undangan
        </h2>
        <p className="text-sm text-ink-soft">
          Isi nama mempelai, tanggal dan lokasi acara, lalu simpan. Kamu bisa
          menyimpan dulu dan melengkapinya kapan saja sebelum undangan tayang.
        </p>
        <Link href={briefHref} className={BUTTON_CLASSES.primary}>
          Isi data undangan
        </Link>
      </section>
    );
  }

  if (!guestsDone) {
    return (
      <section className="nb-card space-y-3 border-gold bg-gold-soft p-5">
        <h2 className="text-lg font-semibold text-ink">
          Langkah berikutnya: unggah daftar tamu
        </h2>
        <p className="text-sm text-ink-soft">
          Unduh template, isi di Excel, lalu unggah kembali.{" "}
          {invitation.linkMode === "per_guest"
            ? "Data ini dipakai tim untuk membuat link personal dan mengirim undangan."
            : "Data ini dipakai untuk memantau kehadiran tamu."}
        </p>
        <Link href={guestHref} className={BUTTON_CLASSES.primary}>
          Buka daftar tamu
        </Link>
      </section>
    );
  }

  if (!live) {
    return (
      <section className="nb-card space-y-1 p-5">
        <h2 className="text-lg font-semibold text-ink">
          Tim sedang menyusun undangan
        </h2>
        <p className="text-sm text-ink-soft">
          Data dan daftar tamu sudah diterima. Tidak ada yang perlu kamu lakukan
          sekarang; halaman ini otomatis diperbarui setelah undangan tayang.
        </p>
      </section>
    );
  }

  return (
    <section className="nb-card space-y-3 border-gold bg-gold-soft p-5">
      <h2 className="text-lg font-semibold text-ink">
        {invitation.linkMode === "public"
          ? "Undangan tayang: bagikan link ini"
          : "Undangan tayang: tim mengirim link personal"}
      </h2>
      {invitation.linkMode === "public" ? (
        <>
          <p className="text-sm text-ink-soft">
            Siapa pun yang membuka link ini akan melihat undanganmu.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/u/${invitation.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className={BUTTON_CLASSES.primary}
            >
              Buka undangan
              <span className="sr-only"> (tab baru)</span>
            </Link>
            {publicUrl ? (
              <CopyButton
                value={publicUrl}
                label="Salin link undangan"
                copiedLabel="Link tersalin"
                className={`${BUTTON_CLASSES.secondary} min-h-11`}
              />
            ) : null}
          </div>
        </>
      ) : (
        <p className="text-sm text-ink-soft">
          Setiap tamu menerima link unik yang langsung menampilkan namanya. Kamu
          bisa memantau jawaban tamu di daftar tamu.
        </p>
      )}
    </section>
  );
}
