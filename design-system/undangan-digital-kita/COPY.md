# Copy & Terminology — Satutuju

Sumber kebenaran untuk label, tombol, status, dan pesan di aplikasi vendor.
Tujuannya **Jakob's Law**: pengguna memakai istilah yang sama dengan aplikasi lain
(WhatsApp, e-commerce, Canva, dashboard SaaS), bukan istilah baru yang harus dipelajari.

## Prinsip

1. **Satu konsep, satu istilah.** Jangan campur “buku tamu” dan “daftar tamu” untuk hal yang sama.
2. **Indonesia dulu**, kecuali nama produk/brand: WhatsApp, RSVP, PDF, YouTube.
3. **Kata kerja untuk tombol:** “Unduh template”, “Kirim WhatsApp”, “Verifikasi pembayaran”.
4. **Sentence case** untuk judul halaman: “Pesanan saya”, bukan “Pesanan Saya”.
5. **Jangan pakai jargon internal** ke customer: `blast`, `pax`, `draft_layout`, `model link`.
6. **Satu arti untuk satu label:** “Buka undangan” hanya untuk link publik `/u/...`.
7. **Tombol konfirmasi menyebut akibat:** “Ya, verifikasi lunas”, bukan “OK”.

## Kamus

| Konsep | Pakai | Jangan pakai |
|---|---|---|
| Nama produk | **Satutuju** (satu kata, huruf S besar saja) | Undangan Digital Kita, SatuTuju, Satu Tuju |
| Kanal | **WhatsApp** | Whatsapp, Whatssapp, WA |
| Kirim ke banyak tamu | **Kirim WhatsApp** (per tamu) / **Pengiriman massal WhatsApp** | blast, sebar |
| Kuota | **Kuota kirim WhatsApp** | kuota blast, kuota WA |
| File | **Unduh**, **Impor**, **Ekspor** | Download, Import, Export |
| Daftar tamu (manajemen) | **Daftar tamu** | Buku tamu |
| Fitur RSVP/check-in | **Buku tamu digital** / **RSVP** | Buku tamu |
| Jadwal | **Jadwal** | Schedule |
| Jumlah hadir | **Jumlah orang** | Pax |
| Status | **Status undangan** | Progres, Tahapan (bercampur) |
| Aksi berikut | **Langkah berikutnya** | Next step |
| Halaman publik | **Buka undangan** | — |
| Halaman kerja | **Kelola undangan** / **Lihat progres** | Buka undangan |
| Paket tambahan | **Layanan tambahan (add-on)** | Add-on saja |
| Auth | **Masuk**, **Daftar**, **Lupa password**, **Ulangi password** | Login, Sign in |
| Pelanggan | **Pelanggan** (customer-facing) | Customer (di UI customer) |

## Aturan teknis

- **Header CSV tetap kompatibel.** Label unduhan boleh berubah, tetapi parser harus tetap
  menerima header lama (`Whatsapp Number`, `No. HP`, `Grup`, dst.).
- **Jangan ubah istilah di database/enum.** Ini hanya lapisan copy UI.
- **Terapkan bertahap per layar**, lalu lakukan sapuan akhir dengan `rg` untuk sisa istilah.
- **Status harus punya teks**, bukan hanya warna; warna adalah penguat.
- **Label tombol harus konsisten dengan hasilnya.** Jika tombol membuka WhatsApp, jangan
  menulis “Kirim massal” kecuali memang mengirim massal.

## Contoh

| Sebelum | Sesudah |
|---|---|
| `Download template & unggah buku tamu` | `Unduh template & unggah daftar tamu` |
| `Schedule` | `Jadwal` |
| `WA blast (sebar manual)` dicoret | `1 link umum, sebar manual` (termasuk) |
| `Tambah kuota blast` | `Tambah kuota kirim WhatsApp` |
| `Buka undangan` → halaman progres | `Kelola undangan` |
| `Buku Tamu` (judul) | `Buku tamu` / `Daftar tamu` sesuai konteks |
| `Siap dicek` | `Siap kamu cek` (jika giliran customer) / `Menunggu tim` |

## Status yang disarankan

- **Pesanan:** Menunggu pembayaran → Menunggu verifikasi → Lunas → Diproses → Selesai.
- **Undangan:** Menunggu data → Disusun tim → Siap kamu cek → Revisi → Tayang.
- **Kirim:** Belum dikirim → Terkirim → Dibuka → Hadir / Tidak hadir.
