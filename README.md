# Dompet Digital Kampus (Project Seleksi IT AT, Tema B)

Mahasiswa membayar di kantin memakai saldo digital. Admin mengisi saldo, pengguna mengirim saldo ke pengguna lain (mis. akun kantin), dan semua bisa melihat riwayat.

**Kasus khusus:** tombol "Bayar" bisa terkirim dua kali karena sinyal lemah, tapi saldo hanya boleh terpotong sekali. Saldo tidak boleh minus, dan transfer yang gagal di tengah harus mengembalikan saldo utuh. Solusi dan buktinya: [docs/arsitektur-draft.md](docs/arsitektur-draft.md) bagian 6, dan `backend/tests/wallet.db.test.js`.

> **Anggota kelompok: mulai dari [docs/panduan/00-mulai-di-sini.md](docs/panduan/00-mulai-di-sini.md).**

## Yang dibutuhkan

- **Cara A (Docker, disarankan):** Git, dan Docker Desktop (Windows/macOS) atau Docker Engine + plugin Docker Compose v2 (Linux). Cek dengan `docker --version` dan `docker compose version`. Node.js dan PostgreSQL tidak perlu dipasang.
- **Cara B (manual tanpa Docker):** Git, Node.js **20.19+** atau **22.12+** (syarat Vite 7) beserta npm, dan PostgreSQL 16.

## Cara menjalankan (A): cepat dengan Docker

Satu perintah menjalankan tiga service: `db` (PostgreSQL 16), `backend` (API), dan `frontend` (React).

### 1. Clone dan buat file `.env`

```bash
git clone https://github.com/munaba/dompet-digital-kampus.git
cd dompet-digital-kampus
cp .env.example .env     # Windows PowerShell: Copy-Item .env.example .env
```

Lalu buka `.env` dan isi:

| Variabel            | Wajib diisi? | Isi                                                                                                      |
| ------------------- | ------------ | -------------------------------------------------------------------------------------------------------- |
| `POSTGRES_PASSWORD` | **Ya**       | Password database buatan sendiri. Pakai huruf/angka saja (karakter `@ : / #` merusak koneksi database).  |
| `JWT_SECRET`        | **Ya**       | String acak yang panjang (minimal 32 karakter), untuk menandatangani token login.                        |
| `POSTGRES_PORT`     | Tidak        | Port PostgreSQL di laptop, default `5432`. Ganti (mis. `5440`) kalau 5432 sudah dipakai PostgreSQL lain. |
| `CORS_ORIGIN`       | Tidak        | Alamat frontend yang boleh memanggil backend. Biarkan `http://localhost:5173`.                           |
| `VITE_API_URL`      | Tidak        | Alamat API yang dipanggil browser. Biarkan `http://localhost:3000/api`.                                   |

File `.env` tidak di-commit (ada di `.gitignore`). Backend di Docker otomatis memakai nilai dari file ini, jadi `backend/.env` dan `frontend/.env` **tidak** diperlukan untuk Cara A.

### 2. Jalankan (satu perintah)

```bash
docker compose up -d --build
```

Urutan start diatur otomatis: `db` sampai sehat (healthcheck), lalu `backend` (menjalankan migration + seed data demo, aman diulang), lalu `frontend`. Pertama kali bisa beberapa menit karena mengunduh image dan menginstall dependency.

Log bisa dilihat dengan `docker compose logs -f backend` (keluar dengan `Ctrl+C`, container tetap berjalan).

### 3. Cek status

```bash
docker compose ps
```

`db` dan `backend` harus berstatus `healthy`, `frontend` berstatus `Up`.

### 4. Buka aplikasi

|                                                          | Alamat                                                            |
| -------------------------------------------------------- | ----------------------------------------------------------------- |
| Frontend                                                 | http://localhost:5173                                             |
| Backend API                                              | http://localhost:3000/api (cek: http://localhost:3000/api/health) |
| Swagger                                                  | http://localhost:3000/api/docs                                    |
| PostgreSQL (dari laptop, mis. untuk `npx prisma studio`) | `localhost:<POSTGRES_PORT>`, user `app`, database `app_db`        |

Login dengan akun di bagian [Akun demo](#akun-demo).

### 5. Menghentikan

```bash
docker compose down       # hentikan & hapus container. Data database TETAP disimpan
docker compose down -v    # sama, tapi volume database (pgdata) ikut DIHAPUS: semua data hilang
```

- `down`: dipakai sehari-hari. Saat `up` lagi, data (user, transaksi) masih ada.
- `down -v`: reset total. Saat `up` lagi, database kosong lalu migration + seed dijalankan ulang. Wajib dipakai kalau `POSTGRES_PASSWORD` diganti, karena password hanya diterapkan saat database pertama kali dibuat.

Kalau ada perubahan kode (mis. setelah `git pull`), jalankan lagi `docker compose up -d --build` supaya image dibangun ulang.

### Kalau error (Docker)

| Pesan                                                                | Solusi                                                                                                                           |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `Isi POSTGRES_PASSWORD di file .env` / `Isi JWT_SECRET di file .env` | File `.env` belum dibuat atau variabelnya kosong (langkah 1)                                                                     |
| `port is already allocated` / `address already in use`               | Port 5432, 3000, atau 5173 sudah dipakai program lain. Matikan program itu; untuk 5432 bisa juga ganti `POSTGRES_PORT` di `.env` |
| Backend error `Authentication failed` ke database                    | Password di `.env` berbeda dengan saat volume dibuat. Jalankan `docker compose down -v` lalu `up` lagi                           |

## Cara menjalankan (B): manual tanpa Docker

### 1. Siapkan database PostgreSQL 16

Buat user `app` dan database `app_db` di PostgreSQL lokal (mis. lewat `psql` sebagai user `postgres`):

```sql
CREATE USER app WITH PASSWORD 'GANTI_PASSWORD';
CREATE DATABASE app_db OWNER app;
```

Nama user, password, port, dan nama database boleh lain, asalkan sama dengan `DATABASE_URL` di langkah 2.

### 2. Backend -> http://localhost:3000/api (Swagger: http://localhost:3000/api/docs)

```bash
cd backend
cp .env.example .env     # lalu edit isinya (lihat tabel di bawah)
npm install              # otomatis menjalankan prisma generate
npx prisma migrate deploy
npm run db:seed
npm run dev
```

| Variabel di `backend/.env` | Isi                                                                       |
| -------------------------- | ------------------------------------------------------------------------- |
| `DATABASE_URL`             | `postgresql://app:<password>@localhost:5432/app_db`, sesuaikan dengan langkah 1 |
| `JWT_SECRET`               | **Wajib**, string acak yang panjang                                       |
| `PORT`                     | Port backend, default `3000`                                              |
| `CORS_ORIGIN`              | Alamat frontend, default `http://localhost:5173`                          |

### 3. Frontend -> http://localhost:5173 (di terminal lain, mulai dari folder paling atas)

```bash
cd frontend
cp .env.example .env     # VITE_API_URL default: http://localhost:3000/api
npm install
npm run dev
```

Hentikan backend dan frontend dengan `Ctrl+C` di masing-masing terminal.

Di Windows PowerShell, ganti `cp` dengan `Copy-Item`.

> Alternatif: kalau tidak ingin memasang PostgreSQL, langkah 1 bisa diganti dengan menjalankan database saja lewat Docker: `cp .env.example .env` (isi `POSTGRES_PASSWORD` dan `JWT_SECRET`), lalu `docker compose up -d db`. Samakan password (dan port, jika `POSTGRES_PORT` diganti) di `DATABASE_URL`.

## Akun demo

Semua password: `password123`

| Role              | Email            | Saldo awal |
| ----------------- | ---------------- | ---------- |
| Admin             | admin@demo.test  | -          |
| Pengguna          | user1@demo.test  | Rp100.000  |
| Pengguna          | user2@demo.test  | Rp50.000   |
| Pengguna (kantin) | kantin@demo.test | Rp0        |

## Menjalankan test

```bash
cd backend
npm test                     # semua test (butuh database yang sudah di-migrate)
npm run demo:double-pay      # demo: 2 request bayar identik bersamaan ke backend yang sedang jalan
```

| File test                 | Isi                                                                                              |
| ------------------------- | ------------------------------------------------------------------------------------------------ |
| `tests/roles.test.js`     | Proteksi role (401/403), validasi input. Tidak butuh database                                    |
| `tests/auth.db.test.js`   | Login akun seed, admin vs pengguna                                                               |
| `tests/wallet.db.test.js` | **Kasus khusus**: bayar dobel bersamaan, retry, saldo tidak minus, rollback saat gagal di tengah |
| `tests/topup.db.test.js`  | Top up admin: saldo bertambah, retry tidak dobel, validasi, filter transaksi                     |

## Dokumentasi API

Swagger: http://localhost:3000/api/docs (sumber: `backend/docs/openapi.json`). Ringkasan endpoint ada di [docs/arsitektur-draft.md](docs/arsitektur-draft.md) bagian 4.

## Struktur project

```
backend/
  prisma/schema.prisma        struktur tabel
  prisma/migrations/          migration (termasuk CHECK saldo >= 0)
  prisma/seed.js              akun demo + data contoh
  src/app.js                  daftar route + proteksi role
  src/routes/                 endpoint (auth, wallet, admin)
  src/services/wallet.js      logika transfer anti dobel (inti kasus khusus)
  src/middleware/auth.js      cek JWT + role
  tests/                      test
  scripts/double-pay.js       demo kasus khusus
frontend/
  src/App.tsx                 daftar halaman + menu per role
  src/api.js                  satu-satunya pintu ke backend
  src/components/             komponen bersama (AccountMenu, BalanceCard, Icons)
  src/pages/                  halaman (Login, Wallet, Pay, Admin)
docs/
  panduan/                    panduan kerja per role
  arsitektur-draft.md         draft dokumen arsitektur + diagram
  erd.md                      skema database & ERD
  frontend-dan-docker.md      dokumentasi frontend M3 & Docker Compose
```
