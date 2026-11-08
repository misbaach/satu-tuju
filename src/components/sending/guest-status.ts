import type { GuestStatus } from "@/application/guest/guest-repository";

export const STATUS_LABELS: Readonly<Record<GuestStatus, string>> = {
  new: "Belum dikirim",
  sent: "Terkirim",
  opened: "Dibuka",
  attending: "Hadir",
  not_attending: "Tidak hadir",
};

export const STATUS_CLASSES: Readonly<Record<GuestStatus, string>> = {
  new: "bg-muted",
  sent: "bg-status-move-soft",
  opened: "bg-status-ok-pale",
  attending: "bg-status-info-soft",
  not_attending: "bg-status-warn-soft",
};
