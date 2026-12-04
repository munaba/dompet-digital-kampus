# 04. Frontend Pengguna

Tugasmu: halaman yang dipakai mahasiswa, yaitu Saldo & Riwayat, dan merapikan halaman Bayar.

## Konsep singkat React (baca dulu)

```jsx
const [balance, setBalance] = useState(null); // "state": data yang bisa berubah. Ubah pakai setBalance(...)

useEffect(() => {
  // jalan SEKALI saat halaman dibuka -> tempat mengambil data dari backend
  api('/wallet').then((data) => setBalance(data.balance)).catch((err) => setError(err.message));
}, []);

return <p>{balance}</p>; // tampilan; otomatis diperbarui kalau state berubah
```

Aturan di project ini:
- Panggil backend **hanya** lewat `api()` dari `src/api.js`. Fungsi itu sudah menempelkan token login dan mengubah error backend menjadi `err.message`.
- Tampilkan error dengan `<p className="error" role="alert">{error}</p>`.
- Format uang dengan `rupiah(n)`, tanggal dengan `tanggal(iso)` dari `src/format.js`.
- Halaman baru didaftarkan di `PAGES` di `src/App.jsx` (menu ikut otomatis).
- Contoh lengkap pola halaman: `src/pages/AdminUsers.jsx`.

Tutorial React resmi (bahasa Inggris, singkat): https://react.dev/learn

### JavaScript atau TypeScript?
Keduanya boleh dan bisa dicampur dalam project yang sama:
- File `.jsx`: JavaScript biasa. Pilih ini kalau baru belajar.
- File `.tsx`: TypeScript. Contoh: `useState<Tx[]>([])` dengan `type Tx = { id: number; amount: number }`.
- Mengubah halaman dari `.jsx` ke `.tsx`: ganti ekstensi file, lalu sesuaikan `import` di `src/App.jsx`.
- Cek error tipe: `npm run typecheck` di folder `frontend`. Aplikasi tetap bisa jalan walaupun ada error tipe, tapi sebaiknya dibereskan sebelum PR.
- File yang sudah ada tidak perlu diubah ke TypeScript.

## Halaman Saldo & Riwayat
File: `frontend/src/pages/Wallet.jsx`. Endpoint dibuat Role 2, jadi selama belum jadi akan muncul pesan "Belum dibuat". Koordinasi dengan Role 2.

Langkah:
1. Saldo sudah diambil. Cek tampilannya setelah Role 2 selesai.
2. Tambah state `const [txs, setTxs] = useState(null);`
3. Di `useEffect`, ambil `api('/wallet/transactions').then(setTxs)`.
4. Ganti `<p className="muted">Belum dibuat.</p>` dengan tabel:
   - Kolom: **Tanggal | Keterangan | Jumlah | Catatan**
   - Keterangan: `t.direction === 'IN' ? 'Dari ' + t.counterparty : 'Ke ' + t.counterparty`
   - Jumlah: `(t.direction === 'IN' ? '+' : '-') + rupiah(t.amount)`, warna hijau untuk masuk dan merah untuk keluar (tambah class di `index.css`)
   - Kalau `txs.length === 0`, tampilkan "Belum ada transaksi"
5. Selama data belum datang (`txs === null`), tampilkan "Memuat...".

## Halaman Bayar (sudah jalan, tinggal dirapikan)
File: `frontend/src/pages/Pay.jsx`

**Jangan ubah logika `keyRef` dan `sending`.** Itu bagian dari solusi kasus khusus:
- `keyRef` menyimpan Idempotency-Key. Kalau bayar gagal dan pengguna menekan lagi, key-nya sama, jadi backend tidak memotong dua kali.
- `sending` men-disable tombol selama request berjalan.

TODO:
1. Tampilkan saldo saat ini di atas form (`GET /wallet`), dan ambil ulang setelah bayar berhasil.
2. (Opsional) Tombol cepat "Bayar ke Kantin" yang mengisi email `kantin@demo.test`.

### Cara mendemokan klik dua kali (untuk video)
1. **Dari sisi pengguna**: di Chrome tekan F12 → tab **Network** → ubah "No throttling" menjadi **Slow 3G**. Tekan "Bayar" lalu klik lagi berkali-kali: tombol terkunci, saldo terpotong sekali.
2. **Bukti backend** (lebih penting, karena tombol terkunci membuat request kedua tidak pernah terkirim dari browser): di folder `backend` jalankan `npm run demo:double-pay`. Script ini mengirim dua request identik secara bersamaan langsung ke backend, lalu menunjukkan saldo hanya terpotong sekali.

## Selesai kalau
- [ ] Saldo dan riwayat tampil benar (cek: setelah bayar, riwayat bertambah 1 baris)
- [ ] Error backend (mis. "Saldo tidak cukup") tampil jelas
- [ ] Menu pengguna tidak menampilkan menu admin (sudah otomatis, cek saja)
