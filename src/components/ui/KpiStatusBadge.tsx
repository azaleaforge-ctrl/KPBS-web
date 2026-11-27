'use client';

import {
  AlertOctagon,
  AlertTriangle,
  CheckCheck,
  CheckCircle2,
} from 'lucide-react';
import type { KpiKategori } from '@/lib/types';

export const KATEGORI_STYLE: Record<
  KpiKategori,
  {
    text: string;
    bg: string;
    border: string;
    bar: string;
    range: string;
  }
> = {
  'Sangat Baik': {
    text: 'text-brand',
    bg: 'bg-brand-soft',
    border: 'border-brand-line',
    bar: '#1F5F4A',
    range: '> 110',
  },
  Baik: {
    text: 'text-info',
    bg: 'bg-info-soft',
    border: 'border-info-line',
    bar: '#2F5D8A',
    range: '90 s.d. 110',
  },
  Cukup: {
    text: 'text-warn',
    bg: 'bg-warn-soft',
    border: 'border-warn-line',
    bar: '#94590F',
    range: '70 s.d. 89',
  },
  Kurang: {
    text: 'text-danger',
    bg: 'bg-danger-soft',
    border: 'border-danger-line',
    bar: '#A63D33',
    range: '< 70',
  },
};

export function KategoriIcon({
  kategori,
  className = 'h-3.5 w-3.5',
}: {
  kategori: KpiKategori;
  className?: string;
}) {
  switch (kategori) {
    case 'Sangat Baik':
      return <CheckCheck className={className} aria-hidden="true" />;
    case 'Baik':
      return <CheckCircle2 className={className} aria-hidden="true" />;
    case 'Cukup':
      return <AlertTriangle className={className} aria-hidden="true" />;
    case 'Kurang':
      return <AlertOctagon className={className} aria-hidden="true" />;
  }
}

export function KpiStatusBadge({
  kategori,
  compact = false,
}: {
  kategori: KpiKategori;
  compact?: boolean;
}) {
  const style = KATEGORI_STYLE[kategori];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-semibold ${style.bg} ${style.border} ${style.text}`}
    >
      <KategoriIcon kategori={kategori} className="h-3.5 w-3.5 shrink-0" />
      <span>{kategori}</span>
      {!compact && (
        <span className="font-mono-tabular text-[11px] opacity-80">
          ({style.range})
        </span>
      )}
    </span>
  );
}
