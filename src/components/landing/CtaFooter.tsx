'use client';

import { LogIn } from 'lucide-react';
import { ButtonLink } from '@/components/ui/Button';
import { HillsBackdrop } from '@/components/ui/HillsBackdrop';
import { formatPeriodeLabel } from '@/lib/mbo';
import type { DataMode } from '@/lib/types';

export function CtaFooter({
  isLoggedIn,
  homeHref,
  activePeriod,
  dataMode,
}: {
  isLoggedIn: boolean;
  homeHref: string;
  activePeriod: string;
  dataMode: DataMode;
}) {
  return (
    <footer className="mx-auto max-w-6xl px-4 pt-8 pb-12 sm:px-6">
      <div className="relative overflow-hidden rounded-3xl bg-pine px-6 py-12 text-white shadow-float sm:px-12 sm:py-16">
        <div className="relative z-10 flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-xl">
            <p className="text-xs font-semibold tracking-wider text-honey uppercase">
              Siap Digunakan Kapan Saja
            </p>
            <h2 className="font-display mt-2 text-3xl font-bold text-white sm:text-4xl">
              Mulai kelola penilaian MBO KPBS Pangalengan
            </h2>
            <p className="mt-2 text-sm text-white/75">
              Masuk dengan ID Karyawan atau email resmi untuk mengakses ruang
              kerja sesuai peran Anda.
            </p>
          </div>

          <ButtonLink
            href={isLoggedIn ? homeHref : '/login'}
            variant="honey"
            size="lg"
            icon={LogIn}
          >
            {isLoggedIn ? 'Buka Dashboard' : 'Masuk Sekarang'}
          </ButtonLink>
        </div>

        <HillsBackdrop tone="dark" className="opacity-45" />
      </div>

      <div className="mt-6 flex flex-col items-center justify-between gap-2 text-xs text-ink-3 sm:flex-row">
        <p>
          Koperasi Peternakan Bandung Selatan (KPBS) Pangalengan ·{' '}
          {new Date().getFullYear()}
        </p>
        <p className="font-mono-tabular">
          Periode aktif {formatPeriodeLabel(activePeriod)} ·{' '}
          {dataMode === 'DEMO' ? 'Mode Demo (Okt 2025)' : 'Mode Produksi'}
        </p>
      </div>
    </footer>
  );
}
