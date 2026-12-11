# Design System — Satutuju (MASTER)

Sumber kebenaran untuk tampilan **aplikasi vendor**: beranda, galeri, paket, login, dashboard customer, checkout, dan panel admin.
**Tidak** berlaku untuk isi undangan tamu: warna dan font undangan ditentukan tema masing-masing (`library_items`).

Arah: **neobrutalism versi ringan dan lebih soft** (diperbarui 30 Okt 2026, menggantikan gaya "kertas & tinta" yang terlalu polos).
Garis tinta hangat dan bayangan pendek, di atas kertas blush dengan aksen pink (palet diganti 11 Des 2026: `#F9B9C6`, `#F491A9`, `#E26F8A`), dengan konten selebar layar (sampai 1440 px) supaya lega di desktop dan tetap rapi di HP.

---

## 1. Prinsip

1. **Undangannya tetap bintang.** Bingkai vendor tegas dan lembut (blush, tinta, pink); tema undangan tampil apa adanya di dalam bingkai itu.
2. **Tunjukkan, bukan ceritakan.** Hero memakai undangan sungguhan yang dirender, bukan foto stok atau mockup.
3. **Satu aksi utama per layar, berwarna pink.** Aksi lain putih bergaris tinta, atau link.
4. **Ringan.** Tanpa library komponen, ikon, atau animasi tambahan. Font sistem untuk UI; Playfair (sudah dimuat untuk undangan) hanya untuk judul marketing dan merek.

## 2. Warna

Token di `src/app/globals.css` (`@theme`), dipakai sebagai `bg-paper`, `text-ink`, `bg-brand`, dan seterusnya. Komponen tidak menulis hex mentah.

| Token | Hex | Pemakaian | Kontras |
|---|---|---|---|
| `paper` | `#FFF7F8` | latar halaman (blush) | — |
| `surface` | `#FFFFFF` | kartu, form, panel | — |
| `muted` | `#FDECEF` | blok sekunder, placeholder | — |
| `ink` | `#181411` | teks, **semua garis kartu & kontrol**, bayangan keras | 16:1 di paper |
| `ink-soft` | `#5B534A` | teks sekunder | 7,2:1 di paper |
| `line` | `#F5D5DD` | pemisah *di dalam* kartu saja | dekoratif |
| `brand` | `#F491A9` | isi tombol utama, sorotan, langkah yang disarankan, bar progres | tinta di atasnya 8,3:1 |
| `brand-soft` | `#F9B9C6` | kartu penting (tagihan, "perlu dibayar"), lencana, avatar | tinta di atasnya 11:1 |
| `brand-strong` | `#E26F8A` | cincin fokus, garis aksen, tanda grafik | tinta di atasnya 6:1 |
| `brand-ink` | `#7D2340` | teks lencana/banner di atas `brand-soft` | 5,9:1 di brand-soft, 9:1 di putih |
| `accent` / `accent-soft` | `#9E2F4C` / `#FDE8ED` | harga dan teks kecil beraksen di atas blush/putih | 7:1 |
| `info` / `info-soft` | `#0B6FA4` / `#E3F2FA` | pesan informasi, status verifikasi | ≥ 4,5:1 |
| `success` / `danger` | `#0F766E` / `#B42318` | pesan berhasil / error | ≥ 5,5:1 |

Aturan:
- **Pink = aksi atau perhatian.** Tombol utama, langkah berikutnya, "Perlu dicek", kartu tagihan. Bukan untuk latar besar atau gradasi.
- **Semua aksen memakai tiga pink client** (`#F9B9C6`, `#F491A9`, `#E26F8A`; permintaan client 11 Des 2026). Pita judul panel informasi (mis. "Jelas sejak awal", "Alur pengiriman") memakai `brand-soft`, kotak centang `brand-strong` dengan centang tinta. Tidak ada aksen hijau/teal; hijau hanya untuk status "berhasil".
- **Teks di atas pink selalu tinta (`ink`), tidak pernah putih**: putih di atas ketiga pink hanya 2,2–3:1. Teks berwarna pink memakai `brand-ink` atau `accent`, bukan `brand`/`brand-strong` (terlalu pucat untuk teks).
- Status pesanan memakai pil pastel (amber/sky/emerald/violet `-100`) dengan **garis dan teks tinta**, plus titik warna kecil; label teks selalu ada (warna bukan satu-satunya penanda).
- Satu mode terang saja.

## 3. Tipografi

| Peran | Font | Ukuran |
|---|---|---|
| Judul marketing, merek | Playfair Display (`font-display`) | 32 → 44 px / 24 → 30 px |
| Judul aplikasi | sans sistem, **bold** | 24 px |
| Isi | sans sistem | 16 px, line-height 1,5 |
| Label, tombol | sans sistem, semibold | 14 px |

Minimal 14 px (kecuali eyebrow ≤ 12 px huruf besar, maks. satu per layar). Sorotan stabilo pink (`<mark className="bg-brand-soft">`) boleh untuk satu frasa di hero.

## 4. Bentuk, ruang, gerak

- **Garis:** 2 px `ink` pada kartu, input, tombol, badge. Pemisah dalam kartu 1 px `line`.
- **Bayangan keras tanpa blur:** `shadow-hard-sm` 2 px (tombol), `shadow-hard` 3 px (kartu), `shadow-hard-lg` 5 px (jarang). Dibuat kecil supaya tetap "ringan".
- **Utility:** `nb-card` (kartu bergaris + bayangan) dan `nb-press` (naik 1 px saat hover, tenggelam ke bayangannya saat ditekan). Gaya tombol ada di `components/ui/button-styles.ts` dan `SubmitButton`.
- **Radius:** 8 px tombol & input, 12 px kartu, penuh untuk pil/badge.
- **Grid 4 px.** Jarak antar-seksi 64–96 px (marketing), 24–40 px (aplikasi).
- **Lebar konten:** 1440 px maksimum untuk dashboard, checkout, admin, dan marketing (utility `page-shell` + padding cair), dengan form di dalamnya tetap nyaman dibaca.
- **Target sentuh** ≥ 44 px, jarak ≥ 8 px.
- **Gerak:** transisi 150 ms untuk warna/tekan, plus bar progres navigasi (pink, tipis, muncul setelah 120 ms). Tanpa animasi masuk atau scroll. `prefers-reduced-motion` mematikan gerak tekan.
- **Fokus:** ring 2 px `ink` offset 2 px di semua kontrol.

## 5. Anti-"AI slop" (dilarang)

Gradasi dan blob · glassmorphism/blur · bayangan lembut berblur · emoji sebagai ikon · "Elevate your…" · foto stok pasangan · carousel testimoni · tiga kartu fitur berikon bulat generik · warna neon/acak per kartu · pink/rose sebagai warna merek · animasi saat scroll · angka statistik karangan. Neobrutalism di sini **ringan**: jangan menebalkan garis > 2 px, bayangan > 5 px, atau memiringkan elemen.

---

## 6. Flow

### 6.1 Calon customer — *Product Demo* lalu pesan sendiri

```
Beranda ─► Contoh (galeri) ─► Pratinjau tema + Coba Nama Tamu
   └─► Paket ─► "Pesan paket X" ─► (Masuk/Daftar, lalu kembali otomatis) ─► Checkout ─► Halaman pesanan
```

### 6.2 Pembayaran (transfer manual, sistem otomatis)

```
Checkout ─► pesanan dibuat + kode unik (Rp 1–999) ─► transfer nominal persis ─► unggah bukti
   ─► status "Menunggu verifikasi" ─► admin 1 klik "Verifikasi" ─► undangan dibuat dari tema pesanan ─► customer isi data
```

- Nominal tagihan besar dengan tombol salin, rekening (env `PAYMENT_ACCOUNTS`) dengan tombol salin, batas bayar 24 jam.
- Bukti ditolak → kembali "Menunggu pembayaran" dengan pesan untuk unggah ulang.
- Dashboard menampilkan kartu pink "menunggu pembayaran" sampai selesai.

### 6.3 Customer setelah lunas — kirim data, tim yang menyusun

Customer tidak mengedit undangan. Satu perjalanan yang sama tampil di halaman bayar, kartu dashboard, dan ringkasan undangan (`ProgressSteps` + `journeySteps`):

```
① Bayar ─► ② Isi data ─► ③ Disusun tim ─► ④ Cek & setujui ─► ⑤ Tayang
```

- Giliran customer (Bayar, Isi data, Cek & setujui) bercincin **pink**; giliran tim bercincin putih. Di HP progres berupa bar tipis + "Langkah 2 dari 5 · Isi data · Belum diisi" (hemat tinggi), di `sm`+ penanda bernomor.
- Judul undangan = nama pasangan dari data customer. Nama contoh tema ("Bima & Ratri") **tidak pernah** ditampilkan; sebelum ada data judulnya "Undangan baru".
- Kartu dashboard: satu tombol sesuai giliran (pink bila giliran customer) + satu kalimat petunjuk. Tidak ada kartu statistik.
- Ringkasan undangan: kartu status (progres di atas, langkah berikutnya di pita bawah) → "Data yang kamu kirim" | Link undangan + "Chat admin".
- Isi data: chip lompat-bagian di atas, label **Wajib/Opsional** per bagian, tombol kirim lengket di bawah, isian tersimpan otomatis di perangkat (localStorage, aman bila tidak tersedia), fokus otomatis ke isian pertama yang salah.
- Pratinjau: undangan di **bingkai HP (iframe ke `/pratinjau/tampilan`)** supaya layar pembuka & menu bawah tema tidak menutupi panel; "Buka layar penuh"; daftar hal yang perlu dicek; **Setujui** wajib centang "Sudah saya cek" karena langsung tayang.
- Checkout di HP: pilih tema → ringkasan + "Buat pesanan" → isi paket (tombol tidak tertimbun daftar fitur). Halaman bayar: "1. Transfer" lalu "2. Unggah bukti", ringkasan tanpa total ganda.

### 6.3b Tim — antrean undangan

`/admin/undangan`: tab Perlu dikerjakan · Revisi diminta · Menunggu persetujuan · Menunggu data · Tayang (yang perlu tim pink). Detail: data customer di kiri, panel "Pengerjaan" di kanan (1. Isi otomatis → 2. Rapikan di editor → 3. Kirim ke customer), catatan revisi disorot.

### 6.4 Admin — konsol, hanya verifikasi

```
Masuk ─► /admin Ringkasan (angka bulan ini + antrean "Perlu tindakan")
   ─► Detail pesanan: bukti + nominal berdampingan ─► Verifikasi / Tolak ─► "Berikutnya perlu dicek" ─► …
Pesanan (tab status + jumlah, cari nama/email) · Perpustakaan (Komponen = tabel, Tema = kartu pratinjau)
```

- Tata letak konsol: sidebar kiri (Ringkasan · Pesanan · Undangan · Perpustakaan; Lihat situs · Keluar), konten selebar layar (maks. 1400 px), tabel rapat (baris ±52 px). Di HP sidebar menjadi drawer dari tombol menu; area customer memakai pola yang sama (Pesanan, Undangan, Paket) plus bottom tab untuk tiga tujuan utama, dengan "Lainnya" membuka drawer.
- Admin yang membuka `/dashboard` langsung diarahkan ke `/admin`; dashboard hanya untuk customer.
- Panel (`Panel` di `app/admin/admin-ui.tsx`): judul di pita blush bergaris bawah tinta, isi rapat. Di HP urutan detail pesanan: bukti → tindakan → sisanya.
- "Catat pesanan manual" hanya sebagai link sekunder (pesanan dari WhatsApp).

---

## 7. Checklist sebelum rilis

Kontras ≥ 4,5:1 teks / 3:1 kontrol · fokus terlihat · target ≥ 44 px · tidak ada scroll horizontal di 375 px · `prefers-reduced-motion` dihormati · satu tombol pink per layar · input file nonaktif sampai halaman siap (lihat `useHydrated`).
