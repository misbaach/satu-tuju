const FAQ = [
  {
    question: "Bagaimana cara memesan undangan?",
    answer:
      "Pilih paket dan tema, lalu buat pesanan dari akunmu. Admin mencatat pesanan dan memverifikasi pembayaran; setelah lunas, kamu cukup mengirim data undangan lewat WhatsApp dan tim yang mengisi serta menyusunnya. Kamu juga bisa konsultasi lewat WhatsApp sebelum memesan.",
  },
  {
    question: "Apa bedanya paket Basic, Medium, dan Pro?",
    answer:
      "Basic memakai satu link umum: kamu menulis nama tamu di akunmu lalu mengirim sendiri lewat WhatsApp, dan setiap tamu tetap menerima link berisi namanya. Medium dan Pro dipesan lewat konsultasi; tim mengelola daftar tamu dan mengirim link personal untuk setiap tamu, dengan fitur yang lebih lengkap. Rincian fitur dan harga ada di halaman Paket.",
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
      "Basic: tulis nama tamu di akunmu, lalu kirim sendiri lewat WhatsApp; setiap tamu menerima link berisi namanya. Medium dan Pro: setiap tamu punya link personal dan tim mengirimkannya lewat WhatsApp sesuai kuota paket. Pengiriman massal otomatis tersedia sebagai layanan tambahan.",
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
