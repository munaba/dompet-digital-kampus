// Halaman Saldo & Riwayat. Pemilik: Role 4 (Frontend Pengguna).
// Panduan: docs/panduan/04-frontend-pengguna.md bagian "Halaman Saldo & Riwayat"
//
// Endpoint yang dipakai (dibuat Role 2):
//   GET /wallet               -> { balance }
//   GET /wallet/transactions  -> [ { id, type, amount, note, createdAt, direction, counterparty } ]
// Selama backend belum jadi, halaman ini akan menampilkan pesan "Belum dibuat: ..." dari backend.
// Itu normal.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { api } from '../api.js';
import { rupiah, tanggal } from '../format.js';
import BalanceCard from '../components/BalanceCard.tsx';
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  ErrorIcon,
  PaymentsIcon,
  RefreshIcon,
} from '../components/Icons.tsx';

type WalletResponse = {
  balance: number;
};

type WalletTx = {
  id: number;
  type: 'TOPUP' | 'TRANSFER';
  amount: number;
  note: string | null;
  createdAt: string;
  direction: 'IN' | 'OUT';
  counterparty: string;
};

const errorText = (reason: unknown, fallback: string) =>
  reason instanceof Error ? reason.message : fallback;

// Teks kolom "Keterangan": "Dari X" untuk uang masuk, "Ke X" untuk uang keluar.
// Top up dari admin ditulis apa adanya ("Top up admin") supaya tidak terbaca "Dari Top up admin".
function keterangan(t: WalletTx): string {
  if (t.type === 'TOPUP') return t.counterparty;
  return (t.direction === 'IN' ? 'Dari ' : 'Ke ') + t.counterparty;
}

function DirectionBadge({ direction }: { direction: 'IN' | 'OUT' }) {
  const isIn = direction === 'IN';
  return (
    <span
      aria-hidden="true"
      className={[
        'w-9 h-9 rounded-full flex items-center justify-center shrink-0',
        isIn ? 'bg-success-container text-success' : 'bg-error-container text-error',
      ].join(' ')}
    >
      {isIn ? <ArrowDownLeftIcon className="w-5 h-5" /> : <ArrowUpRightIcon className="w-5 h-5" />}
    </span>
  );
}

export default function Wallet() {
  const [balance, setBalance] = useState<number | null>(null);
  const [txs, setTxs] = useState<WalletTx[] | null>(null);
  const [balanceError, setBalanceError] = useState('');
  const [txError, setTxError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setBalanceError('');
    setTxError('');
    // Dua permintaan jalan bersamaan; kalau salah satu gagal, yang lain tetap tampil.
    const [b, t] = await Promise.allSettled([
      api<WalletResponse>('/wallet'),
      api<WalletTx[]>('/wallet/transactions'),
    ]);
    if (b.status === 'fulfilled') setBalance(b.value.balance);
    else setBalanceError(errorText(b.reason, 'Gagal memuat saldo'));
    if (t.status === 'fulfilled') setTxs(t.value);
    else setTxError(errorText(t.reason, 'Gagal memuat riwayat transaksi'));
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const totals = useMemo(() => {
    let masuk = 0;
    let keluar = 0;
    for (const t of txs ?? []) {
      if (t.direction === 'IN') masuk += Number(t.amount || 0);
      else keluar += Number(t.amount || 0);
    }
    return { masuk, keluar };
  }, [txs]);

  // Pesan error yang sama (mis. keduanya "Tidak bisa terhubung ke server") cukup tampil sekali.
  const errors = Array.from(new Set([balanceError, txError].filter(Boolean)));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="m-0 text-2xl sm:text-3xl font-bold tracking-tight text-on-surface">Saldo Saya</h1>
          <p className="m-0 text-sm text-on-surface-variant">
            Saldo terkini dan 50 transaksi terakhir kamu.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="m3-btn-outlined text-xs self-start sm:self-auto"
        >
          <RefreshIcon className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Muat Ulang</span>
        </button>
      </div>

      {errors.length > 0 && (
        <div
          role="alert"
          className="rounded-m3-lg bg-error-container text-on-error-container p-4 flex items-start gap-3"
        >
          <ErrorIcon className="w-5 h-5 shrink-0 mt-0.5 text-error" />
          <div className="text-sm min-w-0">
            <div className="font-semibold">Sebagian data belum bisa dimuat</div>
            {errors.map((msg) => (
              <div key={msg} className="mt-0.5 break-words">
                {msg}
              </div>
            ))}
          </div>
        </div>
      )}

      <BalanceCard balance={balance} failed={Boolean(balanceError)}>
        <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3">
          <div className="rounded-m3-md bg-white/15 px-4 py-3">
            <div className="text-xs text-white/80">Uang masuk</div>
            <div className="mt-0.5 text-base sm:text-lg font-semibold tabular-nums break-words">
              {txs ? rupiah(totals.masuk) : '...'}
            </div>
          </div>
          <div className="rounded-m3-md bg-white/15 px-4 py-3">
            <div className="text-xs text-white/80">Uang keluar</div>
            <div className="mt-0.5 text-base sm:text-lg font-semibold tabular-nums break-words">
              {txs ? rupiah(totals.keluar) : '...'}
            </div>
          </div>
        </div>
      </BalanceCard>

      <section aria-labelledby="riwayat-heading" className="space-y-3">
        <h2 id="riwayat-heading" className="m-0 text-lg font-semibold text-on-surface">
          Riwayat Transaksi
        </h2>

        {/* Memuat */}
        {loading && !txs && !txError && (
          <div className="rounded-m3-lg bg-surface-container-lowest border border-outline-variant p-10 text-center text-sm text-on-surface-variant">
            Memuat...
          </div>
        )}

        {/* Kosong */}
        {txs && txs.length === 0 && (
          <div className="rounded-m3-lg bg-surface-container-lowest border border-outline-variant p-10 text-center space-y-3">
            <div className="text-base font-semibold text-on-surface">Belum ada transaksi</div>
            <p className="m-0 text-sm text-on-surface-variant">
              Pembayaran dan top up kamu akan muncul di sini.
            </p>
            <NavLink to="/bayar" className="m3-btn-tonal no-underline inline-flex">
              <PaymentsIcon className="w-4 h-4" />
              <span>Bayar sekarang</span>
            </NavLink>
          </div>
        )}

        {txs && txs.length > 0 && (
          <>
            {/* Tabel desktop (>= 768px) */}
            <div className="hidden md:block rounded-m3-lg bg-surface-container-lowest border border-outline-variant shadow-elevation-1 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="bg-surface-container-low text-on-surface-variant text-xs">
                      <th className="py-3.5 px-4 font-semibold">Tanggal</th>
                      <th className="py-3.5 px-4 font-semibold">Keterangan</th>
                      <th className="py-3.5 px-4 font-semibold text-right">Jumlah</th>
                      <th className="py-3.5 px-4 font-semibold">Catatan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {txs.map((t) => {
                      const isIn = t.direction === 'IN';
                      return (
                        <tr
                          key={t.id}
                          className="border-t border-outline-variant hover:bg-surface-container-low/60 transition-colors"
                        >
                          <td className="py-3.5 px-4 whitespace-nowrap text-on-surface-variant">
                            {tanggal(t.createdAt)}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3 min-w-0">
                              <DirectionBadge direction={t.direction} />
                              <span className="font-medium text-on-surface truncate">{keterangan(t)}</span>
                            </div>
                          </td>
                          <td
                            className={[
                              'py-3.5 px-4 text-right font-semibold tabular-nums whitespace-nowrap',
                              isIn ? 'text-success' : 'text-error',
                            ].join(' ')}
                          >
                            {(isIn ? '+' : '-') + rupiah(t.amount)}
                          </td>
                          <td className="py-3.5 px-4 text-on-surface-variant max-w-xs truncate">
                            {t.note || '-'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Kartu mobile (< 768px) */}
            <ul className="md:hidden m-0 p-0 list-none space-y-3">
              {txs.map((t) => {
                const isIn = t.direction === 'IN';
                return (
                  <li
                    key={t.id}
                    className="rounded-m3-lg bg-surface-container-lowest border border-outline-variant p-4 shadow-elevation-1"
                  >
                    <div className="flex items-center gap-3">
                      <DirectionBadge direction={t.direction} />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold text-on-surface truncate">{keterangan(t)}</div>
                        <div className="text-xs text-on-surface-variant">{tanggal(t.createdAt)}</div>
                      </div>
                      <div
                        className={[
                          'text-base font-bold tabular-nums shrink-0',
                          isIn ? 'text-success' : 'text-error',
                        ].join(' ')}
                      >
                        {(isIn ? '+' : '-') + rupiah(t.amount)}
                      </div>
                    </div>
                    {t.note && (
                      <div className="mt-3 text-xs text-on-surface-variant bg-surface-container-low rounded-m3-sm px-3 py-2 break-words">
                        {t.note}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}