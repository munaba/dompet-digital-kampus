// Halaman Semua Transaksi (admin). Pemilik: Role 5 (Frontend Admin).
// Panduan: docs/panduan/05-frontend-admin-dokumen.md bagian "Halaman Semua Transaksi"
//
// Endpoint (dibuat Role 2): GET /admin/transactions
//   -> [ { id, type, amount, note, createdAt, fromUser: { name } | null, toUser: { name } } ]
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import { rupiah, tanggal } from '../format.js';
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  ErrorIcon,
  FilterIcon,
  ReceiptLongIcon,
  RefreshIcon,
  SearchIcon,
} from '../components/Icons.tsx';

type TxType = 'TOPUP' | 'TRANSFER';
type TxFilter = 'ALL' | TxType;

type AdminTransaction = {
  id: number;
  type: TxType;
  amount: number;
  note: string | null;
  createdAt: string;
  fromUser: { name: string } | null;
  toUser: { name: string } | null;
};

const FILTER_OPTIONS: { value: TxFilter; label: string }[] = [
  { value: 'ALL', label: 'Semua' },
  { value: 'TOPUP', label: 'TOPUP' },
  { value: 'TRANSFER', label: 'TRANSFER' },
];

export default function AdminTransactions() {
  const [txs, setTxs] = useState<AdminTransaction[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [typeFilter, setTypeFilter] = useState<TxFilter>('ALL');
  const [query, setQuery] = useState('');

  const loadTransactions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = (await api('/admin/transactions')) as AdminTransaction[];
      setTxs(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat semua transaksi');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTransactions();
  }, [loadTransactions]);

  const stats = useMemo(() => {
    const list = txs ?? [];
    let topupTotal = 0;
    let transferTotal = 0;
    let topupCount = 0;
    let transferCount = 0;

    for (const t of list) {
      const amt = Number(t.amount || 0);
      if (t.type === 'TOPUP') {
        topupTotal += amt;
        topupCount += 1;
      } else {
        transferTotal += amt;
        transferCount += 1;
      }
    }

    return {
      totalCount: list.length,
      topupTotal,
      transferTotal,
      topupCount,
      transferCount,
    };
  }, [txs]);

  const filtered = useMemo(() => {
    const list = txs ?? [];
    const q = query.trim().toLowerCase();
    return list.filter((t) => {
      if (typeFilter !== 'ALL' && t.type !== typeFilter) return false;
      if (!q) return true;
      const fromName = t.fromUser?.name ?? '-';
      const toName = t.toUser?.name ?? '-';
      const noteText = t.note ?? '';
      return (
        fromName.toLowerCase().includes(q) ||
        toName.toLowerCase().includes(q) ||
        noteText.toLowerCase().includes(q) ||
        String(t.id).includes(q)
      );
    });
  }, [txs, typeFilter, query]);

  const totalFilteredAmount = useMemo(
    () => filtered.reduce((acc, t) => acc + Number(t.amount || 0), 0),
    [filtered],
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="m-0 text-2xl sm:text-3xl font-bold tracking-tight text-on-surface">
            Semua Transaksi
          </h1>
          <p className="m-0 text-sm text-on-surface-variant">
            Pantau seluruh aktivitas top up dan pembayaran mahasiswa secara real-time.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadTransactions()}
          disabled={loading}
          className="m3-btn-outlined text-xs self-start sm:self-auto"
        >
          <RefreshIcon className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Muat Ulang</span>
        </button>
      </div>

      {/* M3 Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-m3-lg bg-surface-container-lowest border border-outline-variant p-4 flex items-center gap-3.5 shadow-elevation-1">
          <div className="w-11 h-11 rounded-m3-md bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
            <ReceiptLongIcon className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-on-surface-variant">Total Transaksi</div>
            <div className="text-xl font-bold text-on-surface tabular-nums">
              {txs ? `${filtered.length} / ${stats.totalCount}` : '...'}
            </div>
          </div>
        </div>

        <div className="rounded-m3-lg bg-surface-container-lowest border border-outline-variant p-4 flex items-center gap-3.5 shadow-elevation-1">
          <div className="w-11 h-11 rounded-m3-md bg-success-container text-on-success-container flex items-center justify-center shrink-0">
            <ArrowDownLeftIcon className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-on-surface-variant">
              Total Top Up {txs ? `(${stats.topupCount})` : ''}
            </div>
            <div className="text-xl font-bold text-success tabular-nums truncate">
              {txs ? rupiah(stats.topupTotal) : '...'}
            </div>
          </div>
        </div>

        <div className="rounded-m3-lg bg-surface-container-lowest border border-outline-variant p-4 flex items-center gap-3.5 shadow-elevation-1">
          <div className="w-11 h-11 rounded-m3-md bg-tertiary-container text-on-tertiary-container flex items-center justify-center shrink-0">
            <ArrowUpRightIcon className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-on-surface-variant">
              Total Transfer {txs ? `(${stats.transferCount})` : ''}
            </div>
            <div className="text-xl font-bold text-on-surface tabular-nums truncate">
              {txs ? rupiah(stats.transferTotal) : '...'}
            </div>
          </div>
        </div>
      </div>

      {/* M3 Filter & Search Bar */}
      <section
        aria-label="Filter transaksi"
        className="rounded-m3-lg bg-surface-container-lowest border border-outline-variant p-4 shadow-elevation-1 space-y-3"
      >
        <div className="flex flex-col md:flex-row gap-3 md:items-center">
          {/* Search Input */}
          <div className="relative flex-1">
            <SearchIcon className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari pengirim, penerima, catatan, atau ID..."
              aria-label="Cari transaksi"
              className="m3-input pl-10 text-sm"
            />
          </div>

          {/* Required <select> filter jenis (Semua / TOPUP / TRANSFER) */}
          <div className="flex items-center gap-2 shrink-0">
            <FilterIcon className="w-4 h-4 text-on-surface-variant shrink-0" />
            <label htmlFor="tx-type-filter" className="sr-only">
              Filter jenis transaksi
            </label>
            <select
              id="tx-type-filter"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as TxFilter)}
              className="m3-input w-full md:w-44 text-sm"
            >
              <option value="ALL">Semua Jenis</option>
              <option value="TOPUP">TOPUP</option>
              <option value="TRANSFER">TRANSFER</option>
            </select>
          </div>
        </div>

        {/* M3 Filter Chips */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter cepat jenis transaksi">
            {FILTER_OPTIONS.map((opt) => {
              const active = typeFilter === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setTypeFilter(opt.value)}
                  className={[
                    'px-3.5 py-1.5 rounded-m3-sm text-xs font-medium border transition-colors',
                    active
                      ? 'bg-primary-container text-on-primary-container border-primary'
                      : 'bg-surface-container-low text-on-surface-variant border-outline-variant hover:bg-surface-container',
                  ].join(' ')}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          {txs && (
            <div className="text-xs text-on-surface-variant">
              Subtotal ditampilkan:{' '}
              <span className="font-semibold text-on-surface tabular-nums">
                {rupiah(totalFilteredAmount)}
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="rounded-m3-lg bg-error-container text-on-error-container p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <ErrorIcon className="w-5 h-5 shrink-0 mt-0.5 text-error" />
            <div className="text-sm">
              <div className="font-semibold">Gagal memuat transaksi</div>
              <div className="mt-0.5 break-words">{error}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadTransactions()}
            className="px-4 py-2 rounded-full text-xs font-medium bg-error text-on-error self-start sm:self-auto shrink-0"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading && !txs && !error && (
        <div className="rounded-m3-lg bg-surface-container-lowest border border-outline-variant p-10 text-center text-sm text-on-surface-variant">
          Memuat semua transaksi...
        </div>
      )}

      {/* Empty State */}
      {txs && !error && filtered.length === 0 && (
        <div className="rounded-m3-lg bg-surface-container-lowest border border-outline-variant p-10 text-center space-y-1">
          <div className="text-base font-semibold text-on-surface">Belum ada transaksi</div>
          <p className="m-0 text-sm text-on-surface-variant">
            {txs.length === 0
              ? 'Transaksi top up dan pembayaran akan muncul di sini.'
              : 'Tidak ada transaksi yang cocok dengan filter atau pencarian saat ini.'}
          </p>
        </div>
      )}

      {/* Data Presentation: Desktop Table + Mobile Cards */}
      {txs && filtered.length > 0 && (
        <>
          {/* Desktop M3 Data Table (>= 768px) */}
          <div className="hidden md:block rounded-m3-lg bg-surface-container-lowest border border-outline-variant shadow-elevation-1 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-surface-container-low text-on-surface-variant text-xs uppercase tracking-wider">
                    <th className="py-3.5 px-4 font-semibold">Waktu</th>
                    <th className="py-3.5 px-4 font-semibold">Jenis</th>
                    <th className="py-3.5 px-4 font-semibold">Dari</th>
                    <th className="py-3.5 px-4 font-semibold">Ke</th>
                    <th className="py-3.5 px-4 font-semibold text-right">Jumlah</th>
                    <th className="py-3.5 px-4 font-semibold">Catatan</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((t) => {
                    const isTopup = t.type === 'TOPUP';
                    return (
                      <tr
                        key={t.id}
                        className="border-t border-outline-variant hover:bg-surface-container-low/60 transition-colors"
                      >
                        <td className="py-3.5 px-4 whitespace-nowrap text-on-surface-variant">
                          {tanggal(t.createdAt)}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={[
                              'm3-chip',
                              isTopup
                                ? 'bg-success-container text-on-success-container'
                                : 'bg-primary-container text-on-primary-container',
                            ].join(' ')}
                          >
                            {t.type}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-on-surface">
                          {t.fromUser?.name ?? '-'}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-on-surface">
                          {t.toUser?.name ?? '-'}
                        </td>
                        <td className="py-3.5 px-4 text-right font-semibold tabular-nums whitespace-nowrap text-on-surface">
                          {rupiah(t.amount)}
                        </td>
                        <td className="py-3.5 px-4 text-on-surface-variant max-w-xs truncate">
                          {t.note || '-'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-surface-container-low border-t-2 border-outline-variant font-semibold">
                    <td colSpan={4} className="py-3.5 px-4 text-on-surface">
                      Total ({filtered.length} transaksi)
                    </td>
                    <td className="py-3.5 px-4 text-right text-primary text-base tabular-nums whitespace-nowrap">
                      {rupiah(totalFilteredAmount)}
                    </td>
                    <td className="py-3.5 px-4" />
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Mobile M3 Transaction Cards (< 768px) */}
          <div className="md:hidden space-y-3">
            {filtered.map((t) => {
              const isTopup = t.type === 'TOPUP';
              return (
                <article
                  key={t.id}
                  className="rounded-m3-lg bg-surface-container-lowest border border-outline-variant p-4 shadow-elevation-1 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={[
                        'm3-chip',
                        isTopup
                          ? 'bg-success-container text-on-success-container'
                          : 'bg-primary-container text-on-primary-container',
                      ].join(' ')}
                    >
                      {t.type}
                    </span>
                    <span className="text-base font-bold tabular-nums text-on-surface">
                      {rupiah(t.amount)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                    <div>
                      <div className="text-on-surface-variant">Dari</div>
                      <div className="font-medium text-on-surface truncate">
                        {t.fromUser?.name ?? '-'}
                      </div>
                    </div>
                    <div>
                      <div className="text-on-surface-variant">Ke</div>
                      <div className="font-medium text-on-surface truncate">
                        {t.toUser?.name ?? '-'}
                      </div>
                    </div>
                  </div>

                  {t.note && (
                    <div className="text-xs text-on-surface-variant bg-surface-container-low rounded-m3-sm px-3 py-2">
                      {t.note}
                    </div>
                  )}

                  <div className="text-[11px] text-on-surface-variant pt-1 border-t border-outline-variant flex items-center justify-between">
                    <span>#{t.id}</span>
                    <span>{tanggal(t.createdAt)}</span>
                  </div>
                </article>
              );
            })}

            {/* Mobile Total Summary Card */}
            <div className="rounded-m3-lg bg-primary-container text-on-primary-container p-4 flex items-center justify-between">
              <span className="text-sm font-medium">Total ({filtered.length} transaksi)</span>
              <span className="text-lg font-bold tabular-nums">{rupiah(totalFilteredAmount)}</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
