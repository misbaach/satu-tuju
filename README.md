# Undangan Digital Kita

Website jasa undangan digital. Kebutuhan lengkap ada di [undangan-digital-kita-PRD.md](undangan-digital-kita-PRD.md).

**Stack:** Next.js (App Router) · TypeScript · Tailwind · Supabase (Postgres, Auth, Storage) · Biome · Vitest · dependency-cruiser.

## Menjalankan

Prasyarat: Node 24+, pnpm, Docker (untuk Supabase lokal).

```sh
pnpm install
pnpm db:start              # Supabase lokal; catat URL & key yang dicetak
cp .env.example .env.local # isi key dari output db:start
pnpm dev
```

| Script | Fungsi |
|---|---|
| `pnpm check` | lint + typecheck + aturan lapisan + test (sama dengan CI, tanpa build) |
| `pnpm format` | rapikan format & import otomatis |
| `pnpm test:watch` | test domain dalam mode watch |
| `pnpm db:reset` | buat ulang DB lokal dari `supabase/migrations` + `seed.sql` |
| `pnpm db:seed:test` | isi data uji realistis (idempoten, terpisah dari `seed.sql`) |
| `pnpm test:e2e` | test end-to-end Playwright (butuh `pnpm db:start`); build + start otomatis |
| `pnpm db:test` | test RLS & constraint (pgTAP) di `supabase/tests` |
| `pnpm db:types` | generate tipe TypeScript dari skema; jalankan setiap migrasi berubah |

Supabase lokal memakai port `5433x` (API `54331`, DB `54332`, Studio `54333`) agar tidak bentrok dengan proyek Supabase lain. Hindari rentang `55357–55456`: Windows memakainya sebagai excluded port range sehingga Docker tidak bisa mem-publish port tersebut.

### Auth

- Calon customer mendaftar di `/daftar` (nama, email, password, ulangi password) dan langsung masuk ke `/akun`; menu **Daftar** tersedia di header, footer, dan halaman masuk.
- Email + password lewat Supabase Auth; sesi di cookie, di-refresh oleh [src/proxy.ts](src/proxy.ts) (Next 16 mengganti `middleware` menjadi `proxy`).
- Halaman yang membaca sesi wajib membungkusnya dengan `<Suspense>` (aturan `cacheComponents`); pakai `requireProfile()` dari [src/composition/auth.ts](src/composition/auth.ts).
- **Login Google:** buat OAuth client di Google Cloud dengan redirect `<SUPABASE_URL>/auth/v1/callback`, isi client id & secret di dashboard Supabase (lokal: `supabase/.env` + `enabled = true` di `config.toml`), lalu set `AUTH_GOOGLE_ENABLED=true`.
- **Sebelum produksi:** aktifkan konfirmasi email dan pasang SMTP custom (mis. Resend) di dashboard Supabase; SMTP bawaan Supabase hanya untuk uji coba. Tambahkan `<SITE_URL>/auth/callback` ke daftar Redirect URLs.

### Halaman undangan

- `/u/<slug>` untuk link umum (Basic), `/u/<slug>/<token>` untuk link per tamu (Assisted/Premium). Link per tamu tanpa token, token salah, atau token di undangan Basic menampilkan "tidak ditemukan".
- Data undangan di-cache per slug (`'use cache'`, tag `invitation-slug:<slug>` & `invitation:<id>`); nama tamu tidak di-cache (token tidak boleh masuk cache key); jumlah buka dicatat lewat `after()` setelah respons terkirim.
- Satu-satunya JavaScript klien di halaman tamu adalah countdown. Jangan import kode editor dari `src/components/invitation`.

**Menambah komponen undangan baru:** (1) skema props di [block-schemas.ts](src/domain/invitation/block-schemas.ts), (2) renderer di `src/components/invitation/blocks/` dan daftarkan di [block-registry.tsx](src/components/invitation/block-registry.tsx) — TypeScript menolak build bila lupa, (3) baris `library_items` dengan `code` yang sama. Varian (default props berbeda) cukup baris DB baru tanpa deploy.

### Galeri contoh (Fase 1)

- `/contoh` menampilkan tema aktif dari `library_items` (kind `theme`) dengan badge fitur dan "Mulai paket X", dihitung dari isi template dan fitur paket di DB (tanpa hard-code nama paket).
- `/contoh/<kode>` memakai renderer yang sama dengan halaman tamu; `?nama=` untuk "Coba Nama Tamu".
- Tombol "Pesan tema ini via WhatsApp" muncul bila `ADMIN_WHATSAPP_NUMBER` diisi.
- Data katalog di-cache dengan tag `catalog`; revalidate tag ini setelah admin mengubah tema atau paket.

### Paket & pesanan (Fase 2a)

- `/paket` — Bandingkan Paket (publik, di-cache dengan tag `catalog`).
- `/admin/pesanan` — daftar pesanan (filter status, 20 per halaman); `/admin/pesanan/baru` — catat pesanan untuk customer yang **sudah daftar**; `/admin/pesanan/<id>` — Ringkasan Pesanan dan tombol status.
- Alur status ada di [order-status.ts](src/domain/order/order-status.ts): menunggu pembayaran → (menunggu verifikasi) → lunas → diproses → selesai. Setelah lunas hanya bisa maju.
- Total & kuota dihitung di [order-draft.ts](src/domain/order/order-draft.ts) — dipakai server dan pratinjau total di form admin. Penulisan multi-baris lewat fungsi SQL `create_order` dan `set_order_status` (atomik, tetap tunduk RLS). Verifikasi lunas otomatis membuat undangan draft milik customer.
- Pesanan dicatat admin dari konsol (`/admin/pesanan/baru`); customer tidak memesan sendiri.

### Paket Basic

- Rp125.000. Fitur: peta lokasi, countdown, simpan ke kalender (Google Calendar), musik otomatis, Instagram mempelai, RSVP, ucapan, amplop digital, galeri **9 foto**, sapa nama tamu (`?to=Nama`), masa aktif **3 bulan**.
- Kolom paket: `packages.max_photos` (batas foto galeri; editor menolak publikasi bila lebih, lihat `galleryPhotoCount`) dan `packages.active_months`.
- **Masa aktif**: `invitations.active_until` diisi trigger saat undangan dibuat dari pesanan lunas (`verified_at` + `active_months`). Setelah lewat, `/u/...` menampilkan "Masa aktif undangan sudah berakhir" dan RSVP/ucapan ditolak di database. Tanggalnya tampil di halaman undangan customer dan panel Pengerjaan admin.
- **RSVP & ucapan di link bersama**: tamu mengetik nama (terisi dari `?to=`). `submit_shared_rsvp` / `submit_shared_wish` mencatatnya ke tamu bernama sama di daftar, atau membuat tamu baru `self_registered`. Pengaman: field jebakan bot, maksimal 1.000 tamu isi-sendiri per undangan, 5 ucapan per tamu, dan opsi tinjau ucapan.
- **Satu tamu, satu undangan (diisi & dikirim customer)**: di `/akun/undangan/<id>/tamu`, undangan link bersama menampilkan "Tamu & kirim undangan". Customer menulis nama (satu per baris, sapaan opsional, nama yang sudah ada dilewati; `parseGuestNames`) atau mengunggah Excel. Lalu ia memilih kata pengantar (Formal/Islami/Nasrani/Hindu/English, bisa diedit dan disimpan) dan menekan **Buka WhatsApp** per tamu: pesan berisi link `/u/<slug>?to=<nama>` dan tamu otomatis ditandai Terkirim. Tersedia juga Salin link, Salin pesan, Hapus, dan Link umum. Tombol kirim nonaktif sebelum undangan tayang dan setelah masa aktif habis. Di service, `findForSender` mengizinkan pemilik undangan `public` untuk `addGuestNames`, `saveShareMessage`, `markInvitationsSent`, dan `deleteGuests`; undangan per tamu tetap dikelola tim.

### Pembayaran transfer

- Bukti transfer (foto/PDF) tersimpan di bucket privat `payment-proofs` (`<order_id>/<file>`); admin membukanya lewat signed URL 10 menit di `/admin/pesanan/<id>`.
- Admin klik **Verifikasi pembayaran**: `set_order_status('paid')` membuat undangan otomatis dan draf langsung diisi tema pesanan (`startFromOrderedTheme`, tidak menimpa draf yang sudah berisi). **Tolak** mengembalikan ke "Menunggu pembayaran".
- Kolom `unique_code`, `payment_proof_path`, dan `proof_submitted_at` dipertahankan untuk pesanan lama; customer tidak lagi mengunggah bukti sendiri.
- **Konsol admin:** admin masuk ke `/admin` (Ringkasan: pendapatan & pesanan bulan ini lewat `admin_overview()`, antrean "Perlu tindakan", pesanan terbaru, distribusi status). Pesanan bisa difilter per status dan dicari berdasarkan nama/email customer; detail pesanan menampilkan bukti dan nominal berdampingan, lalu link ke pesanan berikutnya yang perlu dicek.
- Payment gateway nanti cukup memanggil transisi `paid` yang sama (mis. dari webhook) — alur undangan tidak berubah.

### Undangan dikerjakan tim (managed production)

Customer **tidak** mengedit undangan dan tidak punya dashboard. Tim mencatat pesanan, mengisi data customer, menyusun undangan, lalu mempublikasikannya.

```
lunas ─► tim isi data customer (/admin/undangan/<id>) ─► tim menyusun (+ editor)
      ─► Publikasikan di editor
```

- Status di `invitations.production_status` ([production.ts](src/domain/invitation/production.ts)): `awaiting_brief → in_production → approved`. `awaiting_approval`/`revision_requested` hanya tersisa untuk data lama; alur review customer sudah dihapus.
- Trigger `guard_customer_invitation_update` menolak perubahan isi/tema/publikasi oleh non-admin; slug tetap boleh diubah pemilik. Di aplikasi, editor, daftar tamu, dan Bagikan hanya untuk admin (`canEditInvitationContent`).
- Data customer ("brief": mempelai, acara, RSVP, hadiah, cerita, daftar tamu, lagu, catatan) divalidasi di [brief.ts](src/domain/invitation/brief.ts) dan disimpan sebagai JSON lewat form **Data customer** di `/admin/undangan/<id>`. Foto/cover/opening/galeri yang sudah ada dipertahankan; unggahan foto dari admin belum tersedia.
- Di `/admin/undangan/<id>` tim bisa **Simpan data customer**, **Isi otomatis** ([apply-brief.ts](src/domain/invitation/apply-brief.ts) mengisi sampul, mempelai, acara, hitung mundur, cerita, hadiah, galeri), dan **Masukkan daftar tamu**.
- Tombol utama editor: **Publikasikan**.

### Kelola Buku Tamu (tim)

- **Navigasi tim** (`InvitationStepNav`): Data customer · Editor · **Buku tamu** (tab Semua tamu, Grup tamu) · **Kirim & pengingat** (tab Kirim undangan, Reminder & terima kasih, Template pesan) — tab dari [workspace-tabs.tsx](src/components/workspace/workspace-tabs.tsx). Halaman admin undangan punya panel pintasan "Tamu & pengiriman".
- **Daftar tamu**: toolbar Tambah · Import · Ekspor · Kirim WhatsApp; cari + chip status (Semua, Belum dikirim, Terkirim, Dibuka, Hadir, Tidak hadir) + "Filter lainnya" (grup, kategori). Mencentang tamu memunculkan bar aksi di bawah (Edit info, Hapus). HP menampilkan kartu per tamu, layar lebar tabel.

- `/dashboard/undangan/<id>/tamu` — khusus admin. Tabel tamu: centang (pilih semua per halaman), No. urut, Nama, Grup, Email, WhatsApp, Status, Jumlah, Acara, Ditambahkan; filter cari (nama/email/no HP), grup, kategori, status; 50 tamu per halaman.
- **Tambah** dan **Detail Tamu** (klik nama) memakai dialog. Detail punya tab **Informasi** (nama, email, WA, grup — pilih atau ketik grup baru, no. urut, deskripsi, kategori Regular/VIP/VVIP, Hapus), **RSVP** (Belum ada kabar / Datang / Tidak datang, acara, jumlah tamu; diisi tim untuk jawaban lewat telepon), dan **Sesi Acara** (acara yang tampil untuk tamu ini).
- **Sesi acara**: `guests.event_titles` (null = ikut grup) lalu `guest_groups.event_titles` (null = semua acara). `get_invitation_guest` mengembalikan hasilnya, dan link personal hanya menampilkan kartu acara itu ([guest-events.ts](src/domain/invitation/guest-events.ts)); pilihan RSVP per acara ikut terbatas.
- **Grup Tamu** (`/tamu/grup`): tabel `guest_groups` (nama unik per undangan, deskripsi, sesi acara) dengan donat RSVP per grup; halaman per grup (`/tamu/grup/<id>`) berisi tabel tamu grup itu, Ubah, dan Hapus. Tamu tetap merujuk grup lewat `group_name` (FK `on update cascade`, `on delete set null (group_name)`): ganti nama grup ikut ke tamunya, hapus grup membuat tamunya tanpa grup. Trigger `ensure_guest_group` membuat grup otomatis saat tamu ditambah/diimpor dengan nama grup baru.
- **Lainnya**: Edit informasi tamu (grup dan/atau kategori untuk yang dicentang), Import, Ekspor, Hapus yang dipilih.
- **Import**: file .xlsx (dibaca di browser dengan `read-excel-file/universal`, dimuat saat dipilih) atau .csv; kolom dibaca dari judul (Nomor urut, Nama, Deskripsi, Kategori, Email, Whatsapp Number, Grup — hanya Nama wajib), lalu **Tinjau** sebelum **Proses tamu**. Server mengurai ulang barisnya ([guest-import.ts](src/domain/guest/guest-import.ts)); maks 1000 baris; di halaman grup, tamu tanpa grup masuk ke grup itu. "Download contoh" membuat CSV contoh. Tempelan teks lama (`Nama, No HP, Grup`) tetap dipakai untuk daftar tamu dari data customer.
- **Ekspor** (`/tamu/ekspor`, opsional `?grup=`): CSV (BOM UTF-8, terbuka di Excel) dengan kolom import + status, jumlah, acara; sel yang diawali `=`, `+`, `-`, `@` dinetralkan.
- Nomor HP dinormalkan ke format `62…` oleh [phone-number.ts](src/domain/guest/phone-number.ts). Satu nomor hanya boleh dipakai satu tamu per undangan (mencegah blast ganda).
- **Template WhatsApp** (`/tamu/template`, dari Lainnya): template per undangan berjenis Undangan / Reminder / Terima kasih (`message_templates`, tulis hanya admin). Editor dengan pratinjau gaya WhatsApp (*tebal*, _miring_, ~coret~), sisip variabel `{{judul}}`, `{{nama}}`, `{{nama_kedua_mempelai}}`, `{{tanggal}}`, `{{jam}}`, `{{lokasi}}`, `{{link_undangan}}` (nilai dari data customer, acara utama), batas WhatsApp 512 karakter dan 10 baris ([message-template.ts](src/domain/messaging/message-template.ts), dicek juga di database). Template bawaan (Formal, Islami, Nasrani, Hindu, English, Reminder, Terima kasih) bisa disalin lalu diubah. Kirim ke tamu (Bagikan) memakai template Undangan dan mengerti variabel ini; `[nama]`/`[link-undangan]` lama tetap berlaku.
- **Atur Jadwal** (`/tamu/jadwal`, tab Reminder dan Terima kasih): untuk tamu yang konfirmasi hadir. "Pengaturan" (semua tamu atau yang dicentang): H-n sebelum / H+n sesudah acara utama, jam (zona waktu acara), dan template; "Reset" menghapus jadwal yang dicentang. Disimpan di `scheduled_messages` (satu per tamu per jenis; yang sudah terkirim tidak diubah). Status: Belum dijadwal, Terjadwal, Jatuh tempo, Terkirim. Karena WA Cloud API belum dipasang, pesan dikirim manual dengan **Kirim WA** (wa.me) yang otomatis mencatat terkirim. Nanti: cron membaca jadwal yang jatuh tempo (`scheduleDueAt`) dan mengirim lewat Cloud API, dengan template disetujui Meta.
- **Pengiriman undangan**: tombol salin per tamu (teks undangan yang sudah dipersonalisasi) dan tombol **Kirim WhatsApp** di toolbar, yang membuka tab **Kirim undangan**. Di sana pesan disusun/dipilih dari template, divalidasi harus memuat link, lalu dikirim per tamu lewat wa.me; tamu yang dikirimi tercatat `invitation_sent_at` dan berstatus **Terkirim**. "Smart WhatsApp" (dikirim server) menunggu Cloud API. Status tamu: Belum dikirim, Terkirim, Dibuka, Hadir, Tidak hadir.
- Belum ada: pengiriman WhatsApp otomatis (Cloud API) dan kuota pengingat, status persetujuan template Meta, Kirim Email (ditunda), link formulir per grup, "Acara utama" per tamu, check-in kehadiran.
- Batas waktu request: 5 detik untuk halaman publik, 15 detik untuk aksi pengguna yang login ([http.ts](src/infrastructure/http.ts)).

### Editor undangan (Fase 2c-1)

- `/dashboard/undangan/<id>/editor` — editor [Puck](https://puckeditor.com) (`@puckeditor/core` 0.23.0). Kode editor hanya ada di `src/editor/` dan dimuat lewat `next/dynamic` di area dashboard; halaman tamu tidak memuatnya (cek ukuran JS halaman `/u/...` bila menambah dependensi).
- **Atur Tampilan** ([editor-shell.tsx](src/editor/editor-shell.tsx)) memakai komposisi Puck (`<Puck>` dengan `Puck.Preview`, `Puck.Fields`, `Puck.Components`), bukan tata letak bawaannya. Kiri: tab **Tampilan** (template, ornamen, layar pembuka, menu bawah) · **Susunan** (akordeon per bagian: geser/naik-turun, duplikat, hapus, sakelar On/Off, isian bagian terbuka di dalam baris) · **Warna** · **Tipografi** (huruf, ketebalan, ukuran, kapitalisasi per peran); tombol **Simpan** dan **Publikasikan** menempel di bawah. Kanan: bar pratinjau (link, urungkan/ulangi, Bagikan), tombol perangkat Desktop/Tablet/Mobile, pratinjau berbingkai. Di HP tampil bergantian lewat tombol Atur/Pratinjau.
- Bagian yang dimatikan disimpan di `root.props.hiddenBlocks` (id bagian): isinya tetap, tamu tidak melihatnya (`InvitationView` menyaringnya), editor menampilkannya pudar berlabel "Disembunyikan". Ukuran huruf per peran: `textStyles.<peran>.scale` (0,7–1,5). Huruf yang tersedia didaftarkan di [theme.ts](src/domain/invitation/theme.ts) (`FONT_CATALOG`) dan [fonts.ts](src/components/invitation/fonts.ts).
- Perpustakaan komponen dibaca dari `library_items` (`kind = component`): `default_props` dan `props_schema` (definisi isian panel, lihat [editor-fields.ts](src/domain/editor/editor-fields.ts)). Baris dengan `code` tanpa renderer atau `props_schema` rusak dilewati dan dicatat (`editor.library_issues`).
- Hak per paket ada di [entitlements.ts](src/domain/editor/entitlements.ts): Premium atau add-on kustomisasi bisa menyusun (drag & drop); paket lain hanya mengubah isi — dicek juga di server (susunan komponen tidak boleh berubah). Komponen/foto di luar paket otomatis dibuang dari draft ([adapt-layout.ts](src/domain/editor/adapt-layout.ts)). Admin tanpa batas.
- Foto di-resize ke WebP (maks 1600 px) di browser lalu diunggah lewat server action ke bucket `invitation-media`.
- Publikasi memvalidasi draft (komponen lengkap, sesuai paket), lalu `updateTag` membuat halaman tamu langsung menampilkan versi baru. Ganti link (slug) juga meng-expire slug lama.

### Perpustakaan komponen & tema (Fase 2c-2)

- `/admin/perpustakaan` — tambah, ubah, aktif/nonaktif, urutkan komponen dan tema; edit `default_props`, `props_schema`, dan `layout_template` sebagai JSON (divalidasi, pesan di field). Menyimpan meng-expire cache katalog (tag `catalog`), jadi galeri langsung ikut berubah.
- **Varian:** beberapa baris boleh memakai `code` yang sama (mis. dua gaya `cover`). Baris pertama per kode adalah entri utama; baris berikutnya muncul di editor sebagai komponen terpisah dengan kunci `<code>~<id>`, dan disimpan kembali sebagai `<code>` ([variants.ts](src/domain/editor/variants.ts)).
- Komponen dengan `code` tanpa renderer tetap tersimpan tetapi selalu nonaktif; masalah ditampilkan di daftar dan halaman ubah. `schema_version` naik otomatis bila `props_schema` berubah. Kode tema unik (dipakai di URL galeri).
- Di editor, admin punya tombol **Simpan sebagai tema**: layout disimpan sebagai tema baru yang tersembunyi dari customer sampai diaktifkan.

**Data demo lokal** (dari `seed.sql`): tema `klasik`, `minimalis`, `senja`; `/u/contoh-basic`, `/u/contoh-premium/DemoTamuToken000000001`; akun `admin@contoh.local` dan `customer@contoh.local`, password `password123`.

### Data uji realistis

Jalankan `pnpm db:reset` lalu `pnpm db:seed:test`. Script ini memakai domain email `@data-uji.test`, dapat dijalankan berulang tanpa duplikasi, dan tidak menyentuh data demo/production. Untuk kembali ke kondisi bersih, jalankan `pnpm db:reset` lagi.

- **Akun:** `admin.uji@data-uji.test` (admin) dan `raka.pratama@data-uji.test` (customer), password `password123`.
- **Isi:** 36 customer + 1 admin; 57 pesanan (16 menunggu pembayaran, 17 menunggu verifikasi, 8 lunas, 8 diproses, 8 selesai); 24 undangan dengan 5 status produksi, draft/aktif/arsip, 7 sudah tayang, 1 tanpa tamu; 1.039 tamu; 120 grup; 40 ucapan; 72 template pesan; 81 jadwal; 719 log blast; paket/tema/komponen nonaktif untuk filter admin.
- **Contoh link publik:** `/u/bayu-lestari` dan `/u/rama-sinta`.
- Data uji ini **tidak** dimuat oleh `pnpm test:e2e`; reset DB ke seed sebelum menjalankan suite E2E agar hitungan pesanan tetap bersih.

### Database

- Migrasi di [supabase/migrations](supabase/migrations): skema inti, RLS, fungsi akses halaman publik, dan bucket Storage.
- Tamu dan undangan **tidak pernah** bisa dibaca anon langsung; halaman publik memakai fungsi `get_published_invitation`, `get_invitation_guest`, dan `record_guest_open`.
- Admin pertama dibuat manual: daftar lewat aplikasi, lalu jalankan `update public.profiles set role = 'admin' where email = '...';` di SQL editor, lalu **keluar dan masuk lagi** (role dibaca dari token login, lihat bagian Performa).
- Foto undangan ada di bucket publik `invitation-media` dengan path `<invitation_id>/<uuid>.webp`; bucket tidak bisa di-list oleh publik.

## Deploy production

Langkah lengkap (Supabase Free + Netlify Free + Brevo + backup GitHub Actions): [docs/DEPLOY.md](docs/DEPLOY.md). File terkait: `netlify.toml`, `supabase/production-catalog.sql`, `.github/workflows/supabase-backup.yml`, `.github/workflows/supabase-keepalive.yml`.

## Arsitektur

```
src/
  domain/          aturan bisnis murni (paket, kuota, model link, skema komponen)
  application/     use case + port (interface repository, MessageSender, AssetStorage)
  infrastructure/  adapter: repository Supabase, Storage, WhatsApp
  composition/     wiring adapter → use case, hanya dipanggil dari server (route/server action)
  components/      komponen UI bersama (termasuk komponen undangan per `kode`)
  editor/          editor drag & drop; hanya di-import dari area dashboard/admin
  app/             route Next.js (presentasi)
```

Arah dependensi: `domain ← application ← infrastructure ← composition ← app`. Aturan ini dicek otomatis oleh `pnpm deps` (lihat [.dependency-cruiser.cjs](.dependency-cruiser.cjs)), jadi pelanggaran membuat CI gagal.

Konvensi: identifier kode dalam bahasa Inggris, teks yang tampil ke pengguna dalam bahasa Indonesia.

## Tampilan

Aturan desain (warna, tipografi, flow) ada di [design-system/undangan-digital-kita/MASTER.md](design-system/undangan-digital-kita/MASTER.md). Ringkasnya:

- Gaya **neobrutalism ringan**: krem, garis tinta 2 px, bayangan keras kecil, satu aksi utama emas. Pakai token di [src/app/globals.css](src/app/globals.css) (`bg-paper`, `text-ink`, `bg-gold`, `shadow-hard`, …) dan utility `nb-card` / `nb-press`; tombol dari `components/ui/button-styles.ts` atau `SubmitButton`. Jangan pakai `rose-*`, `stone-*`, atau hex mentah di UI aplikasi. Komponen undangan (`src/components/invitation`) memakai warna tema masing-masing.
- Beranda, `/contoh`, dan `/paket` memakai `SiteHeader`/`SiteFooter` (`src/components/site`). Hero beranda merender cover tema pertama di galeri, bukan gambar statis.
- Ruang kerja tim (editor, tamu, bagikan) memakai `InvitationStepNav`: Data customer · Editor · Daftar tamu · Kirim ke tamu. Customer tidak punya dashboard.

## Undangan: komponen, pembukaan, musik, dan berbagi

- **Komponen** mengikuti susunan undangan pada umumnya: Sampul, Teks/Ayat, Mempelai (dengan Instagram), Hitung Mundur, Acara (bisa dipasang beberapa kali untuk Akad dan Resepsi, dengan link siaran langsung), Galeri, Cerita Cinta, Amplop Digital & Kado, RSVP, dan Ucapan & Doa.
- **RSVP dan Ucapan** hanya untuk link personal per tamu (Assisted/Premium). Editor menyembunyikannya untuk link umum, dan publikasi menolaknya. Jawaban tamu tampil di Daftar tamu. Ucapan dibatasi 5 per tamu.
- **Ornamen tema** (`root.props.decor`): `javanese` (gunungan, batik parang, melati, seksi gelap/terang) atau `floral` (hydrangea, bingkai foto lengkung). Ornamen digambar dengan CSS dan SVG buatan sendiri di [decor.css](src/components/invitation/decor.css). Menu bawah diatur dengan `navigation`. Tema contoh: **Gunungan** dan **Hydrangea**.
- **Layar "Buka Undangan"** diatur per tema (`root.props.opening`: `"gate"` atau `"none"`).
- **Musik** diunggah admin di halaman detail pesanan. File dikirim langsung dari browser ke bucket `invitation-audio` lewat URL unggah sekali pakai, maksimal 10 MB.
- **Nama tamu di link Basic**: `/u/<slug>?to=<nama>`. Nama dibaca di browser, sehingga halaman tetap statis dan ter-cache.
- **Bagikan** (`/dashboard/undangan/<id>/bagikan`): pilih template bawaan (Formal, Islami, Nasrani, Hindu, English) dengan `{{nama}}`/`{{link_undangan}}`, edit, lalu kirim per tamu lewat `wa.me`. Placeholder lama `[nama]`/`[link-undangan]` tetap didukung. Blast otomatis tersedia nanti sebagai add-on.

## Performa

- **Tanpa fallback streaming untuk data cepat.** React 19 menahan fallback `<Suspense>` (termasuk `loading.tsx`) minimal ~300 ms, walau datanya sudah siap — diukur: dashboard→daftar tamu naik dari ~160 ms ke ~470 ms. Halaman yang datanya cepat (undangan, dashboard, admin) memakai `export const instant = false` dan `await` langsung. Umpan balik saat klik diberikan **bar progres emas** (`components/app/navigation-progress.tsx`) di area admin/customer; halaman publik tidak memuatnya agar tetap ringan.
- **Editor dimuat lebih dulu.** Halaman `/admin/undangan/<id>` mengambil chunk editor (Puck) saat browser senggang (`PrefetchEditor`), sehingga membuka editor pertama kali turun dari ~4,2 s ke ~0,5–1 s.
- **Zod tidak boleh masuk ke JavaScript browser** (±30 KB terkompresi). Komponen `"use client"` hanya boleh mengimpor modul domain tanpa skema Zod, mis. `guest/guest-rsvp.ts` (bukan `guest-response.ts`) dan `messaging/share-message.ts` (skemanya di `share-message-input.ts`). Editor pengecualian: memang butuh validasi.
- **Preload editor hanya di layar ≥ 768 px dan tanpa Data Saver**, karena editor alat untuk laptop dan kuota HP tidak gratis.
- **Satu query untuk ringkasan admin.** Jumlah pesanan per status lewat `order_status_counts()` (sebelumnya 5 request).
- **Role di token login.** Custom Access Token Hook (`public.custom_access_token_hook`) menaruh `app_role` di JWT, sehingga halaman tidak perlu query `profiles` di setiap request. RLS tetap membaca `profiles` langsung. **Di proyek Supabase hosting, aktifkan hook ini** di Authentication → Hooks → Custom Access Token; tanpa itu aplikasi tetap jalan (kembali ke query `profiles`), hanya lebih lambat. Perubahan role berlaku setelah token diperbarui (keluar-masuk, atau maks. 1 jam).
- **Query paralel.** Pemeriksaan kepemilikan dan pengambilan data dijalankan bersamaan (RLS sudah membatasi data); publish = satu baca + satu tulis.
- **Ukur sendiri:** jalankan dengan `SUPABASE_TIMING_LOG=1 pnpm start` untuk melihat setiap panggilan ke Supabase (path, status, durasi) di log server.
- Untuk menilai kecepatan, pakai `pnpm build && pnpm start`, bukan `pnpm dev` (mode dev meng-compile halaman saat dibuka pertama kali dan memakai React versi development). Cache Turbopack untuk dev sudah aktif (default Next 16), jadi restart `pnpm dev` memakai hasil compile sebelumnya. Di Windows, mengecualikan folder proyek dari pemindaian real-time Windows Defender biasanya mempercepat `pnpm dev` dan build cukup banyak. Jika perubahan CSS tidak terlihat di `pnpm dev`, restart server dev.
- **Link umum (Basic) disimpan statis.** `/u/<slug>` dirender sekali, lalu disajikan dari cache (`x-nextjs-cache: HIT`, `Cache-Control: s-maxage=3600, stale-while-revalidate`) sampai undangan dipublikasikan ulang; publish dan ganti slug meng-expire salinannya (`updateTag`). Link per tamu tetap dirender per kunjungan karena setiap bukaan dicatat.
- **Middleware hanya untuk halaman terlindungi** (`/dashboard`, `/admin`, `/akun`). Halaman publik tidak membayar refresh sesi Supabase.
- **Katalog beranda satu gelombang baca.** `listHomeCatalog()` mengambil tema + paket sekali dan langsung menyiapkan hero; daftar paket customer memakai cache `catalog`.
- **Query dashboard dipangkas.** Workspace tamu memakai satu pembacaan undangan per request; halaman progres customer hanya membaca ringkasan RSVP, bukan seluruh buku tamu; halaman pesanan customer tidak lagi mengambil detail produksi terpisah.
- **Index performa** ada di [20261031001100_performance_indexes.sql](supabase/migrations/20261031001100_performance_indexes.sql): index urutan created/nama, status produksi, serta pencarian trigram untuk nama/email customer, tamu, dan slug.
- **Saat deploy:** cache Next.js harus dibagi antar instance (di Cloudflare/OpenNext: incremental cache + tag cache, mis. R2 dan D1/Durable Objects), supaya `updateTag` dari satu instance berlaku untuk semua. Jika HTML juga di-cache di CDN berdasarkan `s-maxage`, tambahkan purge URL undangan saat publish; tanpa itu tamu bisa melihat versi lama hingga 1 jam.
