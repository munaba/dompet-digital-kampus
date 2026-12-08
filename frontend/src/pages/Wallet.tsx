// Halaman Saldo & Riwayat. Pemilik: Role 4 (Frontend Pengguna).
// Panduan: docs/panduan/04-frontend-pengguna.md bagian "Halaman Saldo & Riwayat"
//
// Endpoint yang dipakai (dibuat Role 2):
//   GET /wallet               -> { balance }
//   GET /wallet/transactions  -> [ { id, type, amount, note, createdAt, direction, counterparty } ]
// Selama backend belum jadi, halaman ini akan menampilkan pesan "Belum dibuat: ..." dari backend.
// Itu normal.
import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { rupiah, tanggal } from '../format.js';

export default function Wallet() {
  const [balance, setBalance] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/wallet')
      .then((data) => setBalance(data.balance))
      .catch((err) => setError(err.message));
    // TODO(Role 4): ambil juga riwayat dari GET /wallet/transactions dan simpan di state
  }, []);

  return (
    <>
      <h1>Saldo Saya</h1>
      {error && <p className="error" role="alert">{error}</p>}
      <p className="big">{balance === null ? '...' : rupiah(balance)}</p>

      <h2>Riwayat Transaksi</h2>
      {/* TODO(Role 4): tabel riwayat. Kolom: Tanggal | Jenis | Dari/Ke | Jumlah | Catatan
          - Pakai tanggal(t.createdAt) dan rupiah(t.amount) dari ../format.js
          - Uang masuk tampilkan "+", uang keluar tampilkan "-"
          - Kalau kosong, tampilkan "Belum ada transaksi"
          Contoh pola tabel: pages/AdminUsers.jsx */}
      <p className="muted">Belum dibuat.</p>
    </>
  );
}
