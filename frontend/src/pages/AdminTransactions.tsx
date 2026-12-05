// Halaman Semua Transaksi (admin). Pemilik: Role 5 (Frontend Admin).
// Panduan: docs/panduan/05-frontend-admin-dokumen.md bagian "Halaman Semua Transaksi"
//
// Endpoint (dibuat Role 2): GET /admin/transactions
//   -> [ { id, type, amount, note, createdAt, fromUser: { name } | null, toUser: { name } } ]
//
// Langkah:
// 1. Salin pola dari pages/AdminUsers.jsx (useEffect + api + loading/error/tabel).
// 2. Kolom: Waktu | Jenis | Dari | Ke | Jumlah | Catatan
//    - Dari: t.fromUser?.name ?? '-' (top up tidak punya pengirim)
//    - Pakai rupiah() dan tanggal() dari ../format.js
// 3. Bonus: filter jenis (Semua / TOPUP / TRANSFER) dengan <select>.
export default function AdminTransactions() {
  return (
    <>
      <h1>Semua Transaksi</h1>
      <p className="muted">Belum dibuat. Ikuti langkah di komentar file ini.</p>
    </>
  );
}
