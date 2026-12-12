# ERD Database Dompet Digital Kampus

Sumber: `backend/prisma/schema.prisma` dan `backend/prisma/migrations/20261204000000_init/migration.sql`.
Sudah dicocokkan dengan database PostgreSQL 16 yang berjalan (tabel dan constraint sama persis).

## Diagram

```mermaid
erDiagram
  User |o--o{ Transaction : "mengirim (fromUserId, boleh kosong)"
  User ||--o{ Transaction : "menerima (toUserId, wajib)"

  User {
    int id PK "SERIAL, otomatis"
    text email UK "unik, wajib"
    text name "wajib"
    text passwordHash "hash bcrypt, wajib"
    enum role "ADMIN | USER, default USER"
    int balance "rupiah, default 0, CHECK >= 0"
    timestamp createdAt "default waktu sekarang"
  }

  Transaction {
    int id PK "SERIAL, otomatis"
    enum type "TOPUP | TRANSFER, wajib"
    int amount "rupiah, CHECK > 0"
    text note "boleh kosong"
    text idempotencyKey UK "unik, kunci anti dobel"
    int fromUserId FK "ke User.id, NULL untuk TOPUP"
    int toUserId FK "ke User.id, wajib"
    timestamp createdAt "default waktu sekarang"
  }
```

> Cara melihat diagram: buka file ini di GitHub, atau di VS Code tekan `Ctrl+Shift+V` (preview Markdown).
> Untuk gambar PNG (dokumen pengumpulan): salin blok `mermaid` di atas ke https://mermaid.live lalu export PNG.

## Penjelasan singkat

Database hanya punya **2 tabel**: `User` (pemilik saldo) dan `Transaction` (catatan perpindahan saldo).
Tabel `_prisma_migrations` juga ada di database, tapi itu tabel internal Prisma untuk mencatat migration, bukan bagian dari data aplikasi.

### Tabel `User`

| Kolom | Tipe PostgreSQL | Wajib | Keterangan |
|---|---|---|---|
| `id` | `SERIAL` (integer) | ya | **PK**, nomor otomatis |
| `email` | `TEXT` | ya | **Unik** (`User_email_key`), dipakai untuk login dan tujuan transfer |
| `name` | `TEXT` | ya | Nama tampilan |
| `passwordHash` | `TEXT` | ya | Password yang sudah di-hash (bukan password asli) |
| `role` | enum `Role` | ya | `ADMIN` atau `USER`, default `USER` |
| `balance` | `INTEGER` | ya | Saldo dalam rupiah, default 0. **CHECK `balance >= 0`**: saldo tidak bisa minus |
| `createdAt` | `TIMESTAMP(3)` | ya | Waktu dibuat, default sekarang |

### Tabel `Transaction`

| Kolom | Tipe PostgreSQL | Wajib | Keterangan |
|---|---|---|---|
| `id` | `SERIAL` (integer) | ya | **PK**, nomor otomatis |
| `type` | enum `TransactionType` | ya | `TOPUP` (admin isi saldo) atau `TRANSFER` (pengguna kirim saldo) |
| `amount` | `INTEGER` | ya | Nominal rupiah. **CHECK `amount > 0`** |
| `note` | `TEXT` | tidak | Catatan, mis. "Bayar makan siang" |
| `idempotencyKey` | `TEXT` | ya | **Unik** (`Transaction_idempotencyKey_key`). Request yang terkirim dua kali membawa key yang sama, sehingga database menolak transaksi kedua |
| `fromUserId` | `INTEGER` | tidak | **FK** ke `User.id` (pengirim). Kosong (`NULL`) untuk TOPUP |
| `toUserId` | `INTEGER` | ya | **FK** ke `User.id` (penerima) |
| `createdAt` | `TIMESTAMP(3)` | ya | Waktu transaksi, default sekarang |

Index tambahan: `fromUserId` dan `toUserId` (mempercepat pencarian riwayat per pengguna).

## Relasi dan kardinalitas

Ada **dua relasi**, keduanya dari `User` ke `Transaction`:

| Relasi | FK | Kardinalitas | Artinya | Jika User dihapus |
|---|---|---|---|---|
| Pengirim (`sent`) | `Transaction.fromUserId` → `User.id` | User **1** : **0..N** Transaction. Dari sisi Transaction: **0..1** pengirim | Satu pengguna bisa mengirim banyak transaksi. Satu transaksi punya paling banyak satu pengirim (TOPUP tidak punya) | `SET NULL` (kolom dikosongkan) |
| Penerima (`received`) | `Transaction.toUserId` → `User.id` | User **1** : **0..N** Transaction. Dari sisi Transaction: tepat **1** penerima | Satu pengguna bisa menerima banyak transaksi. Setiap transaksi pasti punya satu penerima | `RESTRICT` (ditolak selama masih ada transaksinya) |

Contoh:
- **TOPUP** Rp100.000 ke Budi: `type=TOPUP`, `fromUserId=NULL`, `toUserId=<id Budi>`.
- **TRANSFER** Rp15.000 dari Budi ke Kantin: `type=TRANSFER`, `fromUserId=<id Budi>`, `toUserId=<id Kantin>`.

## Kesesuaian dengan kebutuhan project

| Kebutuhan | Dijaga oleh |
|---|---|
| Admin mengisi saldo, pengguna transfer | `Transaction.type` (`TOPUP` / `TRANSFER`) + `User.role` |
| Saldo tidak boleh minus | CHECK `User_balance_non_negative` di database + cek di `services/wallet.js` |
| Nominal harus positif | CHECK `Transaction_amount_positive` + validasi zod |
| Bayar dobel hanya memotong saldo sekali | UNIQUE `idempotencyKey` |
| Riwayat transaksi per pengguna | Relasi `fromUserId` / `toUserId` + index |
| Uang tanpa error pembulatan | Kolom `INTEGER` (rupiah bulat), bukan desimal |

### Catatan (belum dijaga di level database)

Hal berikut tidak salah, tapi perlu diketahui saat presentasi:

1. **Aturan "TOPUP tanpa pengirim, TRANSFER wajib ada pengirim"** dan **"tidak boleh transfer ke diri sendiri"** hanya dicek di kode aplikasi (`backend/src/services/wallet.js`), tidak ada CHECK di database.
2. **TOPUP tidak mencatat admin mana yang melakukannya** (`fromUserId` selalu `NULL`). Jika dibutuhkan jejak audit, perlu kolom baru.
3. **Jika seorang User dihapus**, transaksi TRANSFER yang ia kirim akan kehilangan pengirimnya (`SET NULL`) sehingga terlihat seperti tanpa pengirim. Saat ini aplikasi tidak punya fitur hapus user, jadi belum berdampak.
