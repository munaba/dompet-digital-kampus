# Catatan Frontend

Frontend dibuat dengan React, TypeScript, dan Vite. Tampilannya memakai Tailwind CSS v4 dengan gaya Material Design 3. Cara menjalankan aplikasi (Docker dan manual), akun demo, dan solusi kalau error ada di [README](../README.md). Daftar endpoint ada di [dokumen arsitektur](arsitektur-draft.md) bagian 4.

## Halaman

| Alamat | Role | Isi | File |
|---|---|---|---|
| `/login` | semua | Login untuk admin dan pengguna | `Login.tsx` |
| `/saldo` | USER | Saldo, total uang masuk dan keluar, 50 transaksi terbaru | `Wallet.tsx` |
| `/bayar` | USER | Kirim saldo ke kantin atau pengguna lain | `Pay.tsx` |
| `/admin/topup` | ADMIN | Isi saldo, daftar pengguna dan saldonya | `AdminTopup.tsx` |
| `/admin/transaksi` | ADMIN | Maksimal 200 transaksi terbaru, bisa dicari dan difilter per jenis | `AdminTransactions.tsx` |
| `/admin/users` | ADMIN | Daftar pengguna, bisa dicari dan difilter per role | `AdminUsers.tsx` |

Setelah login, admin langsung masuk ke halaman Top Up dan pengguna ke halaman Saldo. Menu lain tidak tampil kalau role-nya tidak cocok. Pembatasan yang sebenarnya tetap ada di backend, jadi pengguna yang memanggil endpoint admin mendapat `403`.

Ganti tema, ubah password, dan keluar ada di menu akun di kanan atas (`AccountMenu.tsx`).

## Cara frontend mencegah bayar dobel

Halaman Bayar dan Top Up memakai cara yang sama:

1. Satu niat bayar mendapat satu UUID, yang disimpan di `keyRef` dan dikirim lewat header `Idempotency-Key`.
2. Tombol terkunci selama request berjalan.
3. Kalau request gagal, key tidak diganti. Saat tombol ditekan lagi, backend tahu itu request yang sama.
4. Key baru dibuat setelah pembayaran berhasil atau isi form diubah.

Tombol yang terkunci hanya mengurangi klik dobel. Yang menjamin saldo terpotong sekali adalah backend dan database.

## Panggilan ke backend

Semua request lewat `src/api.js`. File ini menambahkan token login dan mengubah error dari backend menjadi pesan yang bisa langsung ditampilkan halaman. Kalau backend membalas `401` saat pengguna sudah login, data login dihapus dan pengguna kembali ke halaman login.

## Tampilan

- Warna, sudut, dan bayangan diatur di `src/index.css`. Warna utamanya biru `#008FD5` dengan aksen oranye `#F29100`.
- Mode terang atau gelap mengikuti pengaturan perangkat, kecuali pengguna memilih sendiri. Pilihannya disimpan di browser (`src/theme.ts`).
- Mulai lebar 768px, menu ada di samping dan data tampil sebagai tabel. Di bawah itu, menu pindah ke bawah layar dan data tampil sebagai kartu.

## Cek manual

1. Login sebagai `admin@demo.test`. Halaman Top Up harus langsung terbuka.
2. Isi saldo `user1@demo.test`, lalu cek transaksinya di Semua Transaksi.
3. Login sebagai `user1@demo.test`. Menu admin tidak boleh tampil.
4. Bayar ke kantin, lalu cek saldo dan riwayatnya.
5. Tekan F12, pilih ukuran HP, dan pastikan tidak ada halaman yang perlu digeser ke samping.
6. Ganti tema, muat ulang halaman, dan pastikan temanya tetap.
