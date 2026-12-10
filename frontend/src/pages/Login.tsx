import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.tsx';
import { useTheme } from '../theme.ts';
import { ErrorIcon, MoonIcon, SunIcon, VisibilityIcon, VisibilityOffIcon } from '../components/Icons.tsx';

export default function Login() {
  const { login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const loggedIn = await login(email.trim(), password);
      navigate(loggedIn.role === 'ADMIN' ? '/admin/topup' : '/saldo', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login gagal');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-dvh w-full bg-surface text-on-surface flex flex-col justify-between p-4 sm:p-6">
      {/* Top Utility Row */}
      <div className="w-full max-w-md mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-m3-sm bg-primary text-on-primary flex items-center justify-center font-bold text-sm relative shadow-elevation-1">
            DK
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-tertiary ring-2 ring-surface" />
          </div>
          <span className="font-semibold text-sm text-on-surface">Dompet Digital Kampus</span>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Beralih ke mode terang' : 'Beralih ke mode gelap'}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-surface-container-lowest text-on-surface border border-outline-variant"
        >
          {theme === 'dark' ? <MoonIcon className="w-4 h-4 text-primary" /> : <SunIcon className="w-4 h-4 text-tertiary" />}
          <span>{theme === 'dark' ? 'Gelap' : 'Terang'}</span>
        </button>
      </div>

      {/* Centered M3 Login Card */}
      <main className="w-full max-w-md mx-auto my-8">
        <div className="rounded-m3-xl bg-surface-container-lowest border border-outline-variant p-6 sm:p-8 shadow-elevation-2 space-y-6">
          <div className="space-y-1.5">
            <span className="m3-chip bg-primary-container text-on-primary-container">
              Masuk Akun
            </span>
            <h1 className="m-0 text-2xl font-bold tracking-tight text-on-surface">Login</h1>
            <p className="m-0 text-sm text-on-surface-variant">
              Masuk dengan akun mahasiswa atau admin untuk mengakses Dompet Digital Kampus.
            </p>
          </div>

          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="login-email" className="block text-sm font-medium text-on-surface">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                className="m3-input"
                placeholder="email@demo.test"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-password" className="block text-sm font-medium text-on-surface">
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className="m3-input pr-11"
                  placeholder="Masukkan password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  aria-pressed={showPassword}
                  title={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 p-0 rounded-full flex items-center justify-center bg-transparent text-on-surface-variant hover:bg-surface-container hover:text-on-surface border-0"
                >
                  {showPassword ? <VisibilityOffIcon className="w-5 h-5" /> : <VisibilityIcon className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-m3-md bg-error-container text-on-error-container px-3.5 py-3 text-sm"
              >
                <ErrorIcon className="w-5 h-5 shrink-0 mt-0.5 text-error" />
                <span className="break-words">{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="m3-btn-filled w-full py-3 text-sm"
            >
              {loading ? 'Memproses...' : 'Masuk'}
            </button>
          </form>
        </div>
      </main>

      {/* Subtle Footer */}
      <footer className="w-full max-w-md mx-auto text-center text-xs text-on-surface-variant">
        Dompet Digital Kampus
      </footer>
    </div>
  );
}
