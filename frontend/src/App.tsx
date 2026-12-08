import type { ComponentType, ReactElement, SVGProps } from 'react';
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './auth.tsx';
import type { UserRole } from './auth.tsx';
import { useTheme } from './theme.ts';
import Login from './pages/Login.tsx';
import Wallet from './pages/Wallet.tsx';
import Pay from './pages/Pay.tsx';
import AdminUsers from './pages/AdminUsers.tsx';
import AdminTopup from './pages/AdminTopup.tsx';
import AdminTransactions from './pages/AdminTransactions.tsx';
import {
  AddCardIcon,
  GroupIcon,
  LogoutIcon,
  MoonIcon,
  PaymentsIcon,
  ReceiptLongIcon,
  SunIcon,
  WalletIcon,
} from './components/Icons.tsx';

interface PageDef {
  path: string;
  label: string;
  shortLabel: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  element: ReactElement;
  roles: UserRole[];
}

// Daftar menu + halaman. Tambah halaman baru cukup di sini.
// roles: siapa yang boleh melihat menu dan membuka halamannya.
const PAGES: PageDef[] = [
  { path: '/saldo', label: 'Saldo & Riwayat', shortLabel: 'Saldo', icon: WalletIcon, element: <Wallet />, roles: ['USER'] },
  { path: '/bayar', label: 'Bayar', shortLabel: 'Bayar', icon: PaymentsIcon, element: <Pay />, roles: ['USER'] },
  { path: '/admin/topup', label: 'Top Up', shortLabel: 'Top Up', icon: AddCardIcon, element: <AdminTopup />, roles: ['ADMIN'] },
  { path: '/admin/transaksi', label: 'Semua Transaksi', shortLabel: 'Transaksi', icon: ReceiptLongIcon, element: <AdminTransactions />, roles: ['ADMIN'] },
  { path: '/admin/users', label: 'Pengguna', shortLabel: 'Pengguna', icon: GroupIcon, element: <AdminUsers />, roles: ['ADMIN'] },
];

export default function App() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  const allowed = PAGES.filter((p) => p.roles.includes(user.role));
  const defaultPath = user.role === 'ADMIN' ? '/admin/topup' : '/saldo';
  const currentPage = allowed.find((p) => p.path === location.pathname) ?? allowed[0];
  const initial = (user.name || user.email || '?').charAt(0).toUpperCase();

  return (
    <div className="min-h-dvh w-full max-w-full overflow-x-clip bg-surface text-on-surface flex flex-col md:flex-row">
      {/* Desktop M3 Permanent Navigation Drawer (>= 768px) */}
      <aside
        aria-label="Navigasi desktop"
        className="hidden md:flex md:flex-col md:w-64 lg:w-72 shrink-0 bg-surface-container-lowest border-r border-outline-variant sticky top-0 h-dvh"
      >
        {/* Brand Header */}
        <div className="px-5 pt-5 pb-4 border-b border-outline-variant flex items-center gap-3">
          <div className="w-10 h-10 rounded-m3-md bg-primary text-on-primary flex items-center justify-center font-bold text-lg shadow-elevation-1 relative">
            DK
            <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-tertiary ring-2 ring-surface-container-lowest" />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-base tracking-tight text-on-surface truncate">Dompet Kampus</div>
            <div className="text-xs text-on-surface-variant truncate">
              {user.role === 'ADMIN' ? 'Portal Keuangan Admin' : 'Dompet Digital Mahasiswa'}
            </div>
          </div>
        </div>

        {/* User Profile Role Card */}
        <div className="px-4 pt-4">
          <div className="rounded-m3-lg bg-primary-container/60 dark:bg-primary-container/50 border border-outline-variant p-3.5 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center font-semibold text-sm shrink-0">
              {initial}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-on-primary-container truncate">{user.name}</div>
              <div className="mt-0.5 flex items-center gap-1.5">
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-tertiary text-on-tertiary">
                  {user.role}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* M3 Drawer Destinations */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Menu utama">
          {allowed.map((p) => {
            const Icon = p.icon;
            return (
              <NavLink
                key={p.path}
                to={p.path}
                end
                className={({ isActive }) =>
                  [
                    'group flex items-center gap-3 px-4 py-3 rounded-full text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-primary-container text-on-primary-container font-semibold'
                      : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface',
                  ].join(' ')
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className={isActive ? 'w-5 h-5 text-primary' : 'w-5 h-5'} />
                    <span className="flex-1 truncate">{p.label}</span>
                    {isActive && <span className="w-1.5 h-5 rounded-full bg-tertiary" />}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Drawer Footer: Theme Toggle & Logout */}
        <div className="p-4 border-t border-outline-variant space-y-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Beralih ke mode terang' : 'Beralih ke mode gelap'}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium bg-surface-container-low text-on-surface hover:bg-surface-container transition-colors border border-outline-variant"
          >
            {theme === 'dark' ? <SunIcon className="w-4 h-4 text-tertiary" /> : <MoonIcon className="w-4 h-4 text-primary" />}
            <span>{theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}</span>
          </button>
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium bg-transparent text-error hover:bg-error-container hover:text-on-error-container transition-colors border border-outline-variant"
          >
            <LogoutIcon className="w-4 h-4" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 w-full">
        {/* Mobile M3 Top App Bar (< 768px) */}
        <header className="md:hidden sticky top-0 z-30 h-16 px-4 bg-surface-container-lowest/95 backdrop-blur border-b border-outline-variant flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-m3-sm bg-primary text-on-primary flex items-center justify-center font-bold text-sm shrink-0 relative">
              DK
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-tertiary ring-2 ring-surface-container-lowest" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-on-surface truncate leading-tight">
                {currentPage?.label ?? 'Dompet Kampus'}
              </div>
              <div className="text-[11px] text-on-surface-variant truncate">
                {user.name} / {user.role}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Beralih ke mode terang' : 'Beralih ke mode gelap'}
              title={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
              className="w-10 h-10 p-0 rounded-full flex items-center justify-center bg-surface-container-low text-on-surface border border-outline-variant"
            >
              {theme === 'dark' ? <SunIcon className="w-5 h-5 text-tertiary" /> : <MoonIcon className="w-5 h-5 text-primary" />}
            </button>
            <button
              type="button"
              onClick={logout}
              aria-label="Keluar"
              title="Keluar"
              className="w-10 h-10 p-0 rounded-full flex items-center justify-center bg-error-container/70 text-on-error-container border-0"
            >
              <LogoutIcon className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Desktop Compact Top App Bar (>= 768px) */}
        <header className="hidden md:flex sticky top-0 z-20 h-16 px-6 lg:px-8 bg-surface/90 backdrop-blur border-b border-outline-variant items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-lg font-semibold text-on-surface truncate">
              {currentPage?.label ?? 'Dompet Kampus'}
            </span>
            <span className="m3-chip bg-primary-container text-on-primary-container">
              {user.role === 'ADMIN' ? 'Admin' : 'Mahasiswa'}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-on-surface-variant">
            <span>Dompet Digital Kampus</span>
          </div>
        </header>

        {/* Routed Page Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-5 pb-28 sm:px-6 md:py-7 md:pb-10 lg:px-8 min-w-0">
          <Routes>
            {allowed.map((p) => (
              <Route key={p.path} path={p.path} element={p.element} />
            ))}
            <Route path="*" element={<Navigate to={defaultPath} replace />} />
          </Routes>
        </main>
      </div>

      {/* Mobile M3 Bottom Navigation Bar (< 768px) */}
      <nav
        aria-label="Navigasi mobile"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-surface-container-lowest/95 backdrop-blur border-t border-outline-variant px-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]"
      >
        <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${allowed.length}, minmax(0, 1fr))` }}>
          {allowed.map((p) => {
            const Icon = p.icon;
            return (
              <NavLink
                key={p.path}
                to={p.path}
                end
                className={({ isActive }) =>
                  [
                    'flex flex-col items-center justify-center gap-1 py-1 text-[11px] transition-colors no-underline',
                    isActive ? 'text-on-surface font-semibold' : 'text-on-surface-variant font-medium',
                  ].join(' ')
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={[
                        'w-14 h-8 rounded-full flex items-center justify-center transition-colors',
                        isActive ? 'bg-primary-container text-on-primary-container' : 'bg-transparent text-on-surface-variant',
                      ].join(' ')}
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="truncate max-w-full px-1">{p.shortLabel}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
