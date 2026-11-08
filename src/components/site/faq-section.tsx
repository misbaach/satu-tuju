const FAQ = [
  {
    question: "Bagaimana cara memesan undangan?",
    answer:
      "Pilih paket dan tema, lalu buat pesanan dari akunmu. Admin mencatat pesanan dan memverifikasi pembayaran; setelah lunas, kamu mengisi data undangan dan daftar tamu. Kamu juga bisa konsultasi lewat WhatsApp sebelum memesan.",
  },
  {
    question: "Apa bedanya paket Basic, Assisted, dan Premium?",
    answer:
      "Basic memakai satu link umum dan dibagikan manual. Assisted menambahkan undangan web foto, link personal per tamu, dan kuota kirim WhatsApp 100 tamu. Premium menambahkan undangan custom, countdown, link personal, dan kuota kirim WhatsApp 200 tamu. Kuota tambahan tersedia dalam kelipatan 100 tamu.",
  },
  {
    question: "Apakah tamu perlu membuat akun?",
    answer:
      "Tidak. Tamu cukup membuka link yang diterima. Pada link personal, nama tamu langsung tampil di undangan.",
  },
  {
    question: "Apakah data tamu aman?",
    answer:
      "Daftar tamu tidak ditampilkan di halaman undangan publik. Hanya akunmu dan tim yang dapat mengaksesnya, dan setiap link personal memakai token unik untuk tamu yang dituju.",
  },
  {
    question: "Apakah undangan bisa direvisi?",
    answer:
      "Bisa. Perubahan data atau tampilan dibantu tim lewat chat admin. Setelah undangan tayang, perubahan tetap dilakukan oleh tim agar tampilan dan link tamu tidak rusak.",
  },
  {
    question: "Bagaimana undangan dikirim ke tamu?",
    answer:
      "Basic: bagikan satu link umum secara manual. Assisted dan Premium: setiap tamu punya link personal dan tim mengirimkannya lewat WhatsApp sesuai kuota paket. Pengiriman massal otomatis tersedia sebagai layanan tambahan.",
  },
] as const;

/** Native accordions: familiar, keyboard-accessible, and no client JavaScript. */
export function FaqSection() {
  return (
    <section id="faq" aria-labelledby="faq-heading" className="space-y-5">
      <div className="max-w-2xl space-y-1">
        <h2
          id="faq-heading"
          className="font-display text-2xl text-ink sm:text-3xl"
        >
          Pertanyaan yang sering diajukan
        </h2>
        <p className="text-ink-soft">
          Jawaban singkat sebelum kamu memesan atau menghubungi admin.
        </p>
      </div>
      <div className="divide-y-2 divide-line nb-card overflow-hidden">
        {FAQ.map((item) => (
          <details key={item.question} className="group bg-surface">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-3 font-semibold text-ink [&::-webkit-details-marker]:hidden">
              {item.question}
              <span
                aria-hidden="true"
                className="shrink-0 text-xl leading-none text-ink-soft transition-transform duration-150 group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <p className="px-5 pb-4 text-sm leading-relaxed text-ink-soft">
              {item.answer}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}
