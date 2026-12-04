# 00. Mulai di sini (WAJIB dibaca semua anggota)

Panduan ini untuk yang belum pernah mengerjakan project web bareng. Ikuti dari atas ke bawah.

## 1. Gambaran project dalam 1 menit

Kita membuat **Dompet Digital Kampus**: mahasiswa bayar di kantin pakai saldo digital.

```
[Browser]  --HTTP/JSON-->  [Backend API]  --SQL-->  [PostgreSQL]
 frontend/                  backend/                  docker-compose.yml
 React (port 5173)          Express (port 3000)       (port 5432)
```

- **Frontend** = tampilan yang dibuka di browser. Tidak menyimpan data, hanya memanggil backend.
- **Backend** = aturan bisnis (siapa boleh apa, saldo cukup atau tidak) dan bicara ke database.
- **Database** = tempat data tersimpan (pengguna, saldo, transaksi).

**Kasus khusus** yang paling dinilai: tombol "Bayar" tertekan dua kali karena sinyal lemah, tapi saldo hanya boleh terpotong **sekali**. Ini sudah dibuat dan sudah ada test-nya (`backend/tests/wallet.db.test.js`). Semua anggota wajib bisa menjelaskannya secara singkat, karena bisa ditanya saat penilaian. Baca bagian "Kasus khusus" di `01-lead-backend-inti.md`.

## 2. Status kerangka

| Bagian | Status |
|---|---|
| Login + role (admin/pengguna), menu sesuai role | ✅ Jadi |
| Format error seragam, validasi input, Swagger | ✅ Jadi |
| Database: tabel, migration, seed akun demo | ✅ Jadi |
| **Bayar/transfer anti klik dua kali + test** | ✅ Jadi |
| Halaman Bayar (frontend) | ✅ Jadi, ada TODO kecil |
| Endpoint saldo, riwayat, top up, semua transaksi | ⬜ TODO Role 2 |
| Halaman saldo & riwayat | ⬜ TODO Role 4 |
| Halaman top up & semua transaksi (admin) | ⬜ TODO Role 5 |
| Dokumen arsitektur PDF, rencana kerja, video | ⬜ TODO Role 5 + semua |
| Docker untuk seluruh app, CI (bonus) | ⬜ TODO Role 3 |

Cari tulisan `TODO(Role N)` di kode untuk menemukan bagian kamu. Di VS Code: tekan `Ctrl+Shift+F`, lalu ketik `TODO(Role 2)`.

## 3. Install alat (sekali saja)

1. **Node.js 20 LTS atau lebih baru**: https://nodejs.org. Cek di terminal: `node -v`
2. **Git**: https://git-scm.com. Cek: `git --version`
3. **Docker Desktop**: https://www.docker.com/products/docker-desktop. Buka aplikasinya dan tunggu sampai statusnya "running".
4. **VS Code**: https://code.visualstudio.com. Extension yang disarankan: *Prisma*, *ES7 React snippets*.
5. Akun **GitHub**, lalu minta Lead mengundangmu ke repo.

## 4. Menjalankan project pertama kali

Ikuti bagian "Cara menjalankan" di `README.md` (di folder paling atas). Kalau berhasil:

- http://localhost:5173 menampilkan halaman login
- Login `user1@demo.test` / `password123`, buka menu **Bayar**, bayar 15000 ke `kantin@demo.test`. Seharusnya berhasil.
- http://localhost:3000/api/docs menampilkan Swagger

Menu lain yang belum dibuat akan menampilkan pesan merah "Belum dibuat: ...". Itu normal: kitalah yang akan mengisinya.

## 5. Cara kerja dengan Git (ikuti persis)

Aturan utama: **jangan pernah push langsung ke `main`**.

```bash
# Sebelum mulai mengerjakan apa pun
git checkout main
git pull origin main

# Buat cabang untuk tugasmu (nama pendek, tanpa spasi)
git checkout -b fitur/halaman-riwayat

# ... ngoding ...

# Simpan pekerjaan (boleh sering)
git add .
git commit -m "Tambah tabel riwayat transaksi"

# Kirim ke GitHub
git push -u origin fitur/halaman-riwayat
```

Lalu buka GitHub, klik **Compare & pull request**, isi deskripsi singkat, minta review ke Lead. Setelah disetujui, klik **Merge**.

Tips:
- Satu cabang untuk satu tugas kecil. Lebih baik 5 PR kecil daripada 1 PR raksasa.
- Pesan commit dalam bahasa biasa: apa yang kamu ubah.
- **Jangan commit file `.env`** (sudah diblokir oleh `.gitignore`, jangan dipaksa).

## 6. Kalau error

| Masalah | Solusi |
|---|---|
| `@prisma/client did not initialize yet` | Di folder `backend`: `npx prisma generate` |
| `Can't reach database server` | Docker Desktop belum jalan, atau `docker compose up -d` belum dijalankan |
| `JWT_SECRET belum diisi` | File `backend/.env` belum dibuat. Salin dari `backend/.env.example` |
| Frontend: `esbuild ... ENOENT` saat `npm install` | Path folder terlalu panjang di Windows. Pindahkan project ke folder pendek, mis. `C:\dompet` |
| Port 5432 sudah dipakai | Ada PostgreSQL lain yang jalan. Matikan, atau ganti port di `docker-compose.yml` dan `DATABASE_URL` |
| Halaman menampilkan "Tidak bisa terhubung ke server" | Backend belum jalan (`npm run dev` di folder `backend`) |
| Bingung | Tanya di grup dengan menyertakan **screenshot error lengkap** dan langkah yang kamu lakukan |

## 7. Panduan per role

- `01-lead-backend-inti.md`: Lead + Backend inti
- `02-backend.md`: Backend
- `03-database-devops.md`: Database & DevOps
- `04-frontend-pengguna.md`: Frontend pengguna
- `05-frontend-admin-dokumen.md`: Frontend admin + dokumen
- `../arsitektur-draft.md`: draft isi dokumen arsitektur (dengan diagram)
