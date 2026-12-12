// Halaman Daftar Pengguna (admin).
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import { rupiah } from '../format.js';
import {
  ErrorIcon,
  GroupIcon,
  RefreshIcon,
  SearchIcon,
  ShieldCheckIcon,
  WalletIcon,
} from '../components/Icons.tsx';

type AdminUser = {
  id: number;
  name: string;
  email: string;
  role: 'ADMIN' | 'USER';
  balance: number;
};

type RoleFilter = 'ALL' | 'ADMIN' | 'USER';

export default function AdminUsers() {
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('ALL');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api<AdminUser[]>('/admin/users');
      setUsers(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar pengguna');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const stats = useMemo(() => {
    const list = users ?? [];
    const walletUsers = list.filter((u) => u.role === 'USER');
    const adminCount = list.length - walletUsers.length;
    const totalBalance = walletUsers.reduce((acc, u) => acc + Number(u.balance || 0), 0);
    return {
      total: list.length,
      walletCount: walletUsers.length,
      adminCount,
      totalBalance,
    };
  }, [users]);

  const filtered = useMemo(() => {
    const list = users ?? [];
    const q = query.trim().toLowerCase();
    return list.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        String(u.id).includes(q)
      );
    });
  }, [users, query, roleFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="m-0 text-2xl sm:text-3xl font-bold tracking-tight text-on-surface">
            Daftar Pengguna
          </h1>
          <p className="m-0 text-sm text-on-surface-variant">
            Seluruh akun terdaftar beserta peran dan saldo dompet digital.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadUsers()}
          disabled={loading}
          className="m3-btn-outlined text-xs self-start sm:self-auto"
        >
          <RefreshIcon className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Muat Ulang</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-m3-lg bg-surface-container-lowest border border-outline-variant p-4 flex items-center gap-3.5 shadow-elevation-1">
          <div className="w-11 h-11 rounded-m3-md bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
            <GroupIcon className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-on-surface-variant">Total Akun</div>
            <div className="text-xl font-bold text-on-surface tabular-nums">
              {users ? stats.total : '...'}
            </div>
          </div>
        </div>

        <div className="rounded-m3-lg bg-surface-container-lowest border border-outline-variant p-4 flex items-center gap-3.5 shadow-elevation-1">
          <div className="w-11 h-11 rounded-m3-md bg-tertiary-container text-on-tertiary-container flex items-center justify-center shrink-0">
            <ShieldCheckIcon className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-on-surface-variant">Admin / Pengguna</div>
            <div className="text-xl font-bold text-on-surface tabular-nums">
              {users ? `${stats.adminCount} / ${stats.walletCount}` : '...'}
            </div>
          </div>
        </div>

        <div className="rounded-m3-lg bg-surface-container-lowest border border-outline-variant p-4 flex items-center gap-3.5 shadow-elevation-1">
          <div className="w-11 h-11 rounded-m3-md bg-success-container text-on-success-container flex items-center justify-center shrink-0">
            <WalletIcon className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-on-surface-variant">Total Saldo Beredar</div>
            <div className="text-xl font-bold text-on-surface tabular-nums truncate">
              {users ? rupiah(stats.totalBalance) : '...'}
            </div>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <section
        aria-label="Filter pengguna"
        className="rounded-m3-lg bg-surface-container-lowest border border-outline-variant p-4 shadow-elevation-1 flex flex-col sm:flex-row gap-3 sm:items-center"
      >
        <div className="relative flex-1">
          <SearchIcon className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama, email, atau ID..."
            aria-label="Cari pengguna"
            className="m3-input pl-10 text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter peran">
          {(['ALL', 'USER', 'ADMIN'] as RoleFilter[]).map((role) => {
            const active = roleFilter === role;
            return (
              <button
                key={role}
                type="button"
                onClick={() => setRoleFilter(role)}
                className={[
                  'px-3.5 py-1.5 rounded-m3-sm text-xs font-medium border transition-colors',
                  active
                    ? 'bg-primary-container text-on-primary-container border-primary'
                    : 'bg-surface-container-low text-on-surface-variant border-outline-variant hover:bg-surface-container',
                ].join(' ')}
              >
                {role === 'ALL' ? 'Semua' : role}
              </button>
            );
          })}
        </div>
      </section>

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="rounded-m3-lg bg-error-container text-on-error-container p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3 text-sm">
            <ErrorIcon className="w-5 h-5 shrink-0 mt-0.5 text-error" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => void loadUsers()}
            className="px-4 py-2 rounded-full text-xs font-medium bg-error text-on-error self-start sm:self-auto shrink-0"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading && !users && !error && (
        <div className="rounded-m3-lg bg-surface-container-lowest border border-outline-variant p-10 text-center text-sm text-on-surface-variant">
          Memuat daftar pengguna...
        </div>
      )}

      {/* Empty State */}
      {users && !error && filtered.length === 0 && (
        <div className="rounded-m3-lg bg-surface-container-lowest border border-outline-variant p-10 text-center text-sm text-on-surface-variant">
          Tidak ada pengguna yang cocok dengan filter.
        </div>
      )}

      {/* Responsive List: Desktop Table + Mobile Stacked Cards */}
      {users && filtered.length > 0 && (
        <>
          {/* Desktop Table (>= 768px) */}
          <div className="hidden md:block rounded-m3-lg bg-surface-container-lowest border border-outline-variant shadow-elevation-1 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-surface-container-low text-on-surface-variant text-xs uppercase tracking-wider">
                    <th className="py-3.5 px-4 font-semibold">ID</th>
                    <th className="py-3.5 px-4 font-semibold">Nama</th>
                    <th className="py-3.5 px-4 font-semibold">Email</th>
                    <th className="py-3.5 px-4 font-semibold">Role</th>
                    <th className="py-3.5 px-4 font-semibold text-right">Saldo</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((u) => (
                    <tr
                      key={u.id}
                      className="border-t border-outline-variant hover:bg-surface-container-low/60 transition-colors"
                    >
                      <td className="py-3.5 px-4 text-on-surface-variant tabular-nums">#{u.id}</td>
                      <td className="py-3.5 px-4 font-medium text-on-surface">{u.name}</td>
                      <td className="py-3.5 px-4 text-on-surface-variant">{u.email}</td>
                      <td className="py-3.5 px-4">
                        <span
                          className={[
                            'm3-chip',
                            u.role === 'ADMIN'
                              ? 'bg-tertiary-container text-on-tertiary-container'
                              : 'bg-primary-container text-on-primary-container',
                          ].join(' ')}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold tabular-nums text-on-surface">
                        {u.role === 'USER' ? rupiah(u.balance) : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Stacked M3 Cards (< 768px) */}
          <div className="md:hidden space-y-3">
            {filtered.map((u) => {
              const initial = (u.name || u.email || '?').charAt(0).toUpperCase();
              return (
                <article
                  key={u.id}
                  className="rounded-m3-lg bg-surface-container-lowest border border-outline-variant p-4 shadow-elevation-1 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-semibold text-sm shrink-0">
                        {initial}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-on-surface truncate">{u.name}</div>
                        <div className="text-xs text-on-surface-variant truncate">{u.email}</div>
                      </div>
                    </div>
                    <span
                      className={[
                        'm3-chip shrink-0',
                        u.role === 'ADMIN'
                          ? 'bg-tertiary-container text-on-tertiary-container'
                          : 'bg-primary-container text-on-primary-container',
                      ].join(' ')}
                    >
                      {u.role}
                    </span>
                  </div>

                  <div className="pt-2.5 border-t border-outline-variant flex items-center justify-between text-xs">
                    <span className="text-on-surface-variant">ID #{u.id}</span>
                    <span className="text-sm font-bold tabular-nums text-on-surface">
                      {u.role === 'USER' ? rupiah(u.balance) : '-'}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
