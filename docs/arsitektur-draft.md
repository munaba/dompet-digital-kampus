# Draft Dokumen Arsitektur: Dompet Digital Kampus

> Ini **draft bahan**, bukan dokumen final. Setiap bagian ditulis ulang oleh pemiliknya dengan kata-kata sendiri sebelum dijadikan PDF (lihat tabel penulis di `panduan/05-frontend-admin-dokumen.md`). Diagram: salin blok `mermaid` ke https://mermaid.live lalu export PNG.

## 1. Diagram arsitektur

```mermaid
flowchart LR
  subgraph Client
    B[Browser<br/>React SPA :5173]
  end
  subgraph Server
    API[Backend REST API<br/>Node.js + Express :3000]
    MW[Middleware<br/>JWT auth + cek role]
    RT[Route handler<br/>validasi zod]
    SVC[Service dompet<br/>transfer / top up]
  end
  DB[(PostgreSQL<br/>User, Transaction)]

  B -- "HTTP JSON<br/>Authorization: Bearer JWT<br/>Idempotency-Key" --> API
  API --> MW --> RT --> SVC
  SVC -- "SQL transaction<br/>via Prisma" --> DB
```

Frontend dan backend terpisah dan hanya berkomunikasi lewat REST API (JSON). Semua aturan bisnis ada di backend; frontend tidak pernah dipercaya.

## 2. Alur aplikasi

### 2a. Login dan menu sesuai role

```mermaid
sequenceDiagram
  actor U as Pengguna / Admin
  participant FE as Frontend
  participant API as Backend
  participant DB as PostgreSQL
  U->>FE: isi email + password
  FE->>API: POST /api/auth/login
  API->>DB: cari user by email
  API->>API: cocokkan bcrypt hash
  alt cocok
    API-->>FE: 200 { token JWT, user{role} }
    FE->>FE: simpan token, tampilkan menu sesuai role
  else salah
    API-->>FE: 401 { error: "Email atau password salah" }
    FE->>U: tampilkan pesan error
  end
  Note over FE,API: Request berikutnya membawa token.<br/>Pengguna yang memanggil /api/admin/* mendapat 403.
```

### 2b. Admin top up saldo

```mermaid
sequenceDiagram
  actor A as Admin
  participant FE as Frontend
  participant API as Backend
  participant DB as PostgreSQL
  A->>FE: isi email pengguna + jumlah
  FE->>API: POST /api/admin/topup (Idempotency-Key)
  API->>DB: BEGIN
  API->>DB: INSERT Transaction(TOPUP, key)
  API->>DB: UPDATE User SET balance = balance + X
  API->>DB: COMMIT
  API-->>FE: 201 { transaction, replayed: false }
```

### 2c. Pembayaran normal

```mermaid
sequenceDiagram
  actor U as Mahasiswa
  participant FE as Frontend
  participant API as Backend
  participant DB as PostgreSQL
  U->>FE: tekan "Bayar" Rp15.000 ke kantin
  FE->>FE: buat Idempotency-Key (UUID), kunci tombol
  FE->>API: POST /api/wallet/transfer (key K)
  API->>DB: BEGIN
  API->>DB: INSERT Transaction(key K)  [UNIQUE]
  API->>DB: UPDATE pengirim SET balance = balance - X WHERE balance >= X
  API->>DB: UPDATE penerima SET balance = balance + X
  API->>DB: COMMIT
  API-->>FE: 201 { transaction, replayed: false }
  FE->>U: "Berhasil membayar Rp15.000 ke kantin@demo.test"
```

### 2d. KASUS KHUSUS: tombol Bayar terkirim dua kali

```mermaid
sequenceDiagram
  participant FE as Frontend (sinyal lemah)
  participant API as Backend
  participant DB as PostgreSQL
  FE->>API: Request 1: POST /transfer (key K)
  FE->>API: Request 2: POST /transfer (key K) [ulangan]
  API->>DB: R1: BEGIN, INSERT Transaction(key K)
  API->>DB: R2: BEGIN, INSERT Transaction(key K)
  Note over DB: R2 MENUNGGU karena key K<br/>sedang dipakai R1 (UNIQUE index)
  API->>DB: R1: potong saldo, tambah saldo penerima, COMMIT
  DB-->>API: R2: ditolak, duplicate key (P2002) -> ROLLBACK
  API-->>FE: R1: 201 { transaction #7, replayed: false }
  API->>DB: R2: ambil transaksi dengan key K
  API-->>FE: R2: 200 { transaction #7, replayed: true }
  Note over FE,DB: Saldo terpotong SEKALI. Dua jawaban menunjuk transaksi yang sama.
```

### 2e. KASUS KHUSUS: transfer gagal di tengah jalan

```mermaid
sequenceDiagram
  participant API as Backend
  participant DB as PostgreSQL
  API->>DB: BEGIN
  API->>DB: INSERT Transaction(key K)
  API->>DB: UPDATE pengirim: balance - X  (berhasil)
  API--xAPI: error! (server crash / bug / koneksi putus)
  API->>DB: ROLLBACK (otomatis)
  Note over DB: INSERT dan UPDATE dibatalkan.<br/>Saldo pengirim kembali utuh, tidak ada transaksi tercatat.<br/>Pengguna boleh mencoba lagi dengan key yang sama.
```

### 2f. Saldo tidak cukup

```mermaid
flowchart TD
  A[POST /transfer] --> V{Penerima valid &<br/>bukan diri sendiri?}
  V -- tidak --> VE[404 / 400 Error]
  V -- ya --> B{INSERT key K unik<br/>berhasil?}
  B -- P2002, fromUserId &<br/>amount sama --> R[200 replayed: hasil lama]
  B -- P2002, parameter beda --> C[409 Key dipakai request lain]
  B -- berhasil --> D{UPDATE ... WHERE balance >= X<br/>mengubah 1 baris?}
  D -- tidak --> E[ROLLBACK, 422 Saldo tidak cukup]
  D -- ya --> F[Tambah saldo penerima, COMMIT, 201]
```

## 3. Desain data (ERD)

```mermaid
erDiagram
  User |o--o{ Transaction : "mengirim (fromUserId)"
  User ||--o{ Transaction : "menerima (toUserId)"
  User {
    int id PK
    string email UK
    string name
    string passwordHash
    enum role "ADMIN | USER"
    int balance "CHECK >= 0"
    datetime createdAt
  }
  Transaction {
    int id PK
    enum type "TOPUP | TRANSFER"
    int amount "CHECK > 0"
    string note
    string idempotencyKey UK
    int fromUserId FK "null untuk TOPUP"
    int toUserId FK
    datetime createdAt
  }
```

Uang disimpan sebagai bilangan bulat rupiah (`INTEGER`) agar tidak ada kesalahan pembulatan desimal.

## 4. Daftar endpoint API

Base URL: `http://localhost:3000/api`. Semua request dan respons menggunakan format `application/json`. Semua respons error konsisten berbentuk `{ "error": "pesan" }`. Dokumentasi interaktif lengkap ada di `/api/docs` (Swagger UI).

| Method | Endpoint                    | Role                     | Header / Query / Body Utama                                                                                     | Keterangan                                                                                      | Status HTTP                                                     |
| ------ | --------------------------- | ------------------------ | --------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `GET`  | `/api/health`               | Publik                   | -                                                                                                               | Cek status kesehatan server backend (`{ status: "ok" }`)                                        | `200`                                                           |
| `POST` | `/api/auth/login`           | Publik                   | Body: `{ email, password }`                                                                                     | Login pengguna dan mengembalikan token JWT                                                      | `200`, `400`, `401`                                             |
| `GET`  | `/api/auth/me`              | Login (`ADMIN` / `USER`) | Header: `Authorization: Bearer <token>`                                                                         | Mengembalikan profil pengguna yang sedang login                                                 | `200`, `401`, `404`                                             |
| `POST` | `/api/auth/change-password` | Login (`ADMIN` / `USER`) | Header: `Authorization: Bearer <token>`<br/>Body: `{ currentPassword, newPassword }`                            | Mengubah password pengguna yang sedang login (min. 6 karakter)                                  | `200`, `400`, `401`, `404`                                      |
| `GET`  | `/api/wallet`               | `USER`                   | Header: `Authorization: Bearer <token>`                                                                         | Mengembalikan saldo dompet pengguna saat ini                                                    | `200`, `401`, `403`, `404`                                      |
| `GET`  | `/api/wallet/transactions`  | `USER`                   | Header: `Authorization: Bearer <token>`                                                                         | Mengembalikan riwayat transaksi masuk (`IN`) dan keluar (`OUT`) milik pengguna (maks. 50 terbaru) | `200`, `401`, `403`                                             |
| `POST` | `/api/wallet/transfer`      | `USER`                   | Header: `Authorization: Bearer <token>`, `Idempotency-Key` (wajib)<br/>Body: `{ toEmail, amount, note? }`       | Transfer / bayar ke pengguna lain (mis. kantin) dengan proteksi klik ganda                      | `201`, `200` (replay), `400`, `401`, `403`, `404`, `409`, `422` |
| `POST` | `/api/admin/topup`          | `ADMIN`                  | Header: `Authorization: Bearer <token>`, `Idempotency-Key` (wajib)<br/>Body: `{ toEmail, amount, note? }`       | Mengisi saldo pengguna dengan proteksi idempotency                                              | `201`, `200` (replay), `400`, `401`, `403`, `404`, `409`        |
| `GET`  | `/api/admin/transactions`   | `ADMIN`                  | Header: `Authorization: Bearer <token>`<br/>Query (opsional): `?type=TOPUP\|TRANSFER`                           | Mengembalikan transaksi sistem terbaru (maks. 200 transaksi)                                    | `200`, `400`, `401`, `403`                                      |
| `GET`  | `/api/admin/users`          | `ADMIN`                  | Header: `Authorization: Bearer <token>`                                                                         | Mengembalikan daftar seluruh pengguna terdaftar                                                 | `200`, `401`, `403`                                             |

## 5. Alasan memilih tech stack

| Pilihan               | Alasan (dikaitkan dengan kasus khusus)                                                                                                                                                                                                                                                                                                           |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **PostgreSQL**        | Urusan uang butuh jaminan ACID: transaction + rollback, row-level lock saat UPDATE, constraint `UNIQUE` untuk idempotency key dan `CHECK` untuk saldo tidak minus. Semuanya fitur standar di Postgres, sehingga aturan penting dijaga oleh database, tidak hanya oleh kode. NoSQL bisa, tapi transaksi multi-dokumen dan constraint lebih rumit. |
| **Node.js + Express** | Ringan, mudah dipelajari anggota yang masih baru, satu ekosistem JavaScript/TypeScript dengan frontend.                                                                                                                                                                                                                                          |
| **Prisma ORM**        | Migration dan seed bawaan, query aman dari SQL injection, mendukung interactive transaction (`$transaction`).                                                                                                                                                                                                                                    |
| **React + TypeScript (Vite)** | Komponen, state, dan tipe statis memudahkan menu sesuai role dan penanganan error; Vite cepat untuk development.                                                                                                                                                                                                                         |
| **JWT**               | Stateless: backend tidak perlu menyimpan sesi; role ada di dalam token dan dicek di middleware.                                                                                                                                                                                                                                                  |
| **zod**               | Validasi input deklaratif dengan pesan error yang jelas (400).                                                                                                                                                                                                                                                                                   |
| **Jest + Supertest**  | Test HTTP sungguhan ke API, termasuk request bersamaan (`Promise.all`) untuk membuktikan kasus khusus.                                                                                                                                                                                                                                           |

## 6. Cara menyelesaikan kasus khusus

**Klik bayar dua kali.** Setiap niat bayar memiliki satu Idempotency-Key. Saat request pertama masuk, key tersebut dicatat bersama transaksinya. Jika tombol tertekan dua kali, request kedua membawa key yang sama, sehingga ditolak oleh aturan UNIQUE di database dan saldo tidak dipotong lagi. Pengguna tetap melihat pembayaran berhasil, karena server mengembalikan hasil transaksi yang pertama.

**Gagal di tengah proses.** Proses bayar terdiri dari tiga tahap: mencatat transaksi, memotong saldo pengirim, dan menambah saldo penerima. Ketiganya dijalankan dalam satu database transaction, sehingga perubahan baru disimpan permanen jika semua tahap berhasil. Jika terjadi error atau server mati di tengah proses, database melakukan rollback dan saldo pengirim kembali seperti semula.

**Saldo tidak boleh minus.** Dua pembayaran yang berbeda tetap diproses bergantian oleh database, karena keduanya mengubah baris saldo yang sama. Saldo hanya dipotong jika masih mencukupi, dan pengecekan serta pemotongan dilakukan dalam satu perintah UPDATE. Jika pembayaran pertama menghabiskan saldo, pembayaran kedua ditolak dengan pesan "Saldo tidak cukup". Sebagai pengaman terakhir, database memiliki aturan CHECK yang melarang saldo bernilai negatif.

Rincian teknis:

1. **Idempotency-Key** dari klien: satu UUID per niat bayar; request ulang membawa key yang sama.
2. **UNIQUE constraint** pada `Transaction.idempotencyKey`: database sendiri yang menjamin satu key hanya bisa tercatat sekali, termasuk saat dua request datang di milidetik yang sama (request kedua menunggu lalu ditolak).
3. **Replay**: request duplikat mendapat hasil transaksi pertama (`200`, `replayed: true`) tanpa memotong saldo lagi. Key yang dipakai ulang untuk parameter berbeda (`fromUserId`/`amount` pada transfer, atau `type`/`toUserId`/`amount` pada top up) ditolak `409`.
4. **Satu database transaction** untuk catat transaksi + potong + tambah saldo: semua berhasil atau semua batal. Jika gagal di tengah, rollback otomatis, saldo pengirim utuh.
5. **UPDATE bersyarat** `WHERE balance >= amount` + row lock: dua pembayaran berbeda yang bersamaan tidak bisa membuat saldo minus.
6. **CHECK (balance >= 0)**: pengaman terakhir di level database.
7. **Frontend**: tombol dikunci selama memproses (mengurangi duplikat, tapi bukan satu-satunya pengaman).

Bukti: `backend/tests/wallet.db.test.js` (6 test) dan `npm run demo:double-pay`.

## 7. Keterbatasan dan rencana jika pengguna 100x

Keterbatasan terbesar sistem saat ini adalah backend dan database masing-masing hanya berjalan satu. Jika salah satunya mati, seluruh layanan berhenti dan pengguna tidak bisa membayar. Selain itu, pembayaran ke akun yang ramai seperti kantin harus antre karena mengubah baris saldo yang sama, dan sistem belum membatasi jumlah request dari setiap pengguna.

Rincian keterbatasan saat ini:

- Idempotency key disimpan selamanya di tabel transaksi; tidak ada masa kedaluwarsa.
- Jika request pertama gagal, request ulang dengan key yang sama diproses dari awal (ini disengaja: pengguna bisa mencoba lagi).
- Satu instance backend dan satu database: tidak ada redundansi; jika server mati, layanan berhenti.
- Saldo akun populer (kantin) di-update di satu baris; pada beban sangat tinggi, baris ini menjadi titik antre (_hot row_).
- Token JWT tidak bisa dicabut sebelum kedaluwarsa (8 jam).
- Belum ada rate limiting dan audit log terpisah.

Jika pengguna bertambah 100x, langkah pertama adalah menjalankan beberapa backend di belakang load balancer. Beban terbagi merata, dan layanan tetap berjalan walaupun salah satu backend mati. Ini bisa dilakukan tanpa banyak mengubah kode, karena backend tidak menyimpan sesi login (memakai JWT).

Berikutnya, read replica ditambahkan untuk melayani pembacaan data seperti riwayat transaksi, sehingga beban database utama berkurang. Pembayaran dan top up tetap diproses di database utama agar saldo selalu akurat. Terakhir, rate limiting membatasi jumlah request dari setiap pengguna supaya sistem tidak kewalahan saat ada yang mengirim request berlebihan.

Rincian rencana:

- Jalankan **beberapa instance backend** di belakang load balancer (backend sudah stateless karena JWT).
- **Connection pooling** (PgBouncer) dan **read replica** untuk query riwayat/admin, sementara transfer tetap ke primary.
- Untuk akun penerima yang sangat ramai (kantin), catat kredit sebagai _ledger entry_ append-only lalu agregasi saldo secara berkala, supaya tidak antre di satu baris.
- Pindahkan pengecekan idempotency cepat ke **Redis** (dengan TTL, mis. 24 jam) sebelum menyentuh database; UNIQUE di database tetap dipertahankan sebagai jaminan akhir.
- **Rate limiting** per pengguna dan per IP; **pagination** di endpoint riwayat.
- **Monitoring dan alert** (latensi, error rate, saldo negatif = 0 sebagai invariant), serta backup database terjadwal.
- Partisi tabel transaksi per bulan jika volumenya sangat besar.
