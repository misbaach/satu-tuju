import type { GuestStatus } from "@/application/guest/guest-repository";

export const STATUS_LABELS: Readonly<Record<GuestStatus, string>> = {
  new: "Belum dikirim",
  sent: "Terkirim",
  opened: "Dibuka",
  attending: "Hadir",
  not_attending: "Tidak hadir",
};

/** Soft fill, coloured text; the label carries the meaning. */
export const STATUS_CLASSES: Readonly<Record<GuestStatus, string>> = {
  new: "bg-muted text-ink-soft",
  sent: "bg-status-move-soft text-[#5b3fb3]",
  opened: "bg-status-info-soft text-[#0b5d8a]",
  attending: "bg-status-ok-pale text-success",
  not_attending: "bg-status-warn-soft text-[#8a5a00]",
};
