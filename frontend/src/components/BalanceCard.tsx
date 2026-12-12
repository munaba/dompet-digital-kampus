// Kartu saldo bergradasi biru ke teal. Dipakai di halaman Saldo & Riwayat dan halaman Bayar.
// Pemilik: Role 4 (Frontend Pengguna).

import type { ReactNode } from 'react';
import { rupiah } from '../format.js';

type BalanceCardProps = {
  balance: number | null;
  failed?: boolean;
  label?: string;
  compact?: boolean; // font saldo lebih kecil, untuk kartu di kolom sempit (halaman Bayar)
  children?: ReactNode;
};

export default function BalanceCard({ balance, failed = false, label = 'Saldo aktif', compact = false, children }: BalanceCardProps) {
  const display = failed ? 'Tidak tersedia' : balance === null ? '...' : rupiah(balance);

  return (
    <section
      aria-label={label}
      aria-busy={balance === null && !failed}
      className="rounded-m3-xl p-6 sm:p-7 text-white shadow-elevation-2 bg-[linear-gradient(135deg,#0077b3,#0b7f8a)] dark:bg-[linear-gradient(135deg,#004b70,#0b5f68)]"
    >
      <div className="flex items-center gap-2.5">
        <span className="w-1.5 h-5 rounded-full bg-tertiary" aria-hidden="true" />
        <span className="text-sm font-medium text-white/85">{label}</span>
      </div>
      <p
        className={[
          'mt-3 mb-0 font-bold tabular-nums tracking-tight break-words',
          failed ? 'text-2xl sm:text-3xl' : 'text-4xl sm:text-5xl',
          compact && !failed && 'lg:text-2xl xl:text-4xl',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {display}
      </p>
      {children && <div className="mt-5">{children}</div>}
    </section>
  );
}