// Halaman Bayar / Kirim saldo. Pemilik: Role 4 (Frontend Pengguna).
// Panduan: docs/panduan/04-frontend-pengguna.md bagian "Halaman Bayar"

// keyRef + sending mencegah saldo terpotong dua kali kalau tombol Bayar tertekan ulang (lihat docs/arsitektur-draft.md bagian 6).
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { api } from '../api.js';
import { rupiah } from '../format.js';
import BalanceCard from '../components/BalanceCard.tsx';
import { CheckCircleIcon, ErrorIcon, PaymentsIcon } from '../components/Icons.tsx';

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

type WalletResponse = {
  balance: number;
};

type SuccessInfo = {
  amount: number;
  to: string;
  replayed: boolean;
};

const CANTEEN_EMAIL = 'kantin@demo.test';
const QUICK_AMOUNTS = [5000, 10000, 15000, 25000];

export default function Pay() {
  const [toEmail, setToEmail] = useState(CANTEEN_EMAIL);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState<SuccessInfo | null>(null);

  // Saldo saat ini (GET /wallet). Kalau gagal dimuat, form tetap bisa dipakai.
  const [balance, setBalance] = useState<number | null>(null);
  const [balanceFailed, setBalanceFailed] = useState(false);

  // Satu key untuk satu "niat bayar". Kalau request gagal karena sinyal dan dicoba lagi,
  // key-nya TETAP sama, jadi backend tahu ini request yang sama dan tidak memotong dua kali.
  // Key baru dibuat hanya setelah pembayaran berhasil atau isi form diubah.
  const keyRef = useRef<string | null>(null);
  const resetKey = () => {
    keyRef.current = null;
  };

  const loadBalance = useCallback(async () => {
    try {
      const data = await api<WalletResponse>('/wallet');
      setBalance(data.balance);
      setBalanceFailed(false);
    } catch {
      setBalanceFailed(true);
    }
  }, []);

  useEffect(() => {
    void loadBalance();
  }, [loadBalance]);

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
      setSuccess({
        amount: result.transaction.amount,
        to: toEmail,
        replayed: Boolean(result.replayed),
      });
      resetKey();
      setAmount('');
      setNote('');
      void loadBalance(); // saldo di atas form diperbarui setelah bayar berhasil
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

  // Tombol cepat (penerima atau nominal) juga mengubah isi form, jadi key ikut direset.
  const pick = (setter: (value: string) => void, value: string) => {
    setter(value);
    resetKey();
  };

  const overBalance = balance !== null && Number(amount) > balance;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="m-0 text-2xl sm:text-3xl font-bold tracking-tight text-on-surface">Bayar</h1>
        <p className="m-0 text-sm text-on-surface-variant">
          Kirim saldo ke kantin atau pengguna lain. Tekan sekali saja, tombol akan terkunci selama diproses.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
        {/* Saldo: tampil di atas form pada layar kecil */}
        <div className="lg:col-span-2 lg:order-2">
          <BalanceCard balance={balance} failed={balanceFailed} label="Saldo kamu sekarang" compact />
        </div>

        <section
          aria-labelledby="form-bayar-heading"
          className="lg:col-span-3 lg:order-1 rounded-m3-lg bg-surface-container-lowest border border-outline-variant p-5 sm:p-6 shadow-elevation-1"
        >
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0">
              <PaymentsIcon className="w-5 h-5" />
            </div>
            <h2 id="form-bayar-heading" className="m-0 text-lg font-semibold text-on-surface">
              Detail pembayaran
            </h2>
          </div>

          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="pay-email" className="block text-sm font-medium text-on-surface">
                Email penerima
              </label>
              <input
                id="pay-email"
                type="email"
                className="m3-input"
                value={toEmail}
                onChange={onChange(setToEmail)}
                required
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => pick(setToEmail, CANTEEN_EMAIL)}
                  className={[
                    'px-3 py-1.5 rounded-m3-sm text-xs font-medium border transition-colors',
                    toEmail.trim().toLowerCase() === CANTEEN_EMAIL
                      ? 'bg-primary-container text-on-primary-container border-primary'
                      : 'bg-surface-container-low text-on-surface border-outline-variant hover:bg-surface-container',
                  ].join(' ')}
                >
                  Bayar ke Kantin
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="pay-amount" className="block text-sm font-medium text-on-surface">
                Jumlah (Rp)
              </label>
              <input
                id="pay-amount"
                type="number"
                className="m3-input tabular-nums"
                min={1}
                step={1}
                placeholder="15000"
                value={amount}
                onChange={onChange(setAmount)}
                required
              />
              <div className="flex flex-wrap gap-2" role="group" aria-label="Pilihan nominal cepat">
                {QUICK_AMOUNTS.map((preset) => {
                  const active = Number(amount) === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => pick(setAmount, String(preset))}
                      className={[
                        'px-3 py-1.5 rounded-m3-sm text-xs font-medium border transition-colors',
                        active
                          ? 'bg-primary-container text-on-primary-container border-primary'
                          : 'bg-surface-container-low text-on-surface border-outline-variant hover:bg-surface-container',
                      ].join(' ')}
                    >
                      {rupiah(preset)}
                    </button>
                  );
                })}
              </div>
              {overBalance && (
                <p className="m-0 text-xs text-error">
                  Jumlah ini lebih besar dari saldo kamu, jadi pembayaran akan ditolak.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <label htmlFor="pay-note" className="block text-sm font-medium text-on-surface">
                Catatan <span className="text-on-surface-variant font-normal">(opsional)</span>
              </label>
              <input
                id="pay-note"
                type="text"
                className="m3-input"
                maxLength={100}
                placeholder="Mis. Nasi ayam dan es teh"
                value={note}
                onChange={onChange(setNote)}
              />
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-m3-md bg-error-container text-on-error-container px-3.5 py-3 text-sm"
              >
                <ErrorIcon className="w-5 h-5 shrink-0 mt-0.5 text-error" />
                <div className="min-w-0">
                  <div className="font-semibold">Pembayaran belum berhasil</div>
                  <div className="mt-0.5 break-words">{error}</div>
                  <div className="mt-1 text-xs opacity-90">
                    Aman untuk menekan Bayar lagi: saldo tidak akan terpotong dua kali.
                  </div>
                </div>
              </div>
            )}

            {success && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-m3-md bg-success-container text-on-success-container px-3.5 py-3 text-sm"
              >
                <CheckCircleIcon className="w-5 h-5 shrink-0 mt-0.5 text-success" />
                <div className="min-w-0">
                  <div className="font-semibold break-words">
                    Berhasil membayar {rupiah(success.amount)} ke {success.to}
                  </div>
                  {success.replayed && (
                    <div className="mt-0.5 text-xs opacity-90">
                      Permintaan ini sudah pernah diproses, jadi saldo tidak dipotong lagi.
                    </div>
                  )}
                </div>
              </div>
            )}

            <button type="submit" disabled={sending} className="m3-btn-filled w-full py-3 text-sm">
              <PaymentsIcon className="w-5 h-5" />
              <span>{sending ? 'Memproses...' : 'Bayar'}</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
