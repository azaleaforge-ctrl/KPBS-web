'use client';

import { motion, useReducedMotion } from 'motion/react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { MOTION_TOKENS } from '@/lib/motion';

const SEGMENT_COLORS = [
  '#1F5F4A',
  '#3C7D64',
  '#6FA58B',
  '#2F5D8A',
  '#5E86AE',
  '#94590F',
];

export function WeightValidatorBar({
  items,
  shakeKey = 0,
}: {
  items: Array<{ id: string; nama: string; bobot: number }>;
  shakeKey?: number;
}) {
  const shouldReduce = useReducedMotion();
  const total = Math.round(items.reduce((s, i) => s + (Number(i.bobot) || 0), 0) * 100) / 100;
  const isValid = Math.abs(total - 100) < 0.001;
  const diff = Math.round((100 - total) * 100) / 100;

  return (
    <motion.div
      key={shakeKey}
      animate={
        !isValid && shakeKey > 0 && !shouldReduce
          ? { x: [0, -6, 6, -4, 4, 0] }
          : { x: 0 }
      }
      transition={{ duration: 0.32 }}
      className={`rounded-2xl border p-4 shadow-soft transition-colors ${
        isValid
          ? 'border-brand-line bg-brand-soft'
          : 'border-warn-line bg-warn-soft'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {isValid ? (
            <motion.div
              initial={shouldReduce ? false : { scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={MOTION_TOKENS.springSnappy}
            >
              <CheckCircle2 className="h-5 w-5 text-brand" />
            </motion.div>
          ) : (
            <AlertTriangle className="h-5 w-5 text-warn" />
          )}
          <div>
            <p
              className={`text-sm font-semibold ${
                isValid ? 'text-brand' : 'text-warn'
              }`}
            >
              {isValid
                ? 'Validasi Bobot Sah: Total Tepat 100%'
                : `Total Bobot Saat Ini ${total}% (Belum Sah)`}
            </p>
            <p className="text-xs text-ink-2">
              {isValid
                ? 'Seluruh bobot indikator divisi berjumlah 100% dan siap diaktifkan.'
                : diff > 0
                ? `Tambahkan ${diff}% lagi agar total mencapai 100%.`
                : `Kurangi ${Math.abs(diff)}% agar total tidak melebihi 100%.`}
            </p>
          </div>
        </div>

        <div className="font-mono-tabular text-lg font-bold text-ink">
          {total}% / 100%
        </div>
      </div>

      {/* Stacked bar proporsional */}
      <div
        className="mt-3 flex h-3 w-full overflow-hidden rounded-xl bg-line"
        role="progressbar"
        aria-valuenow={Math.min(total, 100)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Distribusi bobot indikator KPI"
      >
        {items.map((item, idx) => {
          const widthPct = Math.max(0, Math.min(item.bobot, 100));
          return (
            <motion.div
              key={item.id}
              title={`${item.nama}: ${item.bobot}%`}
              initial={false}
              animate={{ width: `${widthPct}%` }}
              transition={
                shouldReduce ? { duration: 0.1 } : MOTION_TOKENS.springOrganic
              }
              style={{
                backgroundColor:
                  total > 100
                    ? '#A63D33'
                    : SEGMENT_COLORS[idx % SEGMENT_COLORS.length],
              }}
              className="h-full border-r border-white/40 last:border-r-0"
            />
          );
        })}
      </div>

      <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2">
        {items.map((item, idx) => (
          <span key={item.id} className="inline-flex items-center gap-1.5">
            <span
              className="h-2 w-2 rounded-full"
              style={{
                backgroundColor:
                  total > 100
                    ? '#A63D33'
                    : SEGMENT_COLORS[idx % SEGMENT_COLORS.length],
              }}
            />
            <span className="max-w-[180px] truncate">{item.nama}</span>
            <span className="font-mono-tabular font-semibold text-ink">
              {item.bobot}%
            </span>
          </span>
        ))}
      </div>
    </motion.div>
  );
}
