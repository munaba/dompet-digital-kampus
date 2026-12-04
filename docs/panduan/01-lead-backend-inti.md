# 01. Lead + Backend inti

Tugasmu: menjaga kasus khusus tetap benar, review PR teman, dan memastikan semua bagian nyambung.

## File milikmu

- `backend/src/services/wallet.js`: fungsi `transfer()` (sudah jadi)
- `backend/src/routes/wallet.js`: endpoint `POST /api/wallet/transfer` (sudah jadi)
- `backend/src/idempotency.js`
- `backend/tests/wallet.db.test.js`: bukti kasus khusus (sudah jadi, 6 test)

## Kasus khusus: pahami sampai bisa menjelaskan tanpa membaca

### Masalahnya
Sinyal kantin lemah. Pengguna menekan "Bayar", request terkirim, tapi jawabannya lambat. Pengguna menekan lagi, sehingga ada **dua request identik**. Kalau backend memproses keduanya, saldo terpotong dua kali.

### Solusi: 3 lapis pengaman

**Lapis 1, frontend (`frontend/src/pages/Pay.jsx`)**
- Tombol di-disable selama request berjalan.
- Setiap "niat bayar" diberi satu **Idempotency-Key** (UUID acak). Kalau request diulang, key-nya **sama**.
- Ini hanya membantu. Pengaman yang sesungguhnya harus di backend, karena request bisa juga terkirim ulang oleh jaringan atau oleh aplikasi lain.

**Lapis 2, backend + database: Idempotency-Key UNIQUE**
- Kolom `Transaction.idempotencyKey` diberi constraint `UNIQUE`.
- Langkah pertama transfer adalah **mencatat transaksi dengan key itu**. Kalau ada request kedua dengan key yang sama:
  - Kalau request pertama masih berjalan, database membuat request kedua **menunggu**.
  - Setelah request pertama selesai, insert kedua **ditolak** (error Prisma `P2002`).
  - Backend lalu mengembalikan hasil transaksi pertama (`200`, `replayed: true`) **tanpa memotong saldo lagi**.

**Lapis 3, database transaction + UPDATE bersyarat + CHECK**
- Semua langkah (catat transaksi, potong saldo pengirim, tambah saldo penerima) dijalankan di dalam **satu database transaction** (`prisma.$transaction`). Kalau ada error di langkah mana pun, **semuanya dibatalkan (rollback)**, jadi saldo pengirim kembali utuh.
- Saldo dipotong dengan satu perintah: `UPDATE ... SET balance = balance - X WHERE id = ? AND balance >= X`. Postgres mengunci baris itu, jadi dua pembayaran **berbeda** yang bersamaan pun tidak bisa membuat saldo minus.
- Di tabel juga ada `CHECK (balance >= 0)`. Kalau suatu hari ada bug di kode, database tetap menolak saldo minus.

### Bukti (test)
Jalankan: `cd backend && npx jest tests/wallet.db.test.js`

| Test | Membuktikan |
|---|---|
| dua request SAMA dikirim BERSAMAAN | saldo terpotong sekali, hanya 1 baris transaksi |
| request sama dikirim ulang | yang kedua `replayed: true`, saldo tetap |
| key sama tapi isi berbeda | ditolak 409 (key tidak bisa dipakai ulang untuk hal lain) |
| saldo kurang | ditolak 422, saldo tidak berubah |
| 10 pembayaran berbeda bersamaan | tepat 5 berhasil, saldo 0, tidak pernah minus |
| error setelah saldo dipotong | rollback, saldo pengirim dan penerima utuh |

Test "gagal di tengah" memakai `hooks.afterDebit` di `transfer()` untuk melempar error tepat setelah saldo dipotong. Itu cara kita mensimulasikan "server mati di tengah transfer".

### Pertanyaan yang mungkin ditanyakan penilai (siapkan jawabannya)
- *Kenapa tidak cukup disable tombol?* Karena request ulang bisa datang dari jaringan, refresh, atau aplikasi lain. Backend harus aman sendiri.
- *Kenapa key dibuat frontend, bukan backend?* Hanya klien yang tahu dua request itu "niat yang sama".
- *Kenapa PostgreSQL?* Kita butuh ACID transaction, row lock, UNIQUE dan CHECK constraint. Semuanya standar di database SQL.
- *Apa kelemahannya?* Lihat bagian "Keterbatasan" di `docs/arsitektur-draft.md`.

## Tugas Lead

1. **Hari 1**: buat repo GitHub, push kerangka ini, undang semua anggota. Atur *branch protection* di `main` (Settings → Branches → Require a pull request before merging).
2. Pastikan semua anggota berhasil menjalankan project di laptop masing-masing (lihat `00-mulai-di-sini.md`).
3. Review setiap PR. Checklist review:
   - Apakah jalan di laptopmu? (`git fetch`, checkout cabangnya, jalankan)
   - Error tampil jelas? Status code tepat (400/401/403/404/409/422)?
   - Tidak ada `.env`, password, atau `console.log` yang tertinggal?
   - `npm test` di backend masih hijau?
4. Tulis bagian dokumen: **Cara menyelesaikan kasus khusus** dan **Keterbatasan + kalau pengguna 100x** (draft sudah ada di `docs/arsitektur-draft.md`, tulis ulang dengan kata-katamu sendiri).
5. Saat demo video: kamu yang menjelaskan dan mendemokan kasus khusus (lihat naskah di `05-frontend-admin-dokumen.md`).

## Kalau sempat (bonus)
- Rate limiting untuk `/api/auth/login` dan `/api/wallet/transfer` dengan paket `express-rate-limit`.
