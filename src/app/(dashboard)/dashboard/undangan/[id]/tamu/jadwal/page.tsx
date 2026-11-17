import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { firstSearchParam } from "@/app/_shared/search-params";
import type { ScheduleKind } from "@/application/messaging/messaging-repository";
import {
  DONUT_CIRCUMFERENCE,
  DONUT_RADIUS,
  donutSegmentLength,
} from "@/components/ui/donut-geometry";
import { FormAlert } from "@/components/ui/form-alert";
import { formatNumber } from "@/components/ui/format";
import { PackageNotice } from "@/components/workspace/package-notice";
import {
  sendingTabs,
  WorkspaceTabs,
} from "@/components/workspace/workspace-tabs";
import { getProfileInPrivateCache, requireAdmin } from "@/composition/auth";
import { getInvitationHelpChatUrl } from "@/composition/catalog";
import { getMessagingService } from "@/composition/messaging";
import { PRIVATE_PAGES_TAG } from "@/composition/private-pages";
import { getProductionService } from "@/composition/production";
import { toSiteUrl } from "@/composition/site";
import {
  guestListPath,
  messageSchedulePath,
  messageTemplatesPath,
} from "@/config/routes";
import { isAdmin } from "@/domain/account/profile";
import { packageScope } from "@/domain/catalog/package-scope";
import {
  buildGuestInvitationPath,
  INVITATION_PATH_PREFIX,
} from "@/domain/invitation/invitation-link";
import {
  BUILTIN_TEMPLATES,
  renderMessage,
  scheduleDueAt,
  scheduleLabel,
} from "@/domain/messaging/message-template";
import { loadMessageData } from "../message-data";
import {
  ScheduleBoard,
  type ScheduleRow,
  type TemplateOption,
} from "../schedule-board";

export const metadata: Metadata = { title: "Atur Jadwal" };

/** Blocking render (see src/app/u/[slug]/page.tsx): the data is fast, a streamed fallback is not. */
export const instant = false;

type Props = PageProps<"/dashboard/undangan/[id]/tamu/jadwal">;

const TABS: readonly { kind: ScheduleKind; label: string }[] = [
  { kind: "reminder", label: "Reminder" },
  { kind: "thank_you", label: "Terima kasih" },
];

const DONUT_STROKE = 12;

/** Reminded / total, with the same visual language as the other donuts. */
function ReminderDonut({
  reminded,
  total,
}: {
  readonly reminded: number;
  readonly total: number;
}) {
  const length = donutSegmentLength(reminded, total, { min: 0 });
  return (
    <svg
      viewBox="0 0 100 100"
      role="img"
      aria-label={`${formatNumber(reminded)} dari ${formatNumber(total)} tamu sudah diingatkan`}
      className="size-28 shrink-0"
    >
      <circle
        cx="50"
        cy="50"
        r={DONUT_RADIUS}
        fill="none"
        stroke="#e7ddcf"
        strokeWidth={DONUT_STROKE}
      />
      {length > 0 ? (
        <circle
          cx="50"
          cy="50"
          r={DONUT_RADIUS}
          fill="none"
          stroke="#f2cd7a"
          strokeWidth={DONUT_STROKE}
          strokeLinecap="round"
          strokeDasharray={`${length} ${DONUT_CIRCUMFERENCE - length}`}
          transform="rotate(-90 50 50)"
        />
      ) : null}
      <text
        x="50"
        y="49"
        textAnchor="middle"
        className="fill-ink text-[15px] font-bold"
      >
        {formatNumber(reminded)}/{formatNumber(total)}
      </text>
      <text
        x="50"
        y="63"
        textAnchor="middle"
        className="fill-ink-soft text-[9px]"
      >
        Reminder
      </text>
    </svg>
  );
}

function ReminderStats({
  reminded,
  total,
  quota,
  helpUrl,
}: {
  readonly reminded: number;
  readonly total: number;
  readonly quota: number;
  readonly helpUrl: string | null;
}) {
  const notReminded = Math.max(total - reminded, 0);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="nb-card space-y-4 p-5">
        <h2 className="border-b border-line pb-2 font-semibold text-ink">
          Statistik Reminder
        </h2>
        <div className="flex flex-wrap items-center gap-5">
          <ReminderDonut reminded={reminded} total={total} />
          <dl className="min-w-40 flex-1">
            {[
              { label: "Terkirim", value: reminded, swatch: "#f2cd7a" },
              {
                label: "Belum terkirim",
                value: notReminded,
                swatch: "#e7ddcf",
              },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between gap-3 border-b border-line py-1.5 text-sm last:border-b-0"
              >
                <dt className="flex items-center gap-2 text-ink">
                  <span
                    aria-hidden="true"
                    className="size-2.5 rounded-sm border border-ink"
                    style={{ backgroundColor: row.swatch }}
                  />
                  {row.label}
                </dt>
                <dd className="font-semibold text-ink tabular-nums">
                  {formatNumber(row.value)}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="nb-card space-y-3 p-5">
        <h2 className="border-b border-line pb-2 font-semibold text-ink">
          Kuota Reminder
        </h2>
        <dl className="space-y-3">
          <div>
            <dt className="text-sm text-ink-soft">Kuota Reminder</dt>
            <dd className="text-2xl font-bold text-ink tabular-nums">
              {formatNumber(quota)}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-ink-soft">Total Konfirmasi Hadir</dt>
            <dd className="text-2xl font-bold text-ink tabular-nums">
              {formatNumber(total)}
            </dd>
          </div>
        </dl>
        <p className="text-sm text-ink-soft">
          Tambah kuota Smart Whatsapp Reminder Acara agar seluruh undangan
          mendapat reminder sebelum acara.
        </p>
        {helpUrl ? (
          <a
            href={helpUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center text-sm font-medium text-ink underline underline-offset-4"
          >
            + Tambah Kuota
            <span className="sr-only"> (WhatsApp, tab baru)</span>
          </a>
        ) : null}
      </section>
    </div>
  );
}
export default function SchedulePage(props: Props) {
  return <Schedule {...props} />;
}

/** Cached per session ("use cache: private"), so the tab can load before the click. */
async function loadSchedule(id: string, kind: ScheduleKind) {
  "use cache: private";
  cacheLife({ stale: 30 });
  cacheTag(PRIVATE_PAGES_TAG);
  const actor = await getProfileInPrivateCache();
  if (!actor || !isAdmin(actor)) return null;
  const [service, production] = await Promise.all([
    getMessagingService("prefetch"),
    getProductionService("prefetch"),
  ]);
  const [book, invitationView] = await Promise.all([
    service.getScheduleBook(actor, id, kind),
    production.get(actor, id),
  ]);
  return { book, invitationView };
}

async function Schedule({ params, searchParams }: Props) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const kind: ScheduleKind =
    firstSearchParam(query.jenis) === "terima-kasih" ? "thank_you" : "reminder";
  const [data, loaded] = await Promise.all([
    loadMessageData(id),
    loadSchedule(id, kind),
  ]);
  if (!loaded) {
    await requireAdmin();
    notFound();
  }
  const { book, invitationView } = loaded;
  if (!book) {
    notFound();
  }
  const { invitation } = book;
  // "Smart reminder" is a Pro feature (price list).
  if (!packageScope(invitation.featureKeys).smartReminder) {
    return (
      <>
        <h1 className="text-2xl font-bold text-ink">Reminder & terima kasih</h1>
        <WorkspaceTabs
          label="Kirim dan pengingat"
          tabs={sendingTabs(id)}
          current={messageSchedulePath(id)}
        />
        <PackageNotice
          title="Smart reminder hanya untuk paket Pro"
          body={`Paket ${invitationView?.order.packageName ?? "ini"} tidak termasuk pengingat dan ucapan terima kasih terjadwal. Fitur ini tersedia bila customer upgrade ke paket Pro.`}
          backHref={guestListPath(id)}
          backLabel="Kembali ke daftar tamu"
        />
      </>
    );
  }
  const blastQuota = invitationView?.order.blastQuota ?? 0;
  const helpUrl = getInvitationHelpChatUrl(
    toSiteUrl(`${INVITATION_PATH_PREFIX}/${invitation.slug}`),
  );

  const templates: TemplateOption[] = [
    ...book.templates
      .filter((template) => template.kind === kind)
      .map(({ id: key, title, body }) => ({ key, title, body })),
    ...BUILTIN_TEMPLATES.filter((template) => template.kind === kind),
  ];
  const templateOf = (key: string) =>
    templates.find((template) => template.key === key);
  const now = Date.now();

  const rows: ScheduleRow[] = book.guests.map((guest) => {
    const schedule = book.schedules.get(guest.id);
    if (!schedule) {
      return {
        guestId: guest.id,
        sortCode: guest.sortCode,
        name: guest.name,
        phoneNumber: guest.phoneNumber,
        status: "none",
        label: null,
        templateTitle: null,
        at: null,
        message: null,
      };
    }
    const template = templateOf(schedule.templateKey);
    const due = scheduleDueAt(
      data.event,
      kind,
      schedule.offsetDays,
      schedule.sendTime,
    );
    const link = toSiteUrl(
      buildGuestInvitationPath(invitation.slug, invitation.linkMode, guest),
    );
    return {
      guestId: guest.id,
      sortCode: guest.sortCode,
      name: guest.name,
      phoneNumber: guest.phoneNumber,
      status: schedule.sentAt
        ? "sent"
        : due && due.getTime() <= now
          ? "due"
          : "scheduled",
      label: scheduleLabel(kind, schedule.offsetDays, schedule.sendTime),
      templateTitle: template?.title ?? "Template terhapus",
      at: schedule.sentAt ?? due?.toISOString() ?? null,
      message: template
        ? renderMessage(template.body, {
            ...data.base,
            judul: template.title,
            nama: guest.name,
            link_undangan: link,
          })
        : null,
    };
  });
  const sent = rows.filter((row) => row.status === "sent").length;

  return (
    <>
      <h1 className="text-2xl font-bold text-ink">Reminder & terima kasih</h1>
      <WorkspaceTabs
        label="Kirim dan pengingat"
        tabs={sendingTabs(id)}
        current={messageSchedulePath(id)}
      />

      <ReminderStats
        reminded={sent}
        total={rows.length}
        quota={blastQuota}
        helpUrl={helpUrl}
      />

      <nav
        aria-label="Jenis pesan"
        className="flex border-b-2 border-ink text-sm font-semibold"
      >
        {TABS.map((tab) => (
          <Link
            key={tab.kind}
            href={messageSchedulePath(id, tab.kind)}
            aria-current={tab.kind === kind ? "page" : undefined}
            className="-mb-0.5 min-h-11 border-b-4 border-transparent px-5 py-3 text-ink-soft aria-[current=page]:border-gold aria-[current=page]:text-ink"
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      <p className="text-sm text-ink-soft">
        {kind === "reminder"
          ? "Reminder acara mengikuti jadwal, template, dan kuota yang kamu atur."
          : "Ucapan terima kasih dikirim ke tamu yang konfirmasi hadir, setelah acara utama."}{" "}
        Pesan yang jatuh tempo dikirim dengan tombol <strong>Kirim WA</strong>{" "}
        dan tercatat terkirim. Ubah isi pesan di{" "}
        <Link
          href={messageTemplatesPath(id)}
          className="text-ink underline underline-offset-4"
        >
          Template WhatsApp
        </Link>
        .
      </p>
      {data.event ? null : (
        <FormAlert tone="error">
          Acara utama belum punya tanggal, jadi waktu kirim belum bisa dihitung.
          Lengkapi Informasi Acara terlebih dahulu.
        </FormAlert>
      )}

      <ScheduleBoard
        invitationId={id}
        kind={kind}
        rows={rows}
        templates={templates}
        base={data.base}
        sender={data.sender}
        timeZone={data.event?.timeZone ?? "WIB"}
      />
    </>
  );
}
