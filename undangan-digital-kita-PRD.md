# PRD — Project Requirements Document

## 1. Overview

### Masalah yang Diselesaikan

Membuat dan mengirim undangan digital saat ini sering merepotkan. Banyak penyelenggara acara harus mengetik ulang nama dan nomor tamu satu per satu, mengirim pesan WhatsApp secara manual, serta tidak punya tempat rapi untuk menyimpan daftar tamu. Akibatnya prosesnya lama, rawan salah kirim, dan sulit dipantau.

Aplikasi ini adalah **website jasa pembuatan undangan digital** yang menyediakan undangan siap pakai. Pada tahap awal, **pemesanan dilakukan lewat admin**: customer menghubungi admin untuk berkonsultasi dan memilih paket, lalu admin mencatat pesanan dan memverifikasi pembayaran secara manual (belum ada payment gateway). Setelah pesanan aktif, pelanggan mengisi data acara dan daftar tamu (bisa impor massal), lalu undangan dikirim lewat WhatsApp sesuai kuota paket — tanpa mengetik satu-satu.

### Tujuan Utama

- Menyediakan **undangan siap pakai** yang bisa dilihat contohnya sebelum memesan.
- Memudahkan pelanggan membuat undangan lewat form sederhana tanpa keahlian teknis.
- Memberi **editor undangan no-code berbasis komponen** (drag & drop, seperti WordPress) sehingga orang non-IT bisa menambah/menghapus bagian undangan, mengatur penulisan, dan mengubah konsep warna sendiri tanpa coding sama sekali — dengan kebebasan penuh bagi admin untuk meracik undangan custom.
- Mengotomatiskan pengiriman undangan via WhatsApp sesuai paket (Basic: manual, Assisted: 100 tamu, Premium: 200 tamu).
- Menyediakan link undangan sesuai paket: **Basic** satu link umum yang disebar manual; **Assisted & Premium** satu link per tamu yang hanya bisa dibuka oleh tamu tersebut dan sudah berisi namanya.
- Menyimpan akun, riwayat pesanan, dan daftar tamu dalam satu tempat.
- Menjaga proses **pemesanan dan pembayaran tetap manual oleh admin** pada tahap awal, tanpa payment gateway, agar operasional bisa berjalan sebelum otomatisasi.
- Mendorong pelanggan merekomendasikan layanan ke teman lewat kode rekomendasi dan ulasan.
- **Tujuan teknis akhir**: website **cepat**, dibangun dengan **clean architecture** dan **clean code** yang **bebas code smells**, di atas **Supabase** (PostgreSQL sebagai database dan Supabase Storage untuk penyimpanan file/foto).

### Keunggulan Utama

Pelanggan **tidak perlu mengetik nama dan nomor tamu satu per satu** — cukup impor daftar, dan untuk paket **Assisted & Premium** sistem yang mengurus penyebaran lewat link personal per tamu. Paket **Basic** tetap efisien karena data diunggah sekali lalu disebar dengan satu link.

---

## 2. Requirements

### Persyaratan Fungsional

- **Paket berjenjang** dengan isi berbeda:
  - **Basic** → Undangan statis dengan kategori/template pilihan dan hanya memakai transisi sederhana (tanpa foto, video, motion, atau animasi lanjutan). **Customer mengunggah sendiri daftar tamunya** (sudah berisi Nama, No HP, dan Grup); admin hanya mengolah/merapikan data tersebut. Mendapat **1 link undangan umum** untuk disebar manual (tanpa blast otomatis). Kustomisasi di luar template diambil sebagai **add-on**.
  - **Assisted** → Undangan **Web Foto**; Daftar Tamu (Nama, No HP, Grup); **WA Blast 100 tamu**; **1 link unik per tamu** yang hanya bisa dibuka oleh tamu tersebut dan berisi namanya; dapat ditambah add-on.
  - **Premium** → Undangan **Custom** dengan **countdown**; Daftar Tamu (Nama, No HP, Grup); **WA Blast 200 tamu**; **1 link unik per tamu** yang hanya bisa dibuka oleh tamu tersebut dan berisi namanya; dapat ditambah add-on.
- **Grup tamu bersifat bebas (diisi manual)** — pada Basic customer mengisinya saat unggah data, pada Assisted/Premium diisi customer dan dapat dirapikan admin — misalnya "Keluarga Pria", "Keluarga Wanita", "Teman Kerja", "Teman Kuliah". Sistem tidak membatasi pada daftar grup tetap.
- **Editor undangan no-code berbasis komponen (drag & drop)** — pelanggan non-IT dapat menyesuaikan undangan sendiri tanpa menulis kode, dengan pola seperti WordPress/page builder:
  - **Berbasis komponen (component-based UI)**: setiap bagian undangan adalah **komponen** mandiri dengan tampilan dan propertinya sendiri, sehingga bisa dipasang, digeser, digandakan, dan dilepas tanpa merusak komponen lain.
  - **Tambah & hapus bagian**: pelanggan dapat **menambahkan komponen baru** dari perpustakaan (mis. Cover, Pembuka, Mempelai, Countdown, Acara & Lokasi, Galeri Foto, Kata & Doa, RSVP, Penutup) dan **menghapus** komponen yang tidak dipakai.
  - **Kanvas drag & drop**: menyusun, mengurutkan, memindahkan komponen antar-section, serta menyusun section baru cukup dengan menyeret.
  - **Atur penulisan (teks & tipografi)**: mengubah judul, isi, urutan paragraf, perataan, serta **gaya penulisan** (font, ukuran, ketebalan, warna teks, jarak baris) lewat panel properti — bukan kode.
  - **Konsep warna**: memilih/mengubah palet warna undangan (warna utama, sekunder, latar, tombol), warna per komponen, dan preset tema warna agar tampilan konsisten tanpa menulis CSS.
  - **Panel pengaturan**: setiap komponen punya opsi sederhana (teks, warna, font, ukuran, gambar, jarak, padding) yang bisa diubah lewat klik dan geser, bukan kode.
  - **Perpustakaan komponen & tema**: pilihan komponen siap pakai dan tema awal; pelanggan tinggal memilih lalu menyesuaikan.
  - **Perpustakaan dikelola dari database**: daftar komponen, tema, dan skema propertinya **disimpan dan dikelola di database**, bukan di-hard-code di frontend. Admin dapat **menambah, mengubah, menonaktifkan, dan mengurutkan** komponen/tema lewat panel admin **tanpa deploy ulang** — frontend merender komponen berdasarkan `kode` di database. Tersedia fallback: bila `kode` komponen belum dikenal frontend, komponen ditandai nonaktif agar tidak merusak halaman.
  - **Pratinjau langsung & responsif**: hasil edit tampil seketika untuk layar HP maupun desktop.
  - **Simpan sebagai draft & publikasikan**: perubahan bisa disimpan dulu, dan layout tersimpan bisa dipakai ulang untuk undangan lain.
  - **Kebebasan penuh di sisi admin**: admin memakai **editor yang sama tanpa batasan paket** untuk meracik undangan custom milik pelanggan — bebas menambah/menghapus komponen, menyusun layout dari nol, menyimpan layout sebagai **template baru** ke perpustakaan, serta menimpa (override) hasil editan customer pada paket Premium/add-on kustomisasi.
  - **Batasan per paket**: editor penuh tersedia pada **Premium (Undangan Custom)**; pada **Basic/Assisted** akses editor mengikuti **add-on Kustomisasi Undangan**. Basic tetap tidak bisa memakai komponen media lanjutan (video/motion) kecuali lewat add-on.
  - **Tanpa coding**: pelanggan tidak pernah menyentuh HTML/CSS/JS; seluruh perubahan tersimpan sebagai konfigurasi komponen + layout yang dirender sistem.
- **Add-on kuota blast** dapat dibeli dengan **kelipatan 100 tamu** (di luar kuota bawaan paket).
- **Model link undangan per paket**:
  - **Basic** → 1 link undangan umum untuk satu acara, boleh dibuka siapa saja, disebar manual oleh customer; nama tamu tidak dipersonalisasi otomatis lewat link.
  - **Assisted & Premium** → 1 link unik **per tamu** (berisi token/slug tamu). Link hanya bisa dibuka untuk tamu tersebut dan langsung menampilkan nama tamu itu; link tamu lain tidak berlaku untuk tamu yang berbeda. Link **boleh dibuka berulang kali oleh tamu yang sama** (tidak sekali pakai, tidak ada kedaluwarsa setelah dibuka); sistem hanya mencatat waktu buka terakhir dan jumlah buka untuk keperluan pemantauan.
- **Impor massal** daftar tamu (tempel/bulk input) untuk menghemat waktu.
- **Autentikasi akun** (daftar & masuk) untuk mengelola undangan dan riwayat.
- **Pemesanan lewat admin**: customer menghubungi admin untuk memilih paket; admin membuat/mencatat pesanan di sistem.
- **Pembayaran manual**: belum ada payment gateway. Admin memverifikasi bukti pembayaran dan mengubah status pesanan menjadi lunas/aktif.
- **Pratinjau contoh undangan** tanpa perlu login (kemenangan pertama pengguna).

### Persyaratan Non-Fungsional

- **Mudah dipakai** oleh orang non-teknis; alur sesingkat mungkin.
- **Mobile friendly** karena pelanggan sering mengakses dari HP.
- **Performa cepat (tujuan utama)** — halaman publik undangan dan galeri contoh adalah prioritas kecepatan karena dibuka tamu dari HP di jaringan seluler. Target: **LCP < 2,5 detik** dan **TTFB < 500 ms** pada koneksi 4G, halaman undangan **server-rendered/cached** dan bisa dibuka tanpa menunggu skrip berat, gambar di **Supabase Storage** disajikan lewat CDN beserta `width`/`height` dan format modern, halaman daftar tamu responsif untuk data ratusan baris (pagination/virtualisasi), serta query database selalu terindeks dan bebas **N+1**.
- **Clean architecture** — pemisahan lapisan yang tegas: **UI/presentasi** → **domain/use case** → **data access (repository terhadap Supabase)** → **infrastruktur** (Supabase Storage, WA Blast). Aturan domain tidak boleh bergantung pada framework atau detail database; UI tidak boleh mengakses database langsung; logika bisnis (paket, kuota, model link, layout editor) berada di lapisan domain dan dapat diuji tanpa jaringan.
- **Clean code & bebas code smells** — penamaan jelas dan konsisten, fungsi kecil dengan satu tanggung jawab, tidak ada duplikasi logika (DRY), tidak ada _dead code_, _magic number/string_, atau _god object_; validasi input terpusat, penanganan error eksplisit (tanpa `catch` kosong), tipe data ketat (tanpa tipe longgar yang tidak beralasan), dan konstanta paket/link/status didefinisikan satu kali sebagai sumber kebenaran.
- **Kualitas terjaga** — lint & format otomatis, pengecekan tipe di CI, unit test untuk logika domain (kuota blast, pembentukan link per tamu, validasi properti komponen) serta test integrasi untuk alur pesanan dan tamu; review wajib sebelum merge. Refactor dianjurkan begitu muncul tanda code smell, bukan ditunda.
- **Keamanan data tamu** (nama & nomor HP) terjaga dan tidak bocor: akses per-undangan, **Row Level Security** di Supabase, dan akses file di Storage dibatasi (link publik hanya untuk aset yang memang publik; unggahan customer di bucket privat dengan URL bertanda tangan).
- **Skalabilitas** menampung banyak undangan aktif dan daftar tamu besar (ratusan per undangan).
- **Keterpantauan ringan** — log error terstruktur dan metrik dasar (waktu render, kegagalan blast) agar masalah performa cepat ditemukan.

### Batasan

- Kuota blast WhatsApp dibatasi sesuai paket + add-on (kelipatan 100).
- Paket Basic **tidak** mendapat auto-blast; penyebaran dilakukan manual oleh pelanggan memakai **1 link undangan umum** (nama tamu tidak personal otomatis).
- Paket Basic: **customer mengunggah sendiri** data tamu (Nama, No HP, Grup); admin hanya mengolah/merapikan data, tidak menginput dari nol.
- Paket Basic **tidak** mendapat foto, video, motion, atau animasi lanjutan; hanya template statis dengan transisi. Kustomisasi Basic hanya lewat add-on.
- Fitur Web Foto hanya untuk Assisted ke atas, Countdown hanya untuk Premium.
- **Editor drag & drop (no-code)** harus bisa dipakai orang non-IT: tidak ada input kode, seluruh kustomisasi lewat komponen + panel pengaturan. Akses penuh di Premium; di Basic/Assisted mengikuti add-on Kustomisasi Undangan.
- **Editor berbasis komponen**: setiap bagian undangan render sebagai komponen terpisah dengan properti sendiri; menambah/menghapus komponen tidak boleh merusak komponen lain. Tidak ada komponen buatan customer sendiri (custom code) — hanya komponen dari perpustakaan.
- **Admin bebas tanpa batas paket** saat meracik undangan (menambah/menghapus komponen, layout dari nol, simpan sebagai template) — tetapi tetap hanya memakai komponen yang tersedia di perpustakaan dan tanpa menulis kode.
- **Perpustakaan komponen/tema dikelola dari database**: menambah varian komponen, tema, atau mengubah skema properti cukup lewat data di DB (panel admin), tanpa mengubah kode/deploy. Komponen baru wajib punya `kode` yang dirender frontend; komponen dengan `kode` tak dikenal ditandai nonaktif, bukan dipaksa tampil.
- Paket Basic tetap dibatasi komponen dasar (tanpa video/motion/animasi lanjutan) meski memakai editor.
- **Tidak ada payment gateway** pada tahap awal; seluruh konfirmasi pembayaran dilakukan manual oleh admin.
- Link personal Assisted/Premium **tidak sekali pakai** dan tidak kedaluwarsa setelah dibuka; tamu yang sama dapat membukanya berkali-kali. Pembatasan hanya berlaku pada **siapa** tamu yang berhak (token tamu tersebut), bukan pada berapa kali dibuka.
- **Supabase adalah satu-satunya backend data & file**: database **Supabase PostgreSQL** dan **Supabase Storage** untuk foto/aset. Tidak memakai database atau object storage lain, dan tidak ada akses langsung dari komponen UI ke database — semua lewat lapisan data/API.
- **Performa tidak boleh dikorbankan demi fitur**: fitur baru wajib menjaga anggaran performa (halaman undangan tetap ringan dan ter-cache); editor no-code boleh lebih berat tetapi **dimuat hanya di area admin/customer**, tidak pernah di halaman publik undangan.
- **Kualitas kode bersifat wajib, bukan opsional**: PR yang menambah duplikasi logika, tipe longgar tanpa alasan, kode mati, atau melanggar pemisahan lapisan tidak boleh masuk ke branch utama.

---

## 3. Core Features

Fitur di bawah ini mengikuti roadmap yang sudah disetujui dan dikelompokkan per fase. Urutan fase dipertahankan.

### Fase 1 — Kenalan & Coba Dulu

- **Galeri Contoh Undangan** [high] — Melihat contoh undangan yang sudah jadi supaya yakin sebelum memesan.
  - **Pratinjau Undangan** — Membuka contoh undangan persis seperti yang nanti diterima tamu.
  - **Coba Nama Tamu** — Mengetik nama untuk melihat bagaimana undangan tampil personal.
  - **Jelajah Tema** — Melihat pilihan tema foto, countdown, dan undangan custom.

### Fase 2 — Pesan & Siapkan

- **Pilih Paket & Add-on** [high] — Customer berkonsultasi ke admin, lalu admin mencatat paket Basic, Assisted, atau Premium yang dipilih beserta add-on-nya.
  - **Konsultasi & Pesan via Admin** — Customer menghubungi admin (mis. WhatsApp) untuk memilih paket; admin membuat pesanan di sistem.
  - **Bandingkan Paket** — Melihat isi dan perbedaan tiap paket dalam satu tampilan.
  - **Tambah Kuota Blast** — Menambah batas kirim WA dengan kelipatan 100 tamu.
  - **Add-on Kustomisasi Undangan** — Menambahkan kustomisasi di luar template, terutama untuk paket Basic.
  - **Ringkasan Pesanan** — Melihat rincian dan total biaya pesanan yang dicatat admin.
  - **Verifikasi Pembayaran (Admin)** — Admin memeriksa bukti pembayaran manual dan menandai pesanan lunas/aktif.
- **Buat Undangan** [high] — Mengisi isi undangan sesuai acara lewat form sederhana tanpa ribet.
  - **Isi Data Acara** — Mengisi nama, tanggal, waktu, dan lokasi acara.
  - **Unggah Foto** — Menambahkan foto untuk undangan versi web pada paket Assisted ke atas.
  - **Atur Countdown** — Mengaktifkan hitung mundur menuju hari acara pada paket Premium.
  - **Editor Drag & Drop Berbasis Komponen (No-Code)** — Menyusun tampilan undangan sendiri tanpa coding, seperti page builder WordPress, dari komponen siap pakai.
  - **Tambah & Hapus Komponen** — Memasang komponen baru dari perpustakaan (Cover, Mempelai, Countdown, Acara & Lokasi, Galeri, Kata & Doa, RSVP, Penutup) dan melepas komponen yang tidak dipakai.
  - **Kanvas & Urutan Komponen** — Menyeret komponen untuk mengurutkan, memindahkan antar-section, menggandakan, atau menyusun section baru.
  - **Atur Penulisan & Tipografi** — Mengubah judul/isi/paragraf, perataan, serta font, ukuran, ketebalan, warna teks, dan jarak baris lewat panel properti.
  - **Konsep Warna & Tema** — Memilih palet warna (utama, sekunder, latar, tombol), mengubah warna per komponen, dan memakai preset tema warna agar konsisten.
  - **Pratinjau Langsung** — Melihat hasil perubahan seketika di tampilan HP dan desktop.
  - **Simpan Draft & Publikasikan** — Menyimpan layout sebagai draft, mempublikasikan saat siap, dan memakai ulang layout untuk undangan lain.
  - **Editor Penuh untuk Admin** — Admin meracik undangan custom tanpa batasan paket: layout dari nol, override hasil editan customer, dan menyimpan layout sebagai template baru ke perpustakaan.
  - **Kelola Perpustakaan Komponen (dari Database)** — Admin menambah, mengubah, menonaktifkan, dan mengurutkan komponen/tema langsung lewat data di database tanpa deploy, termasuk mengatur skema properti dan default gaya.
  - **Tulis Kata & Doa** — Menyusun kalimat undangan dan ucapan dengan pilihan contoh siap pakai.
- **Kelola Daftar Tamu** [high] — Menyimpan dan merapikan data tamu (Nama, No HP, Grup) supaya siap dikirimi undangan. Untuk paket Basic, customer mengunggah data tamu sendiri dan admin membantu mengolah/merapikannya.
  - **Tambah Tamu** — Memasukkan nama, nomor HP, dan grup tamu satu per satu.
  - **Impor Massal** — Memasukkan banyak tamu sekaligus dari daftar yang sudah ada; pada paket Basic customer mengunggah data lengkap (Nama, No HP, Grup) lalu admin mengolahnya.
  - **Atur Grup** — Mengelompokkan tamu dengan grup bebas isian manual (mis. "Keluarga Pria", "Keluarga Wanita", "Teman Kerja", "Teman Kuliah").
  - **Cari & Ubah Tamu** — Menemukan dan memperbarui data tamu dengan cepat.

### Fase 3 — Kirim & Kelola

- **Kirim Undangan** [high] — Mengirim undangan ke tamu lewat WhatsApp tanpa mengetik satu per satu.
  - **Blast ke Tamu** — Mengirim undangan ke tamu sesuai kuota paket yang dipilih.
  - **Sisa Kuota** — Melihat berapa kiriman yang sudah terpakai dan yang masih tersisa.
  - **Status Terkirim** — Memantau undangan mana yang sudah sampai ke tamu.
  - **Bagikan Link** — Menyalin **1 link undangan umum** untuk disebar manual pada paket Basic.
  - **Link Personal per Tamu** — Setiap tamu pada paket Assisted/Premium mendapat link unik yang hanya bisa dibuka untuk dirinya dan menampilkan namanya; link dapat dibuka berulang kali oleh tamu tersebut.
- **Akun & Riwayat** [medium] — Menyimpan akun dan semua undangan yang pernah dibuat dalam satu tempat.
  - **Daftar & Masuk** — Membuat akun dan masuk untuk mengelola undangan.
  - **Riwayat Pesanan** — Melihat semua undangan yang pernah dibuat beserta statusnya.
  - **Kelola Undangan** — Membuka kembali dan memperbarui undangan yang masih aktif.

### Fase 4 — Ajak & Beri Nilai

- **Rekomendasi & Ulasan** [low] — Membagikan pengalaman supaya teman ikut memakai dan dapat nilai tambah.
  - **Bagikan Contoh** — Membagikan link contoh undangan ke teman lewat WhatsApp.
  - **Kode Rekomendasi** — Memakai kode dari teman atau membagikan kode sendiri.
  - **Tulis Ulasan** — Memberi penilaian setelah undangan selesai dibuat.

---

## 4. User Flow

### Alur Utama (Pelanggan Baru)

1. **Melihat contoh** — Pengunjung membuka galeri contoh undangan, mencoba mengetik nama tamu, dan menjelajah tema (Fase 1).
2. **Pilih paket & add-on (via admin)** — Pengunjung membandingkan Basic / Assisted / Premium, lalu menghubungi admin untuk memilih paket dan add-on. Admin mencatat pesanan dan mengirim rincian biaya (Fase 2).
3. **Bayar & konfirmasi manual** — Customer melakukan pembayaran di luar sistem (mis. transfer), mengirim bukti ke admin, lalu admin memverifikasi dan menandai pesanan lunas/aktif. Belum ada payment gateway (Fase 2).
4. **Buat undangan** — Setelah pesanan aktif, pengguna mengisi data acara, mengunggah foto (Assisted+), mengatur countdown (Premium), menyusun tampilan lewat **editor drag & drop no-code berbasis komponen** (tambah/hapus komponen, seret untuk mengurutkan, atur penulisan & tipografi, pilih konsep warna, pratinjau langsung), dan menulis kata & doa (Fase 2). Untuk paket Premium/add-on kustomisasi, admin dapat menyusun atau menimpa layout undangan dengan kebebasan penuh.
5. **Isi daftar tamu** — Customer mengunggah data tamu (Nama, No HP, Grup) baik satu per satu maupun impor massal, lalu mengatur grup serta mencari/mengubah data. Pada paket Basic, customer mengunggah sendiri dan admin mengolah/merapikan data (Fase 2).
6. **Kirim undangan** —
   - **Basic:** customer menyalin **1 link undangan umum** dan menyebarkannya manual; tidak ada blast otomatis.
   - **Assisted / Premium:** sistem membuat **1 link unik per tamu** (hanya bisa dibuka tamu tersebut, berisi namanya), lalu customer menekan tombol blast WhatsApp sesuai kuota; memantau sisa kuota dan status terkirim (Fase 3).
7. **Kelola & pantau** — Melihat riwayat pesanan dan membuka kembali undangan aktif kapan saja (Fase 3).
8. **Bagikan & ulas** — Membagikan contoh, memakai/menyebar kode rekomendasi, dan menulis ulasan (Fase 4).

### Alur Tamu (Penerima Undangan)

1. Menerima pesan WhatsApp berisi link personal (Assisted/Premium) atau link umum dari pelanggan (Basic).
2. Membuka link undangan.
3. **Basic:** melihat undangan umum (tidak terpersonalisasi per nama). **Assisted/Premium:** link hanya berlaku untuk dirinya dan undangan langsung tampil dengan namanya, lengkap dengan foto/countdown sesuai paket. Tamu boleh membuka link yang sama berulang kali (mis. saat mengingatkan anggota keluarga) tanpa link menjadi tidak valid.
4. (Opsional) Menyampaikan konfirmasi kehadiran ke pelanggan di luar sistem.

---

## 5. Architecture

Sistem terdiri dari **Frontend**, **Backend**, **Database Supabase PostgreSQL**, dan **Supabase Storage** untuk foto/aset. Backend menangani logika paket, kuota blast, dan integrasi pengiriman WhatsApp. Struktur kode memakai **clean architecture**: lapisan UI → domain/use case → repository data → infrastruktur, sehingga aturan bisnis tidak bergantung pada framework maupun Supabase secara langsung.

```mermaid
sequenceDiagram
    autonumber
    actor P as Pelanggan
    actor A as Admin
    participant FE as Frontend
    participant BE as Backend (API)
    participant DB as Supabase PostgreSQL
    participant ST as Supabase Storage
    participant WA as Layanan WhatsApp (WA Blast)

    P->>FE: Lihat contoh undangan & jelajah tema
    FE-->>P: Pratinjau + coba nama tamu (tanpa login)
    P->>A: Hubungi admin, pilih paket + add-on
    A->>BE: Buat pesanan (paket, add-on)
    BE->>DB: Simpan pesanan (status: menunggu bayar)
    P->>A: Bayar manual (transfer) + kirim bukti
    A->>BE: Verifikasi pembayaran
    BE->>DB: Perbarui status pesanan (lunas) & kuota blast
    P->>FE: Isi data acara, foto, countdown, kata & doa
    FE->>ST: Unggah foto/aset undangan (Supabase Storage)
    ST-->>FE: Path aset + URL publik
    FE->>BE: Simpan data undangan
    P->>FE: Editor drag & drop no-code (susun blok, atur gaya, pratinjau)
    FE->>BE: Ambil perpustakaan komponen & tema (dari database)
    A->>BE: Kelola perpustakaan komponen/tema (CRUD tanpa deploy)
    BE->>DB: Simpan komponen, skema properti, dan urutan tampil
    FE->>BE: Simpan konfigurasi layout (draft/publish)
    BE->>DB: Simpan undangan + tema + layout
    P->>FE: Impor daftar tamu (nama, no HP, grup)
    FE->>BE: Kirim daftar tamu
    BE->>DB: Simpan tamu per undangan
    A->>BE: (Basic) Olah/rapikan data tamu yang diunggah customer
    BE->>DB: Perbarui data & grup tamu
    BE->>DB: (Assisted/Premium) Buat link unik per tamu + nama tamu
    P->>FE: Tekan "Blast ke Tamu" (Assisted/Premium)
    FE->>BE: Minta kirim undangan (batas kuota, link personal per tamu)
    BE->>DB: Cek sisa kuota & tandai terpakai
    BE->>WA: Kirim undangan ke tiap nomor tamu
    WA-->>BE: Status terkirim
    BE->>DB: Simpan status pengiriman
    FE-->>P: Tampilkan sisa kuota & status terkirim
```

### Penjelasan Singkat

- **Admin** — Titik masuk pemesanan pada tahap awal: menerima konsultasi customer, mencatat pesanan, memverifikasi pembayaran manual, dan mengolah/merapikan data tamu yang diunggah customer pada paket Basic. Tidak ada payment gateway.
- **Frontend** — Menampilkan galeri contoh, form pembuatan undangan, **editor drag & drop no-code berbasis komponen** (perpustakaan komponen + kanvas + panel properti teks/warna + pratinjau langsung, tanpa input kode), daftar tamu, dan dashboard pelanggan. Daftar komponen, tema, dan skema properti diambil dari **database** (`LAYOUT_COMPONENTS`), bukan di-hard-code, sehingga admin bisa menambah/mengubah komponen tanpa deploy; frontend merender tiap komponen berdasarkan `kode` yang dikenalnya. Editor yang sama dipakai admin dengan kebebasan penuh (tanpa batas paket, bisa menyimpan template baru). Juga melayani halaman publik undangan: **1 link umum** untuk paket Basic dan **link unik per tamu** untuk Assisted/Premium yang boleh dibuka berulang kali oleh tamu pemilik link.
- **Backend** — Mengatur validasi paket, pembentukan link undangan (umum vs per-tamu), perhitungan kuota blast (+ add-on kelipatan 100), proses pesanan dengan status pembayaran yang diubah admin, pemanggilan layanan WhatsApp, serta penyediaan data **perpustakaan komponen/tema dari database** untuk editor (termasuk CRUD komponen oleh admin).
- **Database (Supabase PostgreSQL)** — Menyimpan akun & role admin, pesanan, undangan, **perpustakaan komponen/tema editor**, daftar tamu, kuota blast, dan status pengiriman. Aksesnya lewat lapisan repository; **Row Level Security** membatasi data per pengguna/pemilik undangan, dan indeks wajib dipasang pada kolom pencarian (slug undangan, token link tamu, undangan_id).
- **Supabase Storage** — Menyimpan foto undangan, gambar galeri, dan aset tema. Bucket privat untuk unggahan customer (diakses via URL bertanda tangan), aset publik untuk contoh/tema; gambar disajikan lewat CDN Supabase dengan ukuran responsif agar halaman undangan tetap ringan. Yang disimpan di database hanya **path** aset, bukan file biner.
- **Kualitas kode & performa (lintas lapisan)** — Struktur **clean architecture** (UI → domain → repository → infrastruktur) membuat aturan bisnis (paket, kuota, model link, schema komponen) teruji dan tidak terduplikasi. Halaman publik undangan **di-cache/di-render di server** dan tidak memuat bundle editor; editor no-code dimuat hanya di area admin/customer. Lint, type-check, dan test domain dijalankan di CI untuk menahan **code smells** sejak awal.

---

## 6. Database Schema

Berikut tabel utama beserta field penting pada **Supabase PostgreSQL**. Semua tabel saling terhubung untuk mendukung paket, undangan, dan kuota blast. File/foto tidak disimpan di database, melainkan di **Supabase Storage** (database hanya menyimpan path).

```mermaid
erDiagram
    USERS ||--o{ ORDERS : membuat
    USERS ||--o{ INVITATIONS : memiliki
    PACKAGES ||--o{ ORDERS : dipilih_pada
    ORDERS ||--|| INVITATIONS : menghasilkan
    ORDERS ||--o{ ORDER_ADDONS : memiliki
    INVITATIONS ||--o{ GUESTS : berisi
    INVITATIONS ||--o{ BLAST_LOGS : mencatat
    GUESTS ||--o{ BLAST_LOGS : menerima
    LAYOUT_COMPONENTS ||--o{ INVITATIONS : dipakai_pada

    USERS {
        uuid id PK
        string nama
        string email
        string no_hp
        string kata_sandi_hash
        string role "customer/admin"
        timestamp dibuat_pada
    }

    PACKAGES {
        uuid id PK
        string nama_paket "Basic/Assisted/Premium"
        string jenis_undangan "statik/web_foto/custom"
        string kategori "kategori template undangan"
        int kuota_blast "0/100/200"
        boolean fitur_foto
        boolean fitur_countdown
        boolean fitur_media_lanjutan "video/motion"
        numeric harga
    }

    ORDERS {
        uuid id PK
        uuid user_id FK
        uuid paket_id FK
        string status "menunggu_bayar/menunggu_verifikasi/lunas/diproses/selesai"
        int kuota_blast_total "kuota paket + addon"
        numeric total_harga
        uuid diverifikasi_oleh FK "admin"
        timestamp diverifikasi_pada
        timestamp dibuat_pada
    }

    ORDER_ADDONS {
        uuid id PK
        uuid order_id FK
        string jenis "tambah_kuota_blast/kustomisasi_undangan"
        int jumlah_blast "kelipatan 100, bila add-on blast"
        string catatan_kustomisasi
        numeric harga
    }

    INVITATIONS {
        uuid id PK
        uuid user_id FK
        uuid order_id FK
        string slug "link umum (Basic) / dasar link per tamu"
        string model_link "umum/per_tamu"
        string tema
        string nama_acara
        date tanggal_acara
        time waktu_acara
        string lokasi
        text kata_undangan
        boolean countdown_aktif
        string foto_path "path aset di Supabase Storage (bukan biner)"
        jsonb layout_json "susunan komponen: urutan, properti, dan gaya"
        jsonb warna_palette "palet warna: utama, sekunder, latar, tombol"
        string layout_status "draft/publish"
        uuid diedit_oleh FK "admin yang override layout (opsional)"
        string status "draft/aktif/arsip"
        timestamp dibuat_pada
    }

    LAYOUT_COMPONENTS {
        uuid id PK
        string kode "cover/mempelai/countdown/galeri/rsvp/..."
        string nama
        string kategori "komponen/theme"
        boolean media_lanjutan "video/motion, khusus premium"
        jsonb properti_default "teks, warna, font, jarak default"
        jsonb skema_properti "daftar properti yang bisa diubah"
        jsonb layout_template "susunan awal komponen (untuk kategori theme)"
        boolean tersedia_untuk_customer "false = hanya admin"
        int urutan "urutan tampil di perpustakaan"
        boolean aktif "nonaktif = disembunyikan tanpa hapus data"
        int versi "versi skema properti"
        uuid dibuat_oleh FK "admin"
        timestamp dibuat_pada
        timestamp diperbarui_pada
    }

    GUESTS {
        uuid id PK
        uuid undangan_id FK
        string nama_tamu
        string no_hp
        string grup "grup bebas, mis. Keluarga Pria/Teman Kerja"
        string token_link "link unik per tamu (Assisted/Premium)"
        timestamp dibuka_pada "waktu buka terakhir link tamu"
        int jumlah_dibuka "link boleh dibuka berulang kali"
        timestamp dibuka_pertama_pada
        string status_kirim "belum/terkirim/gagal"
        timestamp dibuat_pada
    }

    BLAST_LOGS {
        uuid id PK
        uuid undangan_id FK
        uuid tamu_id FK
        string status "terkirim/gagal"
        timestamp dikirim_pada
    }
```

### Keterangan Tabel

- **USERS** — Menyimpan akun pelanggan dan admin (lewat `role`), untuk masuk, riwayat undangan, serta operasi admin.
- **PACKAGES** — Daftar paket tetap (Basic, Assisted, Premium) beserta jenis undangan, kategori/template, kuota blast bawaan, dan fitur (foto, countdown, media lanjutan).
- **ORDERS** — Pesanan yang dicatat admin: paket yang dipilih, total kuota blast, status pembayaran manual, dan admin yang memverifikasi.
- **ORDER_ADDONS** — Add-on yang dibeli: tambahan kuota blast (kelipatan 100) atau kustomisasi undangan (terutama untuk Basic).
- **INVITATIONS** — Undangan yang dibuat: link (slug), model link (`umum` untuk Basic, `per_tamu` untuk Assisted/Premium), tema, data acara, kata undangan, dan status. `layout_json` menyimpan susunan **komponen** hasil **editor drag & drop no-code** (urutan, properti, gaya per komponen), `warna_palette` menyimpan konsep warna undangan, dan `layout_status` (`draft`/`publish`) agar perubahan bisa disimpan dulu sebelum tampil ke tamu. `diedit_oleh` menandai admin yang melakukan override layout.
- **LAYOUT_COMPONENTS** — Perpustakaan **komponen & tema** untuk editor, **dikelola sepenuhnya dari database** (admin bisa menambah/mengubah/menonaktifkan lewat panel admin tanpa deploy). Berisi kode komponen, kategori (`komponen`/`theme`), default properti, dan skema properti yang boleh diubah customer (teks, font, warna, jarak). `layout_template` menyimpan susunan awal untuk tema, `urutan` mengatur urutan tampil, `aktif` menyembunyikan komponen tanpa menghapus data, `versi` menjaga kompatibilitas skema properti, dan `dibuat_oleh` menandai admin pembuat. `media_lanjutan` menandai komponen video/motion yang hanya untuk Premium, `tersedia_untuk_customer` menandai komponen yang hanya boleh dipakai admin (mis. komponen eksklusif custom). Frontend merender komponen berdasarkan `kode`; kode yang belum dikenal ditandai nonaktif agar halaman undangan tidak rusak.
- **GUESTS** — Daftar tamu per undangan: nama, nomor HP, grup (bebas isian), token link unik per tamu, dan status pengiriman. `dibuka_pada` menyimpan waktu buka terakhir, `dibuka_pertama_pada` waktu buka pertama, dan `jumlah_dibuka` menghitung berapa kali link dibuka — link bersifat **boleh dibuka berulang kali** oleh tamu yang sama, tidak ada penandaan sekali pakai.
- **BLAST_LOGS** — Catatan setiap pengiriman WhatsApp untuk memantau status terkirim dan pemakaian kuota.

- **Teknologi data & file** — Supabase PostgreSQL sebagai database (via lapisan repository, RLS aktif) dan Supabase Storage untuk foto/aset; hanya **path** aset yang disimpan di tabel `INVITATIONS` (`foto_path`) dan komponen galeri, sementara file fisik berada di bucket Storage.

### Storage (Supabase)

- **Bucket `invitation-assets`** — foto undangan & galeri customer. Privat, diakses lewat URL bertanda tangan berumur pendek; dibatasi per folder `invitations/{invitation_id}/`.
- **Bucket `public-templates`** — aset contoh undangan, tema, dan komponen publik (boleh dibaca anonim, karena memang tampil di galeri).
- **Aturan** — unggahan divalidasi tipe (gambar) dan ukuran maksimum, kompresi/resize saat unggah agar halaman tamu tetap cepat, dan file yatim dibersihkan berkala. Yang disimpan di database hanya path/URL relatif, tidak pernah file biner.

### Status Pesanan (Manual)

`menunggu_bayar` → customer belum membayar; `menunggu_verifikasi` → bukti pembayaran sudah dikirim, menunggu cek admin; `lunas` → admin sudah memverifikasi dan kuota blast aktif; `diproses` → undangan sedang dikerjakan/diisi; `selesai` → undangan selesai dan aktif.

---

## 7. Tech Stack

Teknologi yang sudah ditentukan dan **dikunci**:

- **Database:** **Supabase PostgreSQL** (dengan Row Level Security, migrasi terkelola, akses lewat lapisan repository)
- **Object Storage:** **Supabase Storage** (foto undangan, galeri, aset tema; bucket privat + URL bertanda tangan untuk unggahan customer)

Pilihan teknologi di luar Supabase (frontend, backend, dan deployment) tidak ditetapkan dalam dokumen ini.

**Standar engineering yang dikunci:**

- **Clean architecture** — batas lapisan jelas (UI/presentasi → domain/use case → repository/Supabase → infrastruktur WA & Storage); logika bisnis tidak bergantung pada framework maupun Supabase dan dapat diuji terpisah.
- **Clean code, minim code smells** — tipe data ketat, penamaan konsisten, fungsi kecil satu tanggung jawab, tanpa duplikasi logika, tanpa kode mati/tipe longgar/magic value, error ditangani eksplisit.
- **Performa sebagai anggaran** — halaman publik undangan ringan, ter-render server & ter-cache, gambar lewat CDN Supabase; bundle editor tidak ikut ke halaman tamu.
- **Gerbang kualitas** — lint, format, type-check, unit test domain, dan test integrasi alur utama dijalankan otomatis sebelum merge.
