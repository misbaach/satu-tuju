"use client";

import { useEffect, useState } from "react";
import { SOFT_BUTTON_SM } from "@/components/customer/soft-ui";
import { Dialog } from "@/components/ui/dialog";
import { AlertIcon, CloseIcon, InfoIcon } from "@/components/ui/icons";

const STORAGE_KEY = "satutuju:panduan-kirim";

const STEPS = [
  {
    title: "Tulis nama tamu",
    points: [
      <>
        Satu nama per baris, tekan <strong>Enter</strong> untuk nama berikutnya.
      </>,
      <>
        Boleh pakai simbol &amp; , . , contoh: <strong>Andy &amp; Zhea</strong>.
      </>,
      <>Nomor WhatsApp opsional, tulis setelah koma.</>,
    ],
  },
  {
    title: "Atur pesan WhatsApp",
    points: [
      <>Pilih template, lalu sesuaikan kalimatnya.</>,
      <>
        <strong>[nama]</strong> otomatis diganti nama tiap tamu.
      </>,
      <>
        <strong>[link-undangan]</strong> otomatis diganti link tamu itu.
      </>,
    ],
  },
  {
    title: "Sebar ke tamu",
    points: [
      <>
        <strong>Kirim</strong> membuka WhatsApp dengan pesan siap kirim.
      </>,
      <>
        Menu <strong>⋯</strong> menyalin link atau pesannya untuk dibagikan di
        tempat lain.
      </>,
      <>Pertama kali? Coba kirim dulu ke pasanganmu.</>,
    ],
  },
] as const;

const NOTES = [
  <>
    Paling nyaman dipakai dari HP, supaya tombol Kirim langsung membuka aplikasi
    WhatsApp.
  </>,
  <>
    Setelah WhatsApp terbuka, <strong>tunggu gambar pratinjau muncul</strong>{" "}
    baru tekan kirim, agar undangan tampil dengan foto.
  </>,
  <>
    Hindari membagikan link lewat DM Instagram. Kirim secara personal ke nomor
    WhatsApp tamu.
  </>,
  <>
    Membuka WhatsApp belum tentu terkirim. Tandai <strong>Ya, terkirim</strong>{" "}
    agar hitunganmu akurat.
  </>,
];

/**
 * "Pertama kali mengirim?": one line above the list; the three steps and the notes open in
 * a dialog. Closing the banner is remembered in this browser.
 */
export function SenderGuide() {
  const [hidden, setHidden] = useState(true);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      setHidden(window.localStorage.getItem(STORAGE_KEY) === "hidden");
    } catch {
      setHidden(false);
    }
  }, []);

  const dismiss = () => {
    setHidden(true);
    try {
      window.localStorage.setItem(STORAGE_KEY, "hidden");
    } catch {
      // Not remembered, still closed for now.
    }
  };

  return (
    <>
      <div
        className={`${hidden ? "hidden" : "flex"} flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-info/25 bg-status-info-soft px-4 py-2.5`}
      >
        <span className="text-info">
          <InfoIcon size={18} />
        </span>
        <p className="min-w-0 flex-[1_1_15rem] text-sm text-ink">
          <strong className="font-semibold">Pertama kali mengirim?</strong>{" "}
          Tulis nama tamu, atur pesannya, lalu tekan Kirim di setiap baris. Coba
          dulu ke pasanganmu.
        </p>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className={SOFT_BUTTON_SM}
          >
            Lihat panduan
          </button>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Tutup info"
            className="inline-flex size-9 items-center justify-center rounded-lg text-ink-soft hover:bg-surface hover:text-ink"
          >
            <CloseIcon />
          </button>
        </div>
      </div>
      {open ? (
        <Dialog
          title="Cara mengirim undangan"
          width="lg"
          onClose={() => setOpen(false)}
        >
          <div className="space-y-4">
            <ol className="grid gap-3 md:grid-cols-3">
              {STEPS.map((step, index) => (
                <li key={step.title} className="rounded-xl bg-paper p-4">
                  <p className="flex items-center gap-2.5 font-bold text-ink">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full border-2 border-ink bg-brand text-xs">
                      {index + 1}
                    </span>
                    {step.title}
                  </p>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink-soft marker:text-ink">
                    {step.points.map((point, pointIndex) => (
                      // biome-ignore lint/suspicious/noArrayIndexKey: fixed copy, never reordered
                      <li key={pointIndex}>{point}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
            <div className="rounded-xl border border-brand/60 bg-brand-soft/60 p-4">
              <p className="flex items-center gap-2 font-bold text-brand-ink">
                <AlertIcon size={18} />
                Catatan penting
              </p>
              <ul className="mt-2 grid list-disc gap-x-8 gap-y-1.5 pl-5 text-sm text-brand-ink md:grid-cols-2">
                {NOTES.map((note, index) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: fixed copy, never reordered
                  <li key={index}>{note}</li>
                ))}
              </ul>
            </div>
          </div>
        </Dialog>
      ) : null}
    </>
  );
}
