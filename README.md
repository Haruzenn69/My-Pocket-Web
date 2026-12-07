# 💰 My Pocket (Web)

Versi web dari aplikasi Flutter **My Pocket** — pencatatan keuangan personal per
periode. Dibangun ulang dengan **Express.js** dan antarmuka web tanpa framework,
dengan tampilan kawaii pastel yang sama.

## ✨ Fitur

- 📒 Rekap per periode (nama, rentang tanggal, total pemasukan)
- 💸 Pencatatan pengeluaran (nama, nominal, tanggal)
- 📊 Ringkasan sisa uang, progress bar, dan pengeluaran terbesar
- ✏️ Edit rekap aktif dan top-up pemasukan
- 🔁 Carry-over otomatis ke rekap baru, rekap lama diarsipkan
- 📄 Ekspor PDF rapi (4 kartu ringkasan + tabel)
- 💾 Backup & restore JSON dengan pilihan **Lewati / Gabungkan / Ganti**
- 🎨 Mode terang/gelap/sistem + pilihan warna aksen
- 🌸 Latar dekoratif kawaii dan format Rupiah/tanggal Indonesia
- 🔒 Data tersimpan di SQLite lokal atau PostgreSQL (mis. Supabase)

## 🛠️ Teknologi

- [Express 5](https://expressjs.com)
- SQLite via `node:sqlite` (lokal) atau PostgreSQL via `pg` (Supabase/Railway)
- PDFKit untuk ekspor PDF
- HTML, CSS, dan JavaScript murni untuk antarmuka

## 📋 Prasyarat

- Node.js **24+** (direkomendasikan 24/26)

## 🚀 Menjalankan

```bash
npm install
npm start
```

Buka <http://localhost:3000>.

Mode pengembangan dengan auto-reload:

```bash
npm run dev
```

Variabel lingkungan opsional:

| Variabel | Arti | Default |
| --- | --- | --- |
| `PORT` | Port server | `3000` |
| `DATABASE_URL` | Connection string PostgreSQL/Supabase | _(kosong)_ |
| `MY_POCKET_DB` | Lokasi file SQLite (bila tanpa `DATABASE_URL`) | `data/my_pocket_stable.db` |
| `MY_POCKET_DATA_DIR` | Folder data SQLite | `data/` |
| `PG_POOL_MAX` | Ukuran pool koneksi PostgreSQL | `5` |

### Memakai Supabase / PostgreSQL

Set `DATABASE_URL` ke connection string dari dashboard Supabase (gunakan
**Connection Pooler**, port `6543`, agar aman di Railway):

```bash
DATABASE_URL="postgresql://postgres.xxxx:PASSWORD@aws-0-region.pooler.supabase.com:6543/postgres"
```

Skema tabel (`budgets`, `expenses`) dibuat otomatis saat server pertama kali
jalan. Untuk SSL, koneksi memakai `ssl` kecuali URL berisi `sslmode=disable`.
Tanpa `DATABASE_URL`, aplikasi tetap memakai SQLite lokal sehingga pengembangan
dan test tidak butuh database eksternal.

### Deploy ke Railway

1. Push repo ini ke GitHub, lalu buat project baru di Railway dari repo tersebut.
2. Di tab **Variables**, set `DATABASE_URL` ke connection string Supabase (Connection
   Pooler, port `6543`). Tanpa ini, data tersimpan di filesystem ephemeral
   Railway dan hilang setiap redeploy.
3. Railway otomatis mendeteksi `engines.node` (>=24) dan menjalankan `npm start`.
   File `.node-version` dan `railway.json` sudah disertakan untuk memastikan
   versi Node dan healthcheck `/api/health`.
4. Cek log: harus muncul `Database (postgres): ...` dan `My Pocket Web berjalan`.
   Jika muncul `ECONNREFUSED` / SSL error, periksa kembali `DATABASE_URL`
   (user, password, host pooler, port `6543`).

> Catatan: dependency `@supabase/supabase-js` tidak diperlukan untuk koneksi
> database. Aplikasi memakai `pg` langsung ke Postgres Supabase. Tambahkan
> `@supabase/supabase-js` hanya jika Anda ingin memakai fitur Supabase lain
> (Auth/Storage/Realtime).

## 🧪 Pengujian

```bash
npm test
```

Suite mencakup carry-over, arsip read-only, CRUD pengeluaran, backup/restore,
serta strategi konflik impor.

## 🗂️ Struktur Proyek

```text
server.js            # Express app + REST API
src/
├── db.js            # Adapter SQLite + PostgreSQL (Supabase)
├── repository.js    # Logika rekap, pengeluaran, backup, konflik
├── pdf.js           # Generator laporan PDF
├── dates.js         # Format tanggal & Rupiah (id_ID)
└── errors.js
public/
├── index.html
├── styles.css       # Tema kawaii, terang/gelap, aksen
├── app.js           # SPA dashboard + detail
└── icon.svg
test/
└── repository.test.js
data/                # Database SQLite (dibuat otomatis, di-gitignore)
```

## 🔌 REST API

| Method | Endpoint | Keterangan |
| --- | --- | --- |
| GET | `/api/budgets` | Daftar rekap + total pengeluaran |
| POST | `/api/budgets` | Buat rekap (carry-over otomatis) |
| GET | `/api/budgets/:id` | Detail rekap, pengeluaran, ringkasan |
| PUT | `/api/budgets/:id` | Edit rekap aktif |
| DELETE | `/api/budgets/:id` | Hapus rekap + pengeluarannya |
| POST | `/api/budgets/:id/income` | Tambah pemasukan |
| GET | `/api/budgets/:id/expenses` | Daftar pengeluaran |
| POST | `/api/budgets/:id/expenses` | Tambah pengeluaran |
| DELETE | `/api/expenses/:id` | Hapus pengeluaran |
| GET | `/api/budgets/:id/pdf` | Unduh laporan PDF |
| GET | `/api/backup` | Unduh backup JSON |
| POST | `/api/backup/inspect` | Periksa bentrok sebelum impor |
| POST | `/api/backup/import` | Impor backup |

## 💾 Data

Nominal disimpan sebagai **bilangan bulat Rupiah** agar perhitungan sisa dan
carry-over tidak bergeser karena pembulatan floating-point. Skema database sama
dengan aplikasi Flutter (v4): tabel `budgets` dan `expenses` dengan foreign key
cascade. Skema yang sama dipakai baik di SQLite maupun PostgreSQL; tabel Postgres
dibuat otomatis oleh `src/db.js`.

Backup diekspor sebagai JSON versi `1` (`rekap-mypocket-YYYY-MM-DD.json`) dan
bisa diimpor kembali, termasuk dari/ke aplikasi Flutter.
