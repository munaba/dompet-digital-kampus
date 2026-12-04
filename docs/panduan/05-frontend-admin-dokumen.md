# 05. Frontend Admin + Dokumen

Tugasmu: dua halaman admin, lalu memimpin penyusunan dokumen arsitektur, rencana kerja, dan video demo.

Baca dulu bagian "Konsep singkat React" dan "JavaScript atau TypeScript?" di `04-frontend-pengguna.md`. Halaman admin boleh ditulis sebagai `.tsx`.

## Halaman Top Up
File: `frontend/src/pages/AdminTopup.jsx`. Endpoint: `POST /admin/topup` (dibuat Role 2).

Langkah:
1. Salin seluruh isi `pages/Pay.jsx` ke `AdminTopup.jsx`.
2. Ganti nama fungsi menjadi `AdminTopup`, endpoint menjadi `'/admin/topup'`, judul dan teks tombol menjadi "Top Up".
3. Ganti nilai awal email menjadi `''` (admin mengetik email pengguna).
4. Pesan sukses: "Top up {rupiah(amount)} ke {email} berhasil".
5. Bonus: di bawah form, tampilkan tabel pengguna + saldo (pola dari `AdminUsers.jsx`), dan ambil ulang setelah top up berhasil.

Top up juga memakai Idempotency-Key (`keyRef`), karena admin pun bisa klik dua kali.

## Halaman Semua Transaksi
File: `frontend/src/pages/AdminTransactions.jsx`. Endpoint: `GET /admin/transactions` (dibuat Role 2).

Langkah:
1. Salin pola `AdminUsers.jsx` (useEffect + api + loading/error/tabel).
2. Kolom: **Waktu | Jenis | Dari | Ke | Jumlah | Catatan**
   - Dari: `t.fromUser?.name ?? '-'` (top up tidak punya pengirim)
   - Ke: `t.toUser.name`
   - Waktu: `tanggal(t.createdAt)`, Jumlah: `rupiah(t.amount)`
3. Bonus: `<select>` filter jenis (Semua / TOPUP / TRANSFER), plus total uang di bawah tabel.

## Dokumen arsitektur (PDF)

Draft lengkap ada di `docs/arsitektur-draft.md`. Tugasmu **menyusun** PDF-nya, tapi setiap bagian ditulis ulang oleh pemiliknya dengan kata-kata sendiri (karena penilai bisa bertanya ke siapa saja).

| Bagian dokumen (wajib menurut soal) | Penulis |
|---|---|
| Diagram arsitektur | Role 5 |
| Flow / sequence diagram seluruh alur, termasuk kasus khusus | Role 5 + Role 1 |
| ERD | Role 3 |
| Daftar endpoint API | Role 2 |
| Alasan memilih tech stack | Role 1 + Role 3 |
| Cara menyelesaikan kasus khusus | Role 1 |
| Keterbatasan + rencana kalau pengguna 100x | Role 1 |

Cara membuat diagram: salin blok ` ```mermaid ` dari draft ke https://mermaid.live, rapikan, lalu **Actions → PNG**. Susun di Google Docs atau Word, lalu export PDF.

## Rencana kerja

Soal meminta: daftar task, **siapa** yang mengerjakan, **rencana vs realisasi** waktu. Paling mudah dengan **GitHub Projects** di repo kita:
1. Repo → tab **Projects** → New project → template **Board**
2. Tambah field: `Assignee`, `Rencana selesai` (date), `Realisasi selesai` (date)
3. Buat kartu untuk setiap TODO di panduan ini
4. Setiap kali tugas selesai, isi "Realisasi selesai" dan pindahkan ke kolom Done
5. Saat mengumpulkan: ubah visibility project menjadi **Public** supaya panitia bisa membuka tanpa minta akses

## Video demo (5–10 menit)

Naskah usulan:

| Menit | Isi | Siapa |
|---|---|---|
| 0:00 | Perkenalan kelompok + tema | Role 5 |
| 0:45 | Arsitektur singkat (tunjukkan diagram) | Role 5 |
| 1:30 | Login **admin**: top up saldo user1, lihat semua transaksi | Role 5 |
| 3:00 | Login **user1**: lihat saldo, bayar ke kantin, lihat riwayat | Role 4 |
| 4:00 | Pengguna mencoba membuka halaman admin, ditolak | Role 2 |
| 4:30 | **Kasus khusus**: Network Slow 3G + klik berkali-kali, lalu `npm run demo:double-pay` (2 request identik bersamaan, saldo terpotong sekali) | Role 1 |
| 6:00 | Jalankan `npm test`, tunjukkan 6 test kasus khusus lulus | Role 1 |
| 7:00 | Penutup: keterbatasan + rencana skala 100x | Role 1 |

Rekam dengan OBS Studio atau Xbox Game Bar (`Win+G`). Upload ke YouTube (unlisted) atau Google Drive dengan akses **"siapa pun yang memiliki link"**.

## Selesai kalau
- [ ] Halaman Top Up dan Semua Transaksi jalan, error tampil jelas
- [ ] PDF arsitektur lengkap (7 bagian di tabel)
- [ ] Board rencana kerja terisi dan public
- [ ] Video 5–10 menit, link bisa dibuka tanpa minta akses
