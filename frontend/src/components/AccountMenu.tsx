import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.tsx';
import { useTheme } from '../theme.ts';
import {
  CheckCircleIcon,
  ChevronDownIcon,
  CloseIcon,
  ErrorIcon,
  KeyIcon,
  LogoutIcon,
  MoonIcon,
  SunIcon,
  VisibilityIcon,
  VisibilityOffIcon,
} from './Icons.tsx';

interface AccountMenuProps {
  compact?: boolean;
}

export default function AccountMenu({ compact = false }: AccountMenuProps) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  // Change password modal state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setPasswordModalOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  if (!user) return null;

  const initial = (user.name || user.email || '?').charAt(0).toUpperCase();

  function openPasswordModal() {
    setMenuOpen(false);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setShowCurrent(false);
    setShowNew(false);
    setPwError('');
    setPwSuccess('');
    setPasswordModalOpen(true);
  }

  async function handleChangePassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPwError('');
    setPwSuccess('');

    if (newPassword.length < 6) {
      setPwError('Password baru minimal 6 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('Konfirmasi password baru tidak cocok.');
      return;
    }

    setSubmitting(true);
    try {
      await api('/auth/change-password', {
        method: 'POST',
        body: { currentPassword, newPassword },
      });
      setPwSuccess('Password berhasil diubah.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPwError(err instanceof Error ? err.message : 'Gagal mengubah password.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className="flex items-center gap-2 shrink-0" ref={menuRef}>
        {/* Icon-only Theme Toggle (Sun / Moon) */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Beralih ke mode terang' : 'Beralih ke mode gelap'}
          title={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
          className="w-10 h-10 p-0 rounded-full flex items-center justify-center bg-surface-container-lowest text-on-surface border border-outline-variant hover:bg-surface-container-low transition-colors"
        >
          {theme === 'dark' ? (
            <MoonIcon className="w-5 h-5 text-primary" />
          ) : (
            <SunIcon className="w-5 h-5 text-tertiary" />
          )}
        </button>

        {/* Account Management Trigger */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label="Menu manajemen akun"
            className={[
              'flex items-center gap-2.5 rounded-full bg-surface-container-lowest text-on-surface border border-outline-variant hover:bg-surface-container-low transition-colors',
              compact ? 'p-1 pr-2' : 'py-1 pl-1.5 pr-3',
            ].join(' ')}
          >
            <span className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center font-semibold text-xs shrink-0">
              {initial}
            </span>
            {!compact && (
              <span className="hidden sm:flex items-center gap-2 min-w-0 text-left">
                <span className="text-sm font-medium text-on-surface truncate max-w-36">
                  {user.name}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-tertiary text-on-tertiary">
                  {user.role}
                </span>
              </span>
            )}
            <ChevronDownIcon
              className={`w-4 h-4 text-on-surface-variant transition-transform ${menuOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {/* M3 Dropdown Menu */}
          {menuOpen && (
            <div
              role="menu"
              aria-label="Manajemen akun"
              className="absolute right-0 mt-2 w-64 rounded-m3-lg bg-surface-container-lowest border border-outline-variant shadow-elevation-3 py-2 z-50"
            >
              <div className="px-4 py-2.5 border-b border-outline-variant space-y-1">
                <div className="text-sm font-semibold text-on-surface truncate">{user.name}</div>
                <div className="text-xs text-on-surface-variant truncate">{user.email}</div>
                <div className="pt-0.5">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-tertiary text-on-tertiary">
                    {user.role}
                  </span>
                </div>
              </div>

              <div className="py-1">
                <button
                  type="button"
                  role="menuitem"
                  onClick={openPasswordModal}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-on-surface bg-transparent hover:bg-surface-container-low rounded-none border-0 text-left"
                >
                  <KeyIcon className="w-4 h-4 text-primary shrink-0" />
                  <span>Ubah Password</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-error bg-transparent hover:bg-error-container/60 hover:text-on-error-container rounded-none border-0 text-left"
                >
                  <LogoutIcon className="w-4 h-4 shrink-0" />
                  <span>Keluar</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* M3 Change Password Dialog (portaled to body so header backdrop-blur doesn't trap fixed positioning) */}
      {passwordModalOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="change-password-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs overflow-y-auto"
          >
            <div className="w-full max-w-md rounded-m3-xl bg-surface-container-lowest border border-outline-variant shadow-elevation-3 p-6 space-y-5 my-auto">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 id="change-password-title" className="m-0 text-lg font-semibold text-on-surface">
                    Ubah Password
                  </h2>
                  <p className="m-0 text-xs text-on-surface-variant mt-0.5">
                    Akun: {user.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPasswordModalOpen(false)}
                  aria-label="Tutup dialog"
                  className="w-8 h-8 p-0 rounded-full flex items-center justify-center bg-surface-container-low text-on-surface-variant hover:text-on-surface border-0"
                >
                  <CloseIcon className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleChangePassword} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="pw-current" className="block text-sm font-medium text-on-surface">
                    Password Saat Ini
                  </label>
                  <div className="relative">
                    <input
                      id="pw-current"
                      type={showCurrent ? 'text' : 'password'}
                      className="m3-input pr-11"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      autoComplete="current-password"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrent((prev) => !prev)}
                      aria-label={showCurrent ? 'Sembunyikan password saat ini' : 'Tampilkan password saat ini'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 p-0 rounded-full flex items-center justify-center bg-transparent text-on-surface-variant hover:bg-surface-container border-0"
                    >
                      {showCurrent ? <VisibilityOffIcon className="w-4 h-4" /> : <VisibilityIcon className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="pw-new" className="block text-sm font-medium text-on-surface">
                    Password Baru
                  </label>
                  <div className="relative">
                    <input
                      id="pw-new"
                      type={showNew ? 'text' : 'password'}
                      className="m3-input pr-11"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      autoComplete="new-password"
                      minLength={6}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowNew((prev) => !prev)}
                      aria-label={showNew ? 'Sembunyikan password baru' : 'Tampilkan password baru'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 p-0 rounded-full flex items-center justify-center bg-transparent text-on-surface-variant hover:bg-surface-container border-0"
                    >
                      {showNew ? <VisibilityOffIcon className="w-4 h-4" /> : <VisibilityIcon className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="pw-confirm" className="block text-sm font-medium text-on-surface">
                    Konfirmasi Password Baru
                  </label>
                  <input
                    id="pw-confirm"
                    type={showNew ? 'text' : 'password'}
                    className="m3-input"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                    minLength={6}
                    required
                  />
                </div>

                {pwError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-m3-md bg-error-container text-on-error-container px-3.5 py-3 text-sm"
                  >
                    <ErrorIcon className="w-5 h-5 shrink-0 mt-0.5 text-error" />
                    <span className="break-words">{pwError}</span>
                  </div>
                )}

                {pwSuccess && (
                  <div
                    role="status"
                    className="flex items-start gap-2.5 rounded-m3-md bg-success-container text-on-success-container px-3.5 py-3 text-sm"
                  >
                    <CheckCircleIcon className="w-5 h-5 shrink-0 mt-0.5 text-success" />
                    <span>{pwSuccess}</span>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setPasswordModalOpen(false)}
                    className="m3-btn-outlined text-sm"
                  >
                    Tutup
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="m3-btn-filled text-sm"
                  >
                    {submitting ? 'Menyimpan...' : 'Simpan Password'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
