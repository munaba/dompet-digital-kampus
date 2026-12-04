// Halaman Top Up (admin). Pemilik: Role 5 (Frontend Admin).
// Panduan: docs/panduan/05-frontend-admin-dokumen.md bagian "Halaman Top Up"
//
// Endpoint (dibuat Role 2): POST /admin/topup
//   header: Idempotency-Key   body: { toEmail, amount, note? }
//
// Langkah:
// 1. Salin struktur form dari pages/Pay.jsx (state, keyRef, onSubmit, sending, error, success).
// 2. Ganti endpoint menjadi '/admin/topup'.
// 3. Ganti judul dan teks tombol menjadi "Top Up".
// 4. Bonus: tampilkan daftar pengguna + saldo (GET /admin/users) di bawah form,
//    dan refresh setelah top up berhasil.
export default function AdminTopup() {
  return (
    <>
      <h1>Top Up Saldo</h1>
      <p className="muted">Belum dibuat. Ikuti langkah di komentar file ini.</p>
    </>
  );
}
