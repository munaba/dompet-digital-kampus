import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import { useTheme } from './theme.ts';
import Login from './pages/Login.jsx';
import Home from './pages/Home.jsx';
import Wallet from './pages/Wallet.jsx';
import Pay from './pages/Pay.jsx';
import AdminUsers from './pages/AdminUsers.jsx';
import AdminTopup from './pages/AdminTopup.tsx';
import AdminTransactions from './pages/AdminTransactions.tsx';

// Daftar menu + halaman. Tambah halaman baru cukup di sini.
// roles: siapa yang boleh melihat menu dan membuka halamannya.
const PAGES = [
  { path: '/', label: 'Beranda', element: <Home />, roles: ['USER', 'ADMIN'] },
  { path: '/saldo', label: 'Saldo & Riwayat', element: <Wallet />, roles: ['USER'] },
  { path: '/bayar', label: 'Bayar', element: <Pay />, roles: ['USER'] },
  { path: '/admin/topup', label: 'Top Up', element: <AdminTopup />, roles: ['ADMIN'] },
  { path: '/admin/transaksi', label: 'Semua Transaksi', element: <AdminTransactions />, roles: ['ADMIN'] },
  { path: '/admin/users', label: 'Pengguna', element: <AdminUsers />, roles: ['ADMIN'] },
];

export default function App() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  const allowed = PAGES.filter((p) => p.roles.includes(user.role));

  return (
    <>
      <nav>
        {allowed.map((p) => (
          <NavLink key={p.path} to={p.path} end>
            {p.label}
          </NavLink>
        ))}
        <span className="spacer" />
        <span>
          {user.name} ({user.role})
        </span>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Beralih ke mode terang' : 'Beralih ke mode gelap'}
          title={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
        >
          {theme === 'dark' ? 'Terang' : 'Gelap'}
        </button>
        <button onClick={logout}>Logout</button>
      </nav>
      <main>
        <Routes>
          {allowed.map((p) => (
            <Route key={p.path} path={p.path} element={p.element} />
          ))}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}
