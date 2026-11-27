'use client';

import { motion, useReducedMotion } from 'motion/react';
import { classifyKategori } from '@/lib/mbo';
import { MOTION_TOKENS } from '@/lib/motion';
import { KATEGORI_STYLE } from './KpiStatusBadge';

export function ScoreBar({
  value,
  max = 120,
  showMarkers = true,
  heightClass = 'h-2',
  className = '',
}: {
  value: number;
  max?: number;
  showMarkers?: boolean;
  heightClass?: string;
  className?: string;
}) {
  const shouldReduce = useReducedMotion();
  const clamped = Math.max(0, Math.min(value, max));
  const ratio = max > 0 ? clamped / max : 0;
  const kategori = classifyKategori(value);
  const color = KATEGORI_STYLE[kategori].bar;

  return (
    <div
      className={`relative w-full overflow-hidden rounded-full bg-subtle ${heightClass} ${className}`}
      role="progressbar"
      aria-valuenow={Math.round(clamped * 10) / 10}
      aria-valuemin={0}
      aria-valuemax={max}
    >
      <motion.div
        initial={shouldReduce ? false : { scaleX: 0 }}
        animate={{ scaleX: ratio }}
        transition={shouldReduce ? { duration: 0.1 } : MOTION_TOKENS.springOrganic}
        style={{ backgroundColor: color, transformOrigin: 'left center' }}
        className="h-full w-full rounded-full"
      />
      {showMarkers && max >= 110 && (
        <>
          <span
            aria-hidden="true"
            style={{ left: `${(90 / max) * 100}%` }}
            className="absolute top-0 bottom-0 w-px bg-surface/80"
          />
          <span
            aria-hidden="true"
            style={{ left: `${(110 / max) * 100}%` }}
            className="absolute top-0 bottom-0 w-px bg-surface/80"
          />
        </>
      )}
    </div>
  );
}
