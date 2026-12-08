// Halaman Top Up (admin). Pemilik: Role 5 (Frontend Admin).
// Panduan: docs/panduan/05-frontend-admin-dokumen.md bagian "Halaman Top Up"
//
// Endpoint (dibuat Role 2): POST /admin/topup
//   header: Idempotency-Key   body: { toEmail, amount, note? }
// Endpoint pengguna (sudah jadi): GET /admin/users
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { api } from '../api.js';
import { rupiah } from '../format.js';
import {
  AddCardIcon,
  CheckCircleIcon,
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

type TopupTransaction = {
  id: number;
  type: 'TOPUP';
  amount: number;
  note: string | null;
  createdAt: string;
};

type TopupResponse = {
  transaction?: TopupTransaction;
  replayed?: boolean;
};

type SuccessInfo = {
  amount: number;
  email: string;
  replayed: boolean;
};

const QUICK_AMOUNTS = [10000, 25000, 50000, 100000];

export default function AdminTopup() {
  const [toEmail, setToEmail] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState<SuccessInfo | null>(null);

  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState('');
  const [userQuery, setUserQuery] = useState('');

  // Pengaman anti klik dua kali: satu UUID per niat top up.
  // Key hanya direset setelah top up berhasil atau isi form diubah.
  const keyRef = useRef<string | null>(null);
  const formSectionRef = useRef<HTMLElement | null>(null);
  const resetKey = () => {
    keyRef.current = null;
  };

  const loadUsers = useCallback(async () => {
    setUsersLoading(true);
    setUsersError('');
    try {
      const data = (await api('/admin/users')) as AdminUser[];
      setUsers(data);
    } catch (err) {
      setUsersError(err instanceof Error ? err.message : 'Gagal memuat daftar pengguna');
    } finally {
      setUsersLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const walletUsers = useMemo(
    () => (users ?? []).filter((u) => u.role === 'USER'),
    [users],
  );

  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    if (!q) return walletUsers;
    return walletUsers.filter(
      (u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q),
    );
  }, [walletUsers, userQuery]);

  const totalBalance = useMemo(
    () => walletUsers.reduce((acc, u) => acc + Number(u.balance || 0), 0),
    [walletUsers],
  );

  const selectedUser = useMemo(
    () => walletUsers.find((u) => u.email.toLowerCase() === toEmail.trim().toLowerCase()) ?? null,
    [walletUsers, toEmail],
  );

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending) return;

    const cleanEmail = toEmail.trim();
    const numericAmount = Number(amount);

    keyRef.current ||= crypto.randomUUID();
    setSending(true);
    setError('');
    setSuccess(null);

    try {
      const result = (await api('/admin/topup', {
        method: 'POST',
        headers: { 'Idempotency-Key': keyRef.current },
        body: {
          toEmail: cleanEmail,
          amount: numericAmount,
          note: note.trim() || undefined,
        },
      })) as TopupResponse;

      const confirmedAmount = result?.transaction?.amount ?? numericAmount;
      setSuccess({
        amount: confirmedAmount,
        email: cleanEmail,
        replayed: Boolean(result?.replayed),
      });
      resetKey();
      setAmount('');
      setNote('');
      await loadUsers();
    } catch (err) {
      // Key TIDAK direset saat gagal agar retry memakai Idempotency-Key yang sama
      setError(err instanceof Error ? err.message : 'Top up gagal diproses');
    } finally {
      setSending(false);
    }
  }

  function handleFieldChange(setter: (val: string) => void, value: string) {
    setter(value);
    resetKey();
  }

  function handleSelectUser(email: string) {
    setToEmail(email);
    setError('');
    resetKey();
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <div className="space-y-6">
      {/* Page Intro */}
      <div className="flex flex-col gap-1">
        <h1 className="m-0 text-2xl sm:text-3xl font-bold tracking-tight text-on-surface">
          Top Up Saldo
        </h1>
        <p className="m-0 text-sm text-on-surface-variant">
          Isi saldo dompet mahasiswa atau akun kantin dengan pengaman anti klik dua kali.
        </p>
      </div>

      {/* M3 KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-m3-lg bg-surface-container-lowest border border-outline-variant p-4 flex items-center gap-3.5 shadow-elevation-1">
          <div className="w-11 h-11 rounded-m3-md bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
            <GroupIcon className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-on-surface-variant">Pengguna Dompet</div>
            <div className="text-xl font-bold text-on-surface tabular-nums">
              {users ? walletUsers.length : '...'}
            </div>
          </div>
        </div>

        <div className="rounded-m3-lg bg-surface-container-lowest border border-outline-variant p-4 flex items-center gap-3.5 shadow-elevation-1">
          <div className="w-11 h-11 rounded-m3-md bg-tertiary-container text-on-tertiary-container flex items-center justify-center shrink-0">
            <WalletIcon className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-on-surface-variant">Total Saldo Beredar</div>
            <div className="text-xl font-bold text-on-surface tabular-nums truncate">
              {users ? rupiah(totalBalance) : '...'}
            </div>
          </div>
        </div>

        <div className="rounded-m3-lg bg-surface-container-lowest border border-outline-variant p-4 flex items-center gap-3.5 shadow-elevation-1">
          <div className="w-11 h-11 rounded-m3-md bg-success-container text-on-success-container flex items-center justify-center shrink-0">
            <ShieldCheckIcon className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium text-on-surface-variant">Proteksi Duplikat</div>
            <div className="text-sm font-semibold text-success">Idempotency-Key Aktif</div>
          </div>
        </div>
      </div>

      {/* Main Responsive Grid: Form (Left/Top) + User Balances (Right/Bottom) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Card */}
        <section
          ref={formSectionRef}
          aria-labelledby="form-topup-heading"
          className="lg:col-span-5 rounded-m3-lg bg-surface-container-lowest border border-outline-variant p-5 sm:p-6 shadow-elevation-1 space-y-5"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0">
              <AddCardIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 id="form-topup-heading" className="m-0 text-lg font-semibold text-on-surface">
                Form Top Up
              </h2>
              <p className="m-0 text-xs text-on-surface-variant">
                Ketik email pengguna atau pilih dari daftar di samping.
              </p>
            </div>
          </div>

          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="topup-email" className="block text-sm font-medium text-on-surface">
                Email pengguna
              </label>
              <input
                id="topup-email"
                type="email"
                className="m3-input"
                placeholder="contoh: user1@demo.test"
                value={toEmail}
                onChange={(e) => handleFieldChange(setToEmail, e.target.value)}
                required
              />
              {selectedUser && (
                <div className="flex items-center justify-between text-xs px-3 py-2 rounded-m3-sm bg-primary-container/50 text-on-primary-container">
                  <span className="font-medium truncate">{selectedUser.name}</span>
                  <span className="tabular-nums font-semibold shrink-0 ml-2">
                    Saldo: {rupiah(selectedUser.balance)}
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label htmlFor="topup-amount" className="block text-sm font-medium text-on-surface">
                Jumlah (Rp)
              </label>
              <input
                id="topup-amount"
                type="number"
                className="m3-input tabular-nums"
                min={1}
                max={10000000}
                step={1}
                placeholder="50000"
                value={amount}
                onChange={(e) => handleFieldChange(setAmount, e.target.value)}
                required
              />
              {/* M3 Suggestion Chips for Quick Nominal */}
              <div className="flex flex-wrap gap-2 pt-0.5" aria-label="Pilihan nominal cepat">
                {QUICK_AMOUNTS.map((preset) => {
                  const active = Number(amount) === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handleFieldChange(setAmount, String(preset))}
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
            </div>

            <div className="space-y-1.5">
              <label htmlFor="topup-note" className="block text-sm font-medium text-on-surface">
                Catatan <span className="text-on-surface-variant font-normal">(opsional)</span>
              </label>
              <input
                id="topup-note"
                type="text"
                className="m3-input"
                maxLength={100}
                placeholder="Mis. Top up tunai di loket admin"
                value={note}
                onChange={(e) => handleFieldChange(setNote, e.target.value)}
              />
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-m3-md bg-error-container text-on-error-container px-3.5 py-3 text-sm"
              >
                <ErrorIcon className="w-5 h-5 shrink-0 mt-0.5 text-error" />
                <div className="min-w-0">
                  <div className="font-semibold">Gagal melakukan top up</div>
                  <div className="mt-0.5 break-words">{error}</div>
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
                  <div className="font-semibold">
                    Top up {rupiah(success.amount)} ke {success.email} berhasil
                  </div>
                  {success.replayed && (
                    <div className="text-xs mt-0.5 opacity-90">
                      Permintaan duplikat terdeteksi — hasil top up sebelumnya dikembalikan tanpa menambah saldo dua kali.
                    </div>
                  )}
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={sending}
              className="m3-btn-filled w-full py-3 text-sm"
            >
              <AddCardIcon className="w-5 h-5" />
              <span>{sending ? 'Memproses...' : 'Top Up'}</span>
            </button>

            <p className="m-0 text-xs text-on-surface-variant leading-relaxed bg-surface-container-low rounded-m3-sm px-3 py-2.5">
              Tombol otomatis terkunci selama proses berlangsung dan setiap niat top up dilindungi header{' '}
              <code className="font-mono text-[11px] px-1 py-0.5 rounded bg-surface-container">
                Idempotency-Key
              </code>
              .
            </p>
          </form>
        </section>

        {/* User Balance Directory Card (Bonus: GET /admin/users + auto refresh) */}
        <section
          aria-labelledby="daftar-pengguna-heading"
          className="lg:col-span-7 rounded-m3-lg bg-surface-container-lowest border border-outline-variant p-5 sm:p-6 shadow-elevation-1 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 id="daftar-pengguna-heading" className="m-0 text-lg font-semibold text-on-surface">
                Daftar Pengguna & Saldo
              </h2>
              <p className="m-0 text-xs text-on-surface-variant">
                Otomatis diperbarui setiap kali top up berhasil.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadUsers()}
              disabled={usersLoading}
              className="m3-btn-outlined text-xs self-start sm:self-auto"
            >
              <RefreshIcon className={`w-4 h-4 ${usersLoading ? 'animate-spin' : ''}`} />
              <span>Muat Ulang</span>
            </button>
          </div>

          {/* Search Field */}
          <div className="relative">
            <SearchIcon className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={userQuery}
              onChange={(e) => setUserQuery(e.target.value)}
              placeholder="Cari nama atau email pengguna..."
              aria-label="Cari nama atau email pengguna"
              className="m3-input pl-10 text-sm"
            />
          </div>

          {usersError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-m3-md bg-error-container text-on-error-container px-3.5 py-3 text-sm"
            >
              <ErrorIcon className="w-5 h-5 shrink-0 mt-0.5 text-error" />
              <span>{usersError}</span>
            </div>
          )}

          {usersLoading && !users && (
            <div className="py-8 text-center text-sm text-on-surface-variant">
              Memuat daftar pengguna...
            </div>
          )}

          {users && filteredUsers.length === 0 && (
            <div className="py-8 text-center text-sm text-on-surface-variant rounded-m3-md bg-surface-container-low">
              Tidak ada pengguna yang cocok dengan pencarian.
            </div>
          )}

          {users && filteredUsers.length > 0 && (
            <>
              {/* Desktop M3 Data Table (>= 768px) */}
              <div className="hidden md:block overflow-x-auto rounded-m3-md border border-outline-variant">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="bg-surface-container-low text-on-surface-variant text-xs uppercase tracking-wider">
                      <th className="py-3 px-4 font-semibold">Pengguna</th>
                      <th className="py-3 px-4 font-semibold">Email</th>
                      <th className="py-3 px-4 font-semibold text-right">Saldo</th>
                      <th className="py-3 px-4 font-semibold text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((u) => {
                      const isSelected = u.email.toLowerCase() === toEmail.trim().toLowerCase();
                      return (
                        <tr
                          key={u.id}
                          className={[
                            'border-t border-outline-variant transition-colors',
                            isSelected ? 'bg-primary-container/35' : 'hover:bg-surface-container-low/60',
                          ].join(' ')}
                        >
                          <td className="py-3 px-4 font-medium text-on-surface">{u.name}</td>
                          <td className="py-3 px-4 text-on-surface-variant">{u.email}</td>
                          <td className="py-3 px-4 text-right font-semibold tabular-nums text-on-surface">
                            {rupiah(u.balance)}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleSelectUser(u.email)}
                              className={[
                                'px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors',
                                isSelected
                                  ? 'bg-primary text-on-primary'
                                  : 'bg-secondary-container text-on-secondary-container hover:brightness-95',
                              ].join(' ')}
                            >
                              {isSelected ? 'Dipilih' : 'Pilih'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile M3 Stacked Cards (< 768px) */}
              <div className="md:hidden space-y-2.5">
                {filteredUsers.map((u) => {
                  const isSelected = u.email.toLowerCase() === toEmail.trim().toLowerCase();
                  return (
                    <div
                      key={u.id}
                      className={[
                        'rounded-m3-md border p-3.5 flex items-center justify-between gap-3 transition-colors',
                        isSelected
                          ? 'bg-primary-container/35 border-primary'
                          : 'bg-surface-container-low/50 border-outline-variant',
                      ].join(' ')}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-sm text-on-surface truncate">{u.name}</div>
                        <div className="text-xs text-on-surface-variant truncate">{u.email}</div>
                        <div className="mt-1.5 text-sm font-bold text-primary tabular-nums">
                          {rupiah(u.balance)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSelectUser(u.email)}
                        className={[
                          'px-4 py-2 rounded-full text-xs font-medium shrink-0',
                          isSelected
                            ? 'bg-primary text-on-primary'
                            : 'bg-secondary-container text-on-secondary-container',
                        ].join(' ')}
                      >
                        {isSelected ? 'Dipilih' : 'Pilih'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
