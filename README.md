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
- 🔒 Offline-first: data hanya tersimpan di server lokal (SQLite)

## 🛠️ Teknologi

- [Express 5](https://expressjs.com)
- `node:sqlite` bawaan Node.js (tanpa dependensi native)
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
| `MY_POCKET_DB` | Lokasi file database | `data/my_pocket_stable.db` |
| `MY_POCKET_DATA_DIR` | Folder data | `data/` |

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
├── db.js            # Skema SQLite (kompatibel dengan aplikasi Flutter)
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
cascade.

Backup diekspor sebagai JSON versi `1` (`rekap-mypocket-YYYY-MM-DD.json`) dan
bisa diimpor kembali, termasuk dari/ke aplikasi Flutter.
