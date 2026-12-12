# Dokumentasi Frontend, Material Design 3 & Docker Compose

Dokumen ini menjelaskan desain UI/UX berbasis **Material Design 3 (M3)** untuk versi **Web Desktop** dan **Web Mobile**, migrasi komponen React ke **TypeScript (`.tsx`)**, implementasi halaman pengguna & admin (**Saldo**, **Bayar**, **Top Up**, **Semua Transaksi**, **Daftar Pengguna**, serta menu akun & **Ubah Password**), kontrak API dengan Backend, serta panduan menjalankan seluruh stack secara lokal di **Docker Desktop**.

---

## 1. Ringkasan Arsitektur Frontend

Seluruh komponen React telah menggunakan ekstensi **`.tsx`** dengan pemeriksaan tipe strict (`npm run typecheck`).

```text
frontend/
├── Dockerfile                    # Image container Vite untuk Docker Compose
├── .dockerignore
├── index.html                    # Entry HTML + font Roboto (fallback system-ui) -> /src/main.tsx
├── vite.config.js                # Vite 7 + @vitejs/plugin-react + @tailwindcss/vite
├── tsconfig.json                 # Strict TypeScript
└── src/
    ├── main.tsx                  # Entry point + initTheme() sebelum render
    ├── theme.ts                  # Hook useTheme() & persistensi Light/Dark Mode
    ├── auth.tsx                  # AuthProvider, useAuth(), tipe AuthUser & UserRole
    ├── api.js / api.d.ts         # Fetch wrapper + deklarasi tipe TypeScript
    ├── format.js / format.d.ts   # Helper rupiah() & tanggal() + deklarasi tipe
    ├── index.css                 # Token Material Design 3 (@theme + :root.dark) & komponen .m3-*
    ├── App.tsx                   # Adaptive M3 Shell (Desktop Navigation Drawer + Mobile Bottom Bar)
    ├── components/
    │   ├── AccountMenu.tsx       # Menu akun Top App Bar: toggle tema, profil, modal Ubah Password, Keluar
    │   ├── BalanceCard.tsx       # Kartu saldo bersama untuk halaman pengguna (Wallet & Pay)
    │   └── Icons.tsx             # Ikon SVG gaya Material Symbols Rounded (100% offline-safe)
    └── pages/
        ├── Login.tsx             # Halaman login bersama (/login)
        ├── AdminTopup.tsx        # Halaman Top Up Admin (Idempotency-Key + daftar saldo pengguna)
        ├── AdminTransactions.tsx # Halaman Semua Transaksi (filter jenis, pencarian, total)
        ├── AdminUsers.tsx        # Halaman Daftar Pengguna (M3 responsif tabel & kartu mobile)
        ├── Wallet.tsx            # Halaman Saldo & Riwayat (Role 4)
        └── Pay.tsx               # Halaman Bayar anti klik dua kali (Role 4)
```

---

## 2. Routing & Navigasi Berbasis Peran

- **Login:**
  - `/login` adalah satu-satunya rute login bersama untuk `USER` dan `ADMIN` (konsisten dengan endpoint `POST /api/auth/login` dan redirect `401` di `src/api.js`). Proteksi role ditangani backend lewat JWT middleware (`requireRole`), sedangkan mitigasi brute force dan `HttpOnly` cookie dicatat sebagai penguatan sisi backend/produksi.
- **Tanpa Menu Beranda:**
  - Rute `/` otomatis diarahkan sesuai peran setelah login agar langsung masuk ke halaman kerja utama:
    - `ADMIN` -> `/admin/topup` (3 tab fokus: **Top Up**, **Semua Transaksi**, **Pengguna**).
    - `USER` -> `/saldo` (2 tab fokus: **Saldo & Riwayat**, **Bayar**).

---

## 3. Design Language: Material Design 3 (`https://m3.material.io/`)

Seluruh tampilan dibangun memakai **Tailwind CSS v4** dengan sistem token Material Design 3 di `frontend/src/index.css` dan tanpa emoji (seluruh ikon menggunakan SVG Material Symbols Rounded di `src/components/Icons.tsx`).

### 3.1 Palet Warna (Light Mode BINUSMAYA-inspired & Dark Mode M3)

| Token M3 | Light Mode | Dark Mode (`:root.dark`) | Penggunaan |
|---|---|---|---|
| `--color-primary` | `#008FD5` | `#66C7FF` | Tombol utama, fokus input, ikon aktif |
| `--color-on-primary` | `#FFFFFF` | `#00344F` | Teks di atas warna `primary` |
| `--color-primary-container` | `#D1EEFF` | `#004B70` | Pill navigasi aktif, kartu highlight, badge `TRANSFER` |
| `--color-on-primary-container` | `#00344F` | `#CBEBFF` | Teks di atas `primary-container` |
| `--color-secondary-container` | `#DCE8F2` | `#354858` | Tombol tonal (mis. tombol `Pilih` pengguna) |
| `--color-tertiary` | `#F29100` | `#FFB74D` | Aksen oranye/amber kampus, badge role, indikator aktif |
| `--color-tertiary-container` | `#FFE5BF` | `#643900` | Container tonal aksen hangat |
| `--color-surface` | `#F5F7FA` | `#0F1419` | Kanvas halaman utama |
| `--color-surface-container-lowest` | `#FFFFFF` | `#161C24` | Kartu, tabel, input, navigation drawer, bottom bar |
| `--color-surface-container-low` | `#EEF2F6` | `#1A222C` | Header tabel, kartu tonal, tombol netral |
| `--color-on-surface` | `#1F2937` | `#E3E8EF` | Teks utama |
| `--color-on-surface-variant` | `#5F6874` | `#9AA6B5` | Teks sekunder, label, timestamp |
| `--color-outline` / `outline-variant` | `#7A8694` / `#DCE2EA` | `#697687` / `#2E3A48` | Border input, garis pemisah kartu & tabel |
| `--color-error` / `error-container` | `#C62828` / `#FCE8E6` | `#FFB4AB` / `#93000A` | Banner pesan error backend (`role="alert"`) |
| `--color-success` / `success-container` | `#1B873F` / `#E8F7ED` | `#6EE7A0` / `#0E4429` | Banner sukses, badge `TOPUP`, status proteksi |

### 3.2 Tipografi, Shape Scale, & Elevation
- **Font:** `Roboto` (dimuat via Google Fonts dengan fallback `system-ui, -apple-system, 'Segoe UI', sans-serif`). Angka uang memakai `tabular-nums` agar nominal sejajar rapi.
- **Shape Scale:** `--radius-m3-xs` (`4px`), `--radius-m3-sm` (`8px`), `--radius-m3-md` (`12px`), `--radius-m3-lg` (`16px`), `--radius-m3-xl` (`28px`), dan `rounded-full` untuk tombol/pill M3.
- **Elevation:** `--shadow-elevation-1` s.d. `--shadow-elevation-3` (otomatis lebih dalam di Dark Mode).
- **Light/Dark Mode (`frontend/src/theme.ts`):**
  - Membaca pilihan dari `localStorage.getItem('theme')`, atau otomatis mengikuti `prefers-color-scheme: dark` sistem operasi.
  - Tombol toggle tersedia di halaman Login dan di dalam `AccountMenu` pada **Top App Bar** (baik versi Desktop maupun Mobile).

### 3.3 Adaptive Layout: Web Desktop vs. Web Mobile

Mengikuti panduan **M3 Window Size Classes**:

| Komponen | Web Desktop (`>= 768px`, `md:` / `lg:`) | Web Mobile (`< 768px`) |
|---|---|---|
| **Navigasi Utama** | Permanent **M3 Navigation Drawer** kiri (`w-64`/`lg:w-72`) berisi brand header (`Dompet Kampus` + subtitle role) dan daftar tautan navigasi dengan stadium pill aktif. | Sticky **M3 Top App Bar** (`h-16`) + fixed **M3 Bottom Navigation Bar** di bawah layar (pill aktif `w-14 h-8 rounded-full`, mendukung safe-area inset). |
| **Header Halaman** | Top App Bar kompak menampilkan judul halaman, chip role, dan `AccountMenu` di kanan (toggle tema + dropdown profil, Ubah Password, dan Keluar). | Judul halaman di kiri Top App Bar, serta `AccountMenu compact` di kanan (tombol ikon toggle tema + tombol dropdown akun untuk profil, Ubah Password, dan Keluar). |
| **Halaman Top Up** | Grid 12 kolom: Form Top Up (`5 kolom`) berdampingan dengan tabel Daftar Pengguna & Saldo (`7 kolom`). | Bertumpuk 1 kolom: Form di atas, daftar pengguna berbentuk **stacked M3 cards** di bawah. Klik `Pilih` otomatis mengisi email dan scroll mulus ke form. |
| **Halaman Semua Transaksi** | **M3 Data Table** 6 kolom (`Waktu`, `Jenis`, `Dari`, `Ke`, `Jumlah`, `Catatan`) dengan footer total nominal. | **Stacked M3 Transaction Cards** (badge jenis, nominal kanan atas, pengirim/penerima, catatan, timestamp) + kartu total nominal di bagian bawah tanpa horizontal overflow. |
| **Halaman Daftar Pengguna** | **M3 Data Table** 5 kolom (`ID`, `Nama`, `Email`, `Role`, `Saldo`) dengan pencarian & filter role. | **Stacked M3 User Cards** (avatar inisial, nama, email, badge role, ID, dan saldo) tanpa horizontal overflow. |

---

## 4. Spesifikasi Halaman & Komponen Utama

### 4.1 Halaman Top Up (`frontend/src/pages/AdminTopup.tsx`)
- **Route:** `/admin/topup` (khusus role `ADMIN`).
- **Fitur Utama:**
  1. **KPI Strip:** grid 2 kolom menampilkan jumlah **Pengguna Dompet** (`role === 'USER'`) dan **Total Saldo Beredar**.
  2. **Form Top Up:**
     - Input `Email pengguna` (nilai awal kosong `''`, menampilkan info nama & saldo saat email cocok dengan pengguna terdaftar).
     - Input `Jumlah (Rp)` (`min=1`, `max=10000000`, `step=1`) + **M3 Suggestion Chips** nominal cepat (`Rp10.000`, `Rp25.000`, `Rp50.000`, `Rp100.000`).
     - Input `Catatan (opsional)` (`maxLength=100`).
     - Pesan sukses: `"Top up Rp... ke <email> berhasil"` (ditambah keterangan jika respons backend menandai `replayed: true`).
     - Pesan error backend tampil jelas dalam banner `role="alert"`.
  3. **Pengaman Anti Klik Dua Kali (`Idempotency-Key` + `sending`):**
     - `keyRef` menyimpan satu UUID per niat top up (`crypto.randomUUID()`).
     - Tombol `Top Up` terkunci (`disabled={sending}`) selama request berjalan.
     - Jika request gagal (mis. sinyal lemah/timeout), `keyRef` **tidak direset** sehingga klik ulang tetap mengirim `Idempotency-Key` yang sama ke backend.
     - `keyRef` direset hanya setelah top up sukses atau saat isi form berubah.
  4. **Daftar Pengguna & Saldo (`GET /admin/users`):**
     - Pencarian real-time berdasarkan nama/email, tombol `Muat Ulang`, tombol `Pilih` untuk mengisi email ke form, dan **auto-refresh** segera setelah top up berhasil.

### 4.2 Halaman Semua Transaksi (`frontend/src/pages/AdminTransactions.tsx`)
- **Route:** `/admin/transaksi` (khusus role `ADMIN`).
- **Fitur Utama:**
  1. **KPI Ringkasan:** Total Transaksi (ditampilkan / keseluruhan), Total Nominal Top Up, dan Total Nominal Transfer.
  2. **Filter & Pencarian:**
     - Dropdown `<select>` filter jenis (`Semua Jenis`, `TOPUP`, `TRANSFER`) yang tersinkron dengan **M3 Filter Chips**.
     - Kotak pencarian berdasarkan pengirim, penerima, catatan, atau ID transaksi.
     - Tombol `Muat Ulang`.
  3. **Tabel Desktop & Kartu Mobile:**
     - Kolom wajib: **Waktu | Jenis | Dari | Ke | Jumlah | Catatan**.
     - `Dari` menampilkan `t.fromUser?.name ?? '-'` (karena `TOPUP` tidak memiliki pengirim).
     - `Ke` menampilkan `t.toUser?.name ?? '-'`.
     - Menampilkan **total nominal** dari seluruh transaksi yang sesuai filter di footer tabel (Desktop) dan kartu ringkasan bawah (Mobile).
  4. **Penanganan Error:** Jika permintaan ke backend atau jaringan gagal, pesan error backend tampil jelas disertai tombol `Coba Lagi`.

### 4.3 Halaman Daftar Pengguna (`frontend/src/pages/AdminUsers.tsx`)
- **Route:** `/admin/users` (khusus role `ADMIN`).
- **Fitur:** KPI ringkasan akun & saldo beredar, pencarian nama/email/ID, filter peran (`Semua`, `USER`, `ADMIN`), tabel responsif Desktop, dan kartu bertumpuk untuk Mobile.

### 4.4 Halaman Pengguna & Menu Akun (`Wallet.tsx`, `Pay.tsx`, `AccountMenu.tsx`)
- **Saldo & Riwayat (`/saldo`, `Wallet.tsx`)**: Menampilkan `BalanceCard` (saldo terkini) serta daftar riwayat transaksi (`IN`/`OUT`, maks. 50 transaksi terbaru dari backend) dalam tabel Desktop / kartu Mobile.
- **Bayar (`/bayar`, `Pay.tsx`)**: Menampilkan `BalanceCard` dan form transfer dengan proteksi klik ganda (`Idempotency-Key` + tombol terkunci saat `sending`).
- **Menu Akun & Ubah Password (`AccountMenu.tsx`)**: Tersedia di Top App Bar pada setiap halaman terautentikasi (Desktop & Mobile), menyediakan toggle Light/Dark Mode, info profil/role, modal **Ubah Password** (`POST /api/auth/change-password`), dan tombol **Keluar**.

---

## 5. Kontrak API Utama (Admin & Akun)

Semua endpoint di bawah prefix `/api` dan memerlukan header `Authorization: Bearer <JWT>`. Endpoint `/api/admin/*` khusus role `ADMIN`, sedangkan `/api/auth/change-password` dapat diakses oleh `USER` maupun `ADMIN`.

| Method | Endpoint | Header / Query / Body | Respons Sukses | Status Backend |
|---|---|---|---|---|
| `POST` | `/api/auth/change-password` | Body: `{ currentPassword, newPassword }` | `200` `{ message }` | Aktif |
| `GET` | `/api/admin/users` | - | `200` `Array<{ id, name, email, role, balance }>` | Aktif |
| `POST` | `/api/admin/topup` | Header: `Idempotency-Key: <uuid>`<br/>Body: `{ toEmail, amount, note? }` | `201` (baru) / `200` (replay)<br/>`{ transaction, replayed }` | Aktif |
| `GET` | `/api/admin/transactions` | Query (opsional): `?type=TOPUP\|TRANSFER` | `200` `Array<{ id, type, amount, note, idempotencyKey, fromUserId, toUserId, createdAt, fromUser: { name } \| null, toUser: { name } }>` (maks. 200 terbaru) | Aktif |

---

## 6. Menjalankan Lokal dengan Docker Desktop (`docker compose`)

### 6.1 Prasyarat
- **Docker Desktop** terinstall dan status **Running**.
- Port `5432` (PostgreSQL), `3000` (Backend API), dan `5173` (Frontend React) tidak sedang dipakai aplikasi lain.

### 6.2 Langkah Menjalankan (1 Perintah)

1. Masuk ke folder root repository:
   ```powershell
   cd "D:\Binus\IT Division\Final Project\ITAT\dompet-digital-kampus"
   ```
2. Salin `.env.example` menjadi `.env` (jika belum ada) dan isi password lokal + `JWT_SECRET`:
   ```powershell
   Copy-Item .env.example .env
   ```
   Contoh isi `.env` untuk development lokal (**jangan pernah commit `.env` ke Git**; lihat juga `README.md` untuk panduan lengkap Docker & manual):
   ```env
   POSTGRES_PASSWORD=dompet_local_dev
   JWT_SECRET=dompet-digital-kampus-local-dev-secret-2026
   POSTGRES_PORT=5432
   CORS_ORIGIN=http://localhost:5173
   VITE_API_URL=http://localhost:3000/api
   ```
3. Build dan jalankan seluruh container (`db`, `backend`, `frontend`):
   ```powershell
   docker compose up -d --build
   ```
   Saat pertama kali menyala, container `backend` otomatis menunggu PostgreSQL `healthy`, lalu menjalankan `npx prisma migrate deploy`, `npm run db:seed` (idempotent), dan menyalakan server Express.

### 6.3 URL Layanan Lokal

| Layanan | URL | Keterangan |
|---|---|---|
| **Frontend Web (Desktop & Mobile)** | http://localhost:5173 | Aplikasi React + Material Design 3 |
| **Login** | http://localhost:5173/login | Login bersama (`USER` & `ADMIN`) |
| **Backend Health Check** | http://localhost:3000/api/health | Mengembalikan `{"status":"ok"}` |
| **Swagger / OpenAPI Docs** | http://localhost:3000/api/docs | Dokumentasi & uji endpoint interaktif |
| **PostgreSQL 16** | `localhost:5432` (`app` / `app_db`) | Database lokal dengan volume persisten `pgdata` |

### 6.4 Akun Demo (Hasil Seed Otomatis)
Semua akun menggunakan password **`password123`**:

| Role | Email | Saldo Awal |
|---|---|---|
| **Admin** | `admin@demo.test` | - |
| **Pengguna** | `user1@demo.test` | Rp100.000 |
| **Pengguna** | `user2@demo.test` | Rp50.000 |
| **Pengguna (Kantin)** | `kantin@demo.test` | Rp0 |

### 6.5 Perintah Operasional Docker

```powershell
# Cek status semua container & healthcheck
docker compose ps

# Lihat log real-time seluruh service
docker compose logs -f

# Rebuild khusus frontend setelah ubah kode UI
docker compose up -d --build frontend

# Hentikan container (data database tetap tersimpan di volume pgdata)
docker compose down

# Hentikan container DAN reset database dari nol
docker compose down -v
docker compose up -d --build
```

---

## 7. Panduan Pengujian Manual (Desktop, Mobile & Dark Mode)

1. Buka http://localhost:5173/login dan login menggunakan `admin@demo.test` / `password123`.
2. **Redirect otomatis:** Setelah login admin, aplikasi langsung membuka `/admin/topup` tanpa halaman Beranda.
3. **Uji Web Desktop:**
   - Pastikan Navigation Drawer kiri tampil dengan 3 menu fokus (`Top Up`, `Semua Transaksi`, `Pengguna`).
   - Cek halaman **Top Up**, **Semua Transaksi**, dan **Pengguna** dalam tampilan tabel M3.
4. **Uji Web Mobile:**
   - Tekan `F12` di browser -> klik **Toggle Device Toolbar** (`Ctrl+Shift+M`) -> pilih preset **iPhone 14 Pro** (`390x844`) atau **Pixel 7** (`412x915`).
   - Pastikan Navigation Drawer berganti menjadi **Top App Bar** (atas) + **Bottom Navigation Bar** (bawah) dengan 3 tab admin dan active indicator pill M3.
   - Pastikan halaman **Pengguna**, **Top Up**, dan **Semua Transaksi** tampil sebagai kartu bertumpuk tanpa horizontal scroll/terpotong.
5. **Uji Light Mode & Dark Mode:**
   - Klik tombol toggle tema di halaman Login atau di `AccountMenu` pada Top App Bar (Desktop/Mobile), lalu refresh (`F5`) untuk memastikan preferensi tersimpan.
6. **Uji Proteksi Role:**
   - Logout, lalu login sebagai `user1@demo.test` / `password123`.
   - Aplikasi otomatis diarahkan ke `/saldo` dan menu admin tidak tampil.

---

## 8. Troubleshooting Umum

| Masalah | Penyebab | Solusi |
|---|---|---|
| `POSTGRES_PASSWORD: Isi POSTGRES_PASSWORD di file .env` | File `.env` di root repo belum dibuat | Jalankan `Copy-Item .env.example .env` lalu isi `POSTGRES_PASSWORD` dan `JWT_SECRET` |
| `Bind for 0.0.0.0:5432 failed: port is already allocated` | PostgreSQL lokal sedang memakai port 5432 | Matikan service PostgreSQL lokal, hentikan container lama (`docker compose down`), atau ubah `POSTGRES_PORT` di `.env` (mis. `5440`) |
| Perubahan kode frontend tidak terlihat di container | Image Docker frontend belum di-rebuild | Jalankan `docker compose up -d --build frontend` |
