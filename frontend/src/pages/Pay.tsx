// Halaman Bayar / Kirim saldo. Pemilik: Role 4 (Frontend Pengguna).
// Panduan: docs/panduan/04-frontend-pengguna.md bagian "Halaman Bayar"
//
// Logika anti klik dua kali di sisi frontend SUDAH JADI (lihat keyRef dan sending).
// Yang perlu kamu kerjakan ditandai TODO.
import { useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { api } from '../api.js';
import { rupiah } from '../format.js';

type TransferTransaction = {
  id: number;
  amount: number;
  note: string | null;
  createdAt: string;
};

type TransferResponse = {
  transaction: TransferTransaction;
  replayed?: boolean;
};

export default function Pay() {
  const [toEmail, setToEmail] = useState('kantin@demo.test');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState<TransferTransaction | null>(null);

  // Satu key untuk satu "niat bayar". Kalau request gagal karena sinyal dan dicoba lagi,
  // key-nya TETAP sama, jadi backend tahu ini request yang sama dan tidak memotong dua kali.
  // Key baru dibuat hanya setelah pembayaran berhasil atau isi form diubah.
  const keyRef = useRef<string | null>(null);
  const resetKey = () => {
    keyRef.current = null;
  };

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending) return; // pengaman tambahan: abaikan klik saat masih memproses
    keyRef.current ||= crypto.randomUUID();
    setSending(true);
    setError('');
    setSuccess(null);
    try {
      const result = await api<TransferResponse>('/wallet/transfer', {
        method: 'POST',
        headers: { 'Idempotency-Key': keyRef.current },
        body: { toEmail, amount: Number(amount), note: note || undefined },
      });
      setSuccess(result.transaction);
      resetKey();
      setAmount('');
      setNote('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Pembayaran gagal'); // key TIDAK direset: tombol "Bayar" lagi = request yang sama
    } finally {
      setSending(false);
    }
  }

  const onChange = (setter: (value: string) => void) => (e: ChangeEvent<HTMLInputElement>) => {
    setter(e.target.value);
    resetKey(); // isi berubah = niat bayar baru
  };

  return (
    <div className="space-y-4">
      <h1>Bayar</h1>
      <form onSubmit={onSubmit} className="card w-full">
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
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {success && (
          <p className="success" role="status">
            Berhasil membayar {rupiah(success.amount)}.
          </p>
        )}
        <button disabled={sending}>{sending ? 'Memproses...' : 'Bayar'}</button>
      </form>
      {/* TODO(Role 4): tampilkan saldo saat ini di atas form (GET /wallet), dan refresh setelah bayar berhasil */}
      {/* TODO(Role 4): ganti input email dengan pilihan penerima yang lebih ramah, atau biarkan */}
    </div>
  );
}
