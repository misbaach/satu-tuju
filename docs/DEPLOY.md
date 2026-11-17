# Deploy production Rp 0 (Satutuju)

Panduan ini membawa aplikasi dari laptop ke internet dengan biaya Rp 0:

| Bagian | Layanan | Catatan |
|---|---|---|
| Kode | GitHub (repo **privat**) | Netlify mengambil kode dari sini |
| Database, login, file | Supabase Free | 500 MB DB, 1 GB file, 5 GB transfer/bulan, dijeda bila sepi 1 minggu |
| Hosting aplikasi | Netlify Free | 300 kredit/bulan, berhenti sampai bulan depan bila habis |
| Email login/reset | Brevo Free (SMTP) | 300 email/hari |
| Backup & cegah jeda | GitHub Actions | Sudah disiapkan di `.github/workflows/` |
| Pantau situs mati | UptimeRobot Free | Email saat situs tidak bisa dibuka |
| Laporan error | Sentry Developer (gratis) | 5.000 error/bulan, email saat ada error baru |

Urutan langkah **penting**: Supabase harus siap (termasuk katalog paket & tema) sebelum
Netlify build pertama, karena halaman paket dan contoh dibuat saat build dari data Supabase.

Isi di bawah memakai contoh nama situs `satutuju`, sehingga alamatnya
`https://satutuju.netlify.app`. Ganti di semua langkah bila nama itu sudah dipakai orang.

---

## Langkah 0 — Persiapan (±10 menit)

1. Buat akun (pakai satu email yang sama supaya mudah):
   - GitHub: https://github.com/signup
   - Supabase: https://supabase.com/dashboard (masuk dengan akun GitHub)
   - Netlify: https://app.netlify.com/signup (masuk dengan akun GitHub)
   - Brevo: https://www.brevo.com
2. Siapkan **password manager** atau catatan aman. Kamu akan menyimpan:
   password database Supabase, `BACKUP_PASSPHRASE`, dan SMTP key Brevo.
3. Pastikan di laptop: `pnpm check` lulus dan `pnpm build` berhasil.

---

## Langkah 1 — Simpan kode ke GitHub (±10 menit)

1. Di GitHub klik **New repository**:
   - Nama: `satutuju`
   - **Private** (wajib: backup database tersimpan sebagai artifact di repo ini)
   - Jangan centang README/.gitignore/license (repo harus kosong)
2. Di terminal, dari folder proyek:

   ```bash
   git add -A
   git status            # pastikan tidak ada .env.local / file rahasia di daftar
   git commit -m "Satutuju: versi pertama untuk production"
   git branch -M main
   git remote add origin https://github.com/<username>/satutuju.git
   git push -u origin main
   ```

3. Buka tab **Actions** di repo. Workflow `CI` langsung berjalan, termasuk semua tes e2e
   (setiap spek membuat datanya sendiri). Hasil CI tidak menghalangi deploy Netlify.

---

## Langkah 2 — Proyek Supabase production (±20 menit)

### 2.1 Buat proyek

1. https://supabase.com/dashboard → **New project**.
2. Isi:
   - Name: `satutuju`
   - Database password: klik **Generate**, lalu **simpan** di password manager.
   - Region: **East US (Ohio)**.
     Alasan: di Netlify Free, kode server berjalan di Ohio dan region tidak bisa diganti.
     Database di dekatnya membuat halaman admin/customer jauh lebih cepat (setiap halaman
     melakukan beberapa query). Foto di Storage tetap dikirim lewat CDN.
     Region **tidak bisa diubah** setelah proyek dibuat; pindah region nanti berarti
     memindahkan data memakai backup (Langkah 6 menyiapkan itu).
   - Plan: Free.
3. Tunggu sampai status proyek **Healthy** (±2 menit).
4. Catat **Project ref**: bagian `xxxx` dari `https://xxxx.supabase.co`
   (juga ada di Project Settings → General).

### 2.2 Pasang struktur database (migrasi)

Di terminal, dari folder proyek:

```bash
pnpm exec supabase login                               # membuka browser, izinkan
pnpm exec supabase link --project-ref <project-ref>    # masukkan password database
pnpm exec supabase db push --dry-run --remote          # lihat daftar migrasi
pnpm exec supabase db push --remote                    # jalankan (jawab y saat ditanya)
```

> `supabase/seed.sql` sengaja kosong (tidak ada akun atau data demo), jadi `--include-seed`
> tidak diperlukan.

### 2.3 Katalog paket & tema

Tidak ada langkah manual: paket (Basic, Medium, Pro) dan tema **Safir** ikut terpasang
lewat migrasi di Langkah 2.2. Cek di SQL Editor:
`select code, price_idr from public.packages where is_active;` → 5 baris, dan
`select code from public.library_items where kind = 'theme';` → `safir`.
Tema baru ditambahkan lewat migrasi berikutnya.

Harga bisa diubah kapan saja, misalnya:
`update public.packages set price_idr = 125000 where code = 'basic';`

### 2.4 Pengaturan Auth

Dashboard → **Authentication**:

1. **URL Configuration**
   - Site URL: `https://satutuju.netlify.app`
   - Redirect URLs → Add URL: `https://satutuju.netlify.app/auth/callback**`
     (tanda `**` perlu, karena link reset password membawa `?next=...`).
2. **Auth Hooks** (menu Hooks) → **Add hook** → *Customize Access Token (JWT) Claims*:
   - Type: Postgres
   - Schema: `public`, Function: `custom_access_token_hook`
   - Simpan. Tanpa ini, akun admin tidak dikenali sebagai admin.
3. **Sign In / Providers → Email**:
   - Enable Email provider: aktif
   - Confirm email: **nonaktif** dulu (sama dengan versi lokal; bisa diaktifkan setelah
     Brevo berjalan baik)
   - Minimum password length: `8`
4. Google login: biarkan nonaktif (`AUTH_GOOGLE_ENABLED=false`). Bisa ditambah nanti.

### 2.5 Ambil kunci API

Project Settings → **API Keys**:
- **Publishable key** (`sb_publishable_...`): dipakai di Netlify dan GitHub Actions.
- Secret key: **tidak dipakai** aplikasi ini. Jangan disalin ke mana pun.

Project URL: `https://<project-ref>.supabase.co`.

---

## Langkah 3 — Email lewat Brevo (±15 menit)

Bawaan Supabase hanya mengirim beberapa email per jam, jadi reset password perlu SMTP.

1. Brevo → **Senders, Domains & Dedicated IPs** → **Senders** → **Add a sender**:
   nama `Satutuju`, email yang kamu pakai (misalnya Gmail bisnis). Verifikasi lewat email.
2. Brevo → **SMTP & API** → tab **SMTP** → **Generate a new SMTP key**. Simpan key-nya.
   Catat juga **Login** SMTP (bentuknya `xxxx@smtp-brevo.com`).
3. Supabase → Authentication → **Emails** → **SMTP Settings** → Enable Custom SMTP:
   - Sender email: email yang diverifikasi di Brevo
   - Sender name: `Satutuju`
   - Host: `smtp-relay.brevo.com`
   - Port: `587`
   - Username: Login SMTP Brevo
   - Password: SMTP key Brevo
4. Authentication → **Rate Limits** → email per jam: `30`.
5. (Opsional) Authentication → Emails → **Templates** → *Reset Password*: terjemahkan ke
   bahasa Indonesia.

Catatan: tanpa domain sendiri, email dari alamat Gmail/Yahoo lewat Brevo bisa masuk spam.
Setelah membeli domain, verifikasi domain di Brevo (DKIM/SPF) dan pakai `halo@domainmu`.

---

## Langkah 4 — Hosting di Netlify (±15 menit)

### 4.1 Hubungkan repo

1. https://app.netlify.com → **Add new project** → **Import an existing project** → GitHub.
2. Izinkan Netlify membaca repo `satutuju` saja (pilih *Only select repositories*).
3. Project name: `satutuju` → alamat `https://satutuju.netlify.app`.
4. Build settings terbaca dari `netlify.toml` (`pnpm build`, publish `.next`). Jangan diubah.

### 4.2 Environment variables

Sebelum klik Deploy, buka **Add environment variables** (atau setelahnya: Project
configuration → Environment variables). Isi:

| Key | Nilai |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | `https://satutuju.netlify.app` |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<project-ref>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_...` |
| `AUTH_GOOGLE_ENABLED` | `false` |
| `ADMIN_WHATSAPP_NUMBER` | nomor WA admin, format `62812xxxx` |
| `PAYMENT_ACCOUNTS` | `[{"bank":"BCA","number":"<no rekening>","holder":"<nama>"}]` |
| `SENTRY_DSN` | opsional, lihat Langkah 8 (laporan error) |

`NODE_VERSION`, `PNPM_FLAGS` sudah ada di `netlify.toml`.

### 4.3 Hemat kredit (penting di Free)

Setiap deploy production memakan **15 dari 300 kredit** per bulan; trafik dan fungsi
server juga memakan kredit. Atur:

1. Project configuration → **Build & deploy** → **Branches and deploy contexts**:
   - Production branch: `main`
   - Branch deploys: **None**
   - Deploy previews: **None** (Don't deploy pull requests)
2. Kebiasaan kerja: kerjakan perubahan di branch lain, gabungkan ke `main` hanya saat mau
   rilis. Setiap push ke `main` = 1 deploy.
3. Pantau di Team → **Usage & billing**. Bila sudah di atas ±200 kredit sebelum akhir bulan,
   tunda rilis.

### 4.4 Deploy pertama

1. Klik **Deploy**. Build ±3–5 menit. Lihat log di tab **Deploys**.
2. Bila gagal, salin 30 baris terakhir log dan cek bagian "Kalau ada masalah" di bawah.
3. Setelah sukses, buka `https://satutuju.netlify.app`.

---

## Langkah 5 — Akun admin pertama (±5 menit)

1. Buka `https://satutuju.netlify.app/daftar` dan daftar dengan email admin.
2. Supabase → SQL Editor:

   ```sql
   update public.profiles set role = 'admin' where email = 'email-admin@contoh.com';
   ```

3. Di situs: **Keluar**, lalu masuk lagi (peran admin terbaca saat login).
4. Kamu sekarang masuk ke `/admin`.

---

## Langkah 6 — Backup harian & cegah jeda (±10 menit)

Workflow-nya sudah ada: `.github/workflows/supabase-backup.yml` dan
`supabase-keepalive.yml`. Tinggal isi rahasianya.

1. Supabase → klik **Connect** (atas halaman) → tab **Connection string** →
   pilih **Session pooler** (bukan Direct: GitHub Actions tidak mendukung IPv6). Salin, lalu
   ganti `[YOUR-PASSWORD]` dengan password database.
2. Buat passphrase backup acak, misalnya di terminal:
   `node -e "console.log(require('crypto').randomBytes(24).toString('base64url'))"`
   Simpan di password manager. **Tanpa ini backup tidak bisa dibuka.**
3. GitHub repo → **Settings** → **Secrets and variables** → **Actions** →
   **New repository secret**, buat 4 secret:

   | Name | Nilai |
   |---|---|
   | `SUPABASE_DB_URL` | connection string Session pooler (dengan password) |
   | `BACKUP_PASSPHRASE` | passphrase dari poin 2 |
   | `SUPABASE_URL` | `https://<project-ref>.supabase.co` |
   | `SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_...` |

4. Tab **Actions** → **Supabase backup** → **Run workflow**. Tunggu hijau, lalu buka run
   tersebut: ada artifact `satutuju-db-<tanggal>.tar.gz.gpg`.
5. **Supabase keep-alive** → **Run workflow** → harus hijau.

Jadwal otomatis: backup setiap hari 02:00 WIB (disimpan 30 hari), keep-alive tiap 3 hari.

Yang **belum** ter-backup: file di Storage (foto, lagu, bukti transfer). Simpan juga
salinan foto dari customer di Google Drive sampai ada backup storage.

### Memulihkan backup

1. Unduh artifact dari tab Actions, lalu buka:

   ```bash
   gpg --decrypt satutuju-db-XXXX.tar.gz.gpg > backup.tar.gz   # minta passphrase
   mkdir backup && tar -xzf backup.tar.gz -C backup
   ```

2. Ke proyek Supabase **baru/kosong** (jangan menimpa proyek yang masih dipakai):

   ```bash
   psql "<connection string proyek baru>" \
     --single-transaction --variable ON_ERROR_STOP=1 \
     --file backup/roles.sql --file backup/schema.sql \
     --command 'SET session_replication_role = replica' \
     --file backup/data.sql
   ```

3. Ulangi Langkah 2.4 (pengaturan Auth) di proyek baru, lalu ganti env Netlify ke proyek
   baru dan deploy ulang.

---

## Langkah 7 — Uji coba sebelum dipakai customer (±20 menit)

Pakai HP (data seluler) dan laptop:

- [ ] Beranda, `/paket` (harga Basic Rp125.000), `/contoh` terbuka
- [ ] Daftar akun customer baru, keluar, masuk lagi
- [ ] Lupa password → email Brevo masuk → link membuka halaman reset → password berganti
- [ ] Customer pesan paket Basic → halaman pembayaran menampilkan rekening yang benar
- [ ] Admin verifikasi pembayaran → undangan muncul di admin
- [ ] Admin unggah foto/lagu di editor → publikasikan
- [ ] Customer: Daftar tamu → tulis 2 nama → Buka WhatsApp → link membuka undangan dengan nama
- [ ] Tamu kirim RSVP & ucapan → muncul di admin
- [ ] Tombol "Pesan via WhatsApp" membuka nomor admin yang benar

---

## Langkah 8 — Pantau situs (±5 menit)

1. https://uptimerobot.com → daftar → **New monitor**:
   - Type: HTTP(s), URL: `https://satutuju.netlify.app`, interval 5 menit
   - Alert: email kamu
2. **Laporan error (Sentry, gratis)**: setiap error di server dan di browser tamu/customer
   dikirim ke Sentry, yang mengelompokkannya dan mengirim email saat ada error baru.
   - https://sentry.io/signup → pilih paket **Developer** (gratis, 5.000 error/bulan).
   - **Create project** → platform **Next.js** → nama `satutuju`. Abaikan langkah pasang
     SDK: aplikasi mengirim sendiri lewat API Sentry, tanpa SDK.
   - Project Settings → **Client Keys (DSN)** → salin DSN (`https://...@o....ingest.sentry.io/...`).
   - Netlify → Environment variables → tambah `SENTRY_DSN` = DSN tadi → **Deploy** ulang.
   - Project Settings → **Security & Privacy**: nyalakan **Prevent Storing of IP Addresses**.
     Aplikasi sudah tidak mengirim IP, cookie, token link tamu, email, maupun nomor HP;
     ini lapisan kedua.
   - Error muncul di Sentry → **Issues**. Halaman 404 (link salah) bukan error dan tidak
     dilaporkan. Tag `digest` sama dengan "Kode kesalahan" yang dilihat customer.
   - Tanpa `SENTRY_DSN`, error tetap tercatat di Netlify → **Logs → Functions** (cari
     `server.request_error` atau `browser.error`), hanya tanpa email peringatan.
3. Supabase → **Reports/Usage**: cek sebulan sekali (database, storage, egress).
4. Netlify → **Usage & billing**: cek tiap minggu di bulan-bulan awal.

---

## Rutinitas rilis

```bash
git checkout -b fitur-x        # kerja di branch lain
# ... ubah kode ...
pnpm check && pnpm build
git commit -am "..."
git checkout main && git merge fitur-x
pnpm exec supabase db push --remote   # HANYA bila ada file baru di supabase/migrations
git push                       # memicu 1 deploy Netlify
```

Urutan saat ada migrasi: **db push dulu, baru git push**, supaya kode baru tidak berjalan
di atas database lama.

---

## Kapan harus upgrade

Naik ke **Supabase Pro** (paling berpengaruh) bila salah satu terjadi:
- Mulai rutin menerima order (≥ 3–5 pernikahan aktif per bulan)
- Storage > 700 MB atau egress > 4 GB/bulan
- Ada pernikahan dengan ratusan tamu di hari yang sama dengan rilis/akhir bulan

Beli **domain** sebelum promosi besar (link `satutuju.netlify.app` kurang meyakinkan).
Saat pindah domain: ganti `NEXT_PUBLIC_SITE_URL`, Site URL & Redirect URLs Supabase, dan
sender Brevo.

---

## Kalau ada masalah

| Gejala | Penyebab umum | Solusi |
|---|---|---|
| Build Netlify gagal saat `pnpm install` | versi pnpm | cek log; `packageManager` di `package.json` menentukan versi pnpm |
| Build gagal saat prerender `/paket` atau `/contoh` | env Supabase salah / migrasi belum dipasang | cek 3 env Supabase di Netlify, jalankan Langkah 2.2 |
| Login berhasil tapi langsung keluar | `NEXT_PUBLIC_SITE_URL` tidak sama dengan alamat situs | samakan, deploy ulang |
| Admin tidak bisa buka `/admin` | Auth hook belum dipasang / belum login ulang | Langkah 2.4 poin 2, lalu keluar-masuk |
| Link reset password ditolak | Redirect URL belum terdaftar | tambahkan `.../auth/callback**` |
| Email tidak masuk | SMTP salah / masuk spam | cek Brevo → Transactional → Logs |
| Situs "paused" / database tidak merespons | Supabase dijeda | Dashboard → Restore project; cek keep-alive di Actions |
| Situs mati di akhir bulan | kredit Netlify habis | tunggu bulan baru atau upgrade; kurangi deploy |

## Masalah yang sudah diketahui

- Next.js 16 di Netlify: Netlify menyatakan Cache Components dan Server Actions didukung
  penuh, tapi aplikasi ini belum pernah dideploy ke sana. Langkah 7 wajib dijalankan.
