'use client';

import { motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { MOTION_TOKENS } from '@/lib/motion';
import type { KpiKategori } from '@/lib/types';
import { KategoriIcon, KATEGORI_STYLE } from './KpiStatusBadge';

const KATEGORI_ORDER: KpiKategori[] = [
  'Sangat Baik',
  'Baik',
  'Cukup',
  'Kurang',
];

export function CategoryDonut({
  distribusi,
  selected,
  onSelect,
}: {
  distribusi: Record<KpiKategori, number>;
  selected: KpiKategori | 'ALL';
  onSelect: (kat: KpiKategori | 'ALL') => void;
}) {
  const shouldReduce = useReducedMotion();
  const [hovered, setHovered] = useState<KpiKategori | null>(null);

  const total = KATEGORI_ORDER.reduce((s, k) => s + (distribusi[k] ?? 0), 0);
  const size = 188;
  const radius = 70;
  const circumference = 2 * Math.PI * radius;

  const segments = KATEGORI_ORDER.reduce<
    Array<{
      kategori: KpiKategori;
      count: number;
      pct: number;
      len: number;
      offset: number;
    }>
  >((acc, kat) => {
    const count = distribusi[kat] ?? 0;
    const pct = total > 0 ? count / total : 0;
    const len = pct * circumference;
    const prevSum = acc.reduce((s, x) => s + x.len, 0);
    acc.push({
      kategori: kat,
      count,
      pct,
      len,
      offset: -prevSum,
    });
    return acc;
  }, []);

  const activeKategori = hovered ?? (selected !== 'ALL' ? selected : null);

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
      <div className="relative flex shrink-0 items-center justify-center">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          role="img"
          aria-label={`Distribusi kategori KPI dari total ${total} karyawan`}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#ECEBE4"
            strokeWidth={18}
          />
          {segments.map((seg, idx) => {
            if (seg.len <= 0) return null;
            const isSelected = selected === seg.kategori;
            const isDimmed = selected !== 'ALL' && !isSelected;
            const strokeW = isSelected || hovered === seg.kategori ? 22 : 18;
            return (
              <motion.circle
                key={seg.kategori}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={KATEGORI_STYLE[seg.kategori].bar}
                strokeWidth={strokeW}
                strokeDasharray={`${seg.len} ${circumference}`}
                strokeDashoffset={seg.offset}
                initial={shouldReduce ? false : { opacity: 0 }}
                animate={{ opacity: isDimmed ? 0.35 : 1 }}
                transition={{
                  delay: shouldReduce ? 0 : idx * 0.08,
                  ...MOTION_TOKENS.view,
                }}
                onMouseEnter={() => setHovered(seg.kategori)}
                onMouseLeave={() => setHovered(null)}
                onClick={() =>
                  onSelect(selected === seg.kategori ? 'ALL' : seg.kategori)
                }
                className="cursor-pointer transition-[stroke-width]"
              />
            );
          })}
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
          <span className="text-[11px] font-semibold text-ink-3 uppercase">
            {activeKategori ? activeKategori : 'Total Dinilai'}
          </span>
          <span className="font-mono-tabular font-display text-3xl font-bold text-ink">
            {activeKategori ? distribusi[activeKategori] : total}
          </span>
          <span className="text-[11px] text-ink-2">
            {activeKategori && total > 0
              ? `${Math.round((distribusi[activeKategori] / total) * 100)}% dari ${total}`
              : 'karyawan'}
          </span>
        </div>
      </div>

      {/* Legend interaktif 4 kategori */}
      <div className="grid w-full grid-cols-2 gap-2.5">
        {KATEGORI_ORDER.map((kat) => {
          const count = distribusi[kat] ?? 0;
          const active = selected === kat;
          const style = KATEGORI_STYLE[kat];
          return (
            <button
              key={kat}
              type="button"
              onClick={() => onSelect(active ? 'ALL' : kat)}
              onMouseEnter={() => setHovered(kat)}
              onMouseLeave={() => setHovered(null)}
              className={`flex items-center justify-between rounded-xl border p-3 text-left transition-all ${
                active
                  ? `${style.bg} ${style.border} ring-2 ring-brand/25`
                  : 'border-line bg-canvas/60 hover:bg-surface'
              }`}
            >
              <div className="min-w-0">
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold ${style.text}`}
                >
                  <KategoriIcon kategori={kat} className="h-3.5 w-3.5" />
                  <span className="truncate">{kat}</span>
                </span>
                <p className="font-mono-tabular mt-0.5 text-[11px] text-ink-3">
                  {style.range}
                </p>
              </div>
              <span className="font-mono-tabular text-lg font-bold text-ink">
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
