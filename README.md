# Dompet Digital Kampus (Project Seleksi IT AT, Tema B)

Mahasiswa membayar di kantin memakai saldo digital. Admin mengisi saldo, pengguna mengirim saldo ke pengguna lain (mis. akun kantin), dan semua bisa melihat riwayat.

**Kasus khusus:** tombol "Bayar" bisa terkirim dua kali karena sinyal lemah, tapi saldo hanya boleh terpotong sekali. Saldo tidak boleh minus, dan transfer yang gagal di tengah harus mengembalikan saldo utuh. Solusi dan buktinya: [docs/arsitektur-draft.md](docs/arsitektur-draft.md) bagian 6, dan `backend/tests/wallet.db.test.js`.

> **Anggota kelompok: mulai dari [docs/panduan/00-mulai-di-sini.md](docs/panduan/00-mulai-di-sini.md).**

## Yang dibutuhkan

- Node.js 20 atau lebih baru
- Docker Desktop (untuk PostgreSQL 16). Kalau tidak pakai Docker, PostgreSQL 16 lokal juga bisa; sesuaikan `DATABASE_URL`.

## Cara menjalankan

```bash
# 1. Database (dari folder paling atas)
cp .env.example .env                  # isi POSTGRES_PASSWORD
docker compose up -d

# 2. Backend -> http://localhost:3000/api  (Swagger: http://localhost:3000/api/docs)
cd backend
cp .env.example .env                  # samakan password di DATABASE_URL, isi JWT_SECRET
npm install
npx prisma generate
npx prisma migrate deploy
npm run db:seed
npm run dev

# 3. Frontend -> http://localhost:5173  (di terminal lain)
cd frontend
cp .env.example .env
npm install
npm run dev
```

Di Windows PowerShell, ganti `cp` dengan `Copy-Item`.

## Akun demo

Semua password: `password123`

| Role | Email | Saldo awal |
|---|---|---|
| Admin | admin@demo.test | - |
| Pengguna | user1@demo.test | Rp100.000 |
| Pengguna | user2@demo.test | Rp50.000 |
| Pengguna (kantin) | kantin@demo.test | Rp0 |

## Menjalankan test

```bash
cd backend
npm test                     # semua test (butuh database yang sudah di-migrate)
npm run demo:double-pay      # demo: 2 request bayar identik bersamaan ke backend yang sedang jalan
```

| File test | Isi |
|---|---|
| `tests/roles.test.js` | Proteksi role (401/403), validasi input. Tidak butuh database |
| `tests/auth.db.test.js` | Login akun seed, admin vs pengguna |
| `tests/wallet.db.test.js` | **Kasus khusus**: bayar dobel bersamaan, retry, saldo tidak minus, rollback saat gagal di tengah |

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
  src/App.jsx                 daftar halaman + menu per role
  src/api.js                  satu-satunya pintu ke backend
  src/pages/                  halaman
docs/
  panduan/                    panduan kerja per role
  arsitektur-draft.md         draft dokumen arsitektur + diagram
```
