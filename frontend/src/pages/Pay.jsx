// Halaman Bayar / Kirim saldo. Pemilik: Role 4 (Frontend Pengguna).
// Panduan: docs/panduan/04-frontend-pengguna.md bagian "Halaman Bayar"
//
// Logika anti klik dua kali di sisi frontend SUDAH JADI (lihat keyRef dan sending).
// Yang perlu kamu kerjakan ditandai TODO.
import { useRef, useState } from 'react';
import { api } from '../api.js';
import { rupiah } from '../format.js';

export default function Pay() {
  const [toEmail, setToEmail] = useState('kantin@demo.test');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);

  // Satu key untuk satu "niat bayar". Kalau request gagal karena sinyal dan dicoba lagi,
  // key-nya TETAP sama, jadi backend tahu ini request yang sama dan tidak memotong dua kali.
  // Key baru dibuat hanya setelah pembayaran berhasil atau isi form diubah.
  const keyRef = useRef(null);
  const resetKey = () => (keyRef.current = null);

  async function onSubmit(e) {
    e.preventDefault();
    if (sending) return; // pengaman tambahan: abaikan klik saat masih memproses
    keyRef.current ||= crypto.randomUUID();
    setSending(true);
    setError('');
    setSuccess(null);
    try {
      const result = await api('/wallet/transfer', {
        method: 'POST',
        headers: { 'Idempotency-Key': keyRef.current },
        body: { toEmail, amount: Number(amount), note: note || undefined },
      });
      setSuccess(result.transaction);
      resetKey();
      setAmount('');
      setNote('');
    } catch (err) {
      setError(err.message); // key TIDAK direset: tombol "Bayar" lagi = request yang sama
    } finally {
      setSending(false);
    }
  }

  const onChange = (setter) => (e) => {
    setter(e.target.value);
    resetKey(); // isi berubah = niat bayar baru
  };

  return (
    <>
      <h1>Bayar</h1>
      <form onSubmit={onSubmit} className="card">
        <label>
          Email penerima
          <input type="email" value={toEmail} onChange={onChange(setToEmail)} required />
        </label>
        <label>
          Jumlah (Rp)
          <input type="number" min="1" step="1" value={amount} onChange={onChange(setAmount)} required />
        </label>
        <label>
          Catatan (opsional)
          <input value={note} onChange={onChange(setNote)} maxLength={100} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        {success && (
          <p className="success" role="status">
            Berhasil membayar {rupiah(success.amount)}.
          </p>
        )}
        <button disabled={sending}>{sending ? 'Memproses...' : 'Bayar'}</button>
      </form>
      {/* TODO(Role 4): tampilkan saldo saat ini di atas form (GET /wallet), dan refresh setelah bayar berhasil */}
      {/* TODO(Role 4): ganti input email dengan pilihan penerima yang lebih ramah, atau biarkan */}
    </>
  );
}
