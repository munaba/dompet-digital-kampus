# 03. Database & DevOps

Tugasmu: database, cara menjalankan project, README, dan ZIP pengumpulan. Kamu orang terakhir yang memastikan "panitia bisa menjalankan project kita".

## File milikmu

- `backend/prisma/schema.prisma`: struktur tabel
- `backend/prisma/migrations/`: perubahan database (jangan diedit manual kecuali tahu risikonya)
- `backend/prisma/seed.js`: data awal
- `docker-compose.yml`, `.env.example`, `README.md`

## Desain data (sudah jadi, pahami)

```
User                              Transaction
- id                              - id
- email (UNIQUE)                  - type: TOPUP | TRANSFER
- name                            - amount   (CHECK > 0)
- passwordHash                    - note
- role: ADMIN | USER              - idempotencyKey (UNIQUE)  <- kunci anti dobel
- balance (CHECK >= 0)            - fromUserId -> User (null untuk TOPUP)
- createdAt                       - toUserId   -> User
                                  - createdAt
```

- Satu User bisa punya banyak Transaction (sebagai pengirim atau penerima).
- Uang disimpan sebagai **bilangan bulat rupiah** (`Int`), bukan desimal, supaya tidak ada error pembulatan.
- `CHECK (balance >= 0)` ada di `migrations/20261204000000_init/migration.sql` (ditulis manual di bagian bawah file), karena Prisma tidak bisa menulis CHECK di `schema.prisma`.

Kamu yang membuat **ERD** untuk dokumen. Paling mudah: salin diagram ERD di `docs/arsitektur-draft.md` ke https://mermaid.live, lalu export PNG. Alternatif: https://dbdiagram.io.

## Perintah penting

```bash
cd backend
npx prisma migrate deploy   # terapkan migration yang sudah ada (dipakai panitia)
npm run db:seed             # isi data demo
npm run db:reset            # HAPUS semua data, migrate ulang, seed ulang (aman di laptop sendiri)
npx prisma studio           # buka tabel di browser untuk melihat isi database
```

Kalau tim perlu mengubah tabel:
1. Ubah `schema.prisma`
2. `npx prisma migrate dev --name nama_perubahan` (membuat folder migration baru)
3. Commit folder migration baru itu
4. Kabari grup: "pull lalu jalankan `npx prisma migrate dev`"

## Tugas

1. **Pastikan semua anggota bisa menjalankan project.** Bantu yang kesulitan, catat masalah yang muncul ke tabel "Kalau error" di `00-mulai-di-sini.md`.
2. **ERD** untuk dokumen arsitektur (lihat di atas).
3. **Seed data**: sudah ada 1 admin, 2 pengguna, akun kantin, dan top up awal. Tambahkan beberapa transaksi contoh supaya halaman riwayat tidak kosong saat demo (pakai `prisma.transaction.upsert` + update saldo yang sesuai, atau panggil `wallet.transfer()` dari seed).
4. **README**: pastikan langkah "Cara menjalankan" benar. Uji dengan meng-clone repo ke folder baru dan ikuti README kata per kata.
5. **ZIP pengumpulan** (di akhir, setelah commit terakhir):
   - Clone repo bersih ke folder baru: `git clone <url> dompet-final`
   - Salin file `.env` (root) dan `backend/.env` dan `frontend/.env` ke dalamnya. **Isinya password lokal saja, bukan password asli siapa pun.**
   - **Jangan** sertakan `node_modules`
   - ZIP foldernya, lalu uji: extract ke folder baru dan jalankan sesuai README
6. **Bonus Docker penuh**: tambahkan service `backend` dan `frontend` di `docker-compose.yml` supaya cukup `docker compose up` untuk semua.
7. **Bonus CI**: GitHub Actions yang menjalankan `npm test` setiap PR. Contoh `.github/workflows/test.yml`:

```yaml
name: test
on: [pull_request, push]
jobs:
  backend:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16
        env: { POSTGRES_USER: app, POSTGRES_PASSWORD: ci, POSTGRES_DB: app_db }
        ports: ["5432:5432"]
        options: --health-cmd pg_isready --health-interval 5s --health-retries 10
    defaults: { run: { working-directory: backend } }
    env:
      DATABASE_URL: postgresql://app:ci@localhost:5432/app_db
      JWT_SECRET: ci-secret
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20 }
      - run: npm ci
      - run: npx prisma migrate deploy
      - run: npm run db:seed
      - run: npm test
```

## Selesai kalau
- [ ] Semua anggota bisa menjalankan project
- [ ] ERD ada di dokumen
- [ ] Seed punya contoh transaksi untuk demo
- [ ] ZIP diuji dari folder baru dan berhasil jalan
