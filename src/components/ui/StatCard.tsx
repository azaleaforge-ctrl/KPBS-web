'use client';

import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from 'motion/react';
import type { LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { MOTION_TOKENS } from '@/lib/motion';
import { RollingScore } from './MboGauge';

export type StatTone = 'brand' | 'info' | 'warn' | 'danger';

const TONE_MAP: Record<
  StatTone,
  { chip: string; bar: string; valueText: string }
> = {
  brand: {
    chip: 'bg-brand-soft text-brand',
    bar: 'bg-brand',
    valueText: 'text-ink',
  },
  info: {
    chip: 'bg-info-soft text-info',
    bar: 'bg-info',
    valueText: 'text-ink',
  },
  warn: {
    chip: 'bg-warn-soft text-warn',
    bar: 'bg-warn',
    valueText: 'text-ink',
  },
  danger: {
    chip: 'bg-danger-soft text-danger',
    bar: 'bg-danger',
    valueText: 'text-danger',
  },
};

export function RollingInt({
  value,
  className = '',
}: {
  value: number;
  className?: string;
}) {
  const shouldReduce = useReducedMotion();
  const motionVal = useMotionValue(0);
  const [animated, setAnimated] = useState(value);

  useEffect(() => {
    if (shouldReduce) return;
    const controls = animate(motionVal, value, {
      duration: 0.6,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => setAnimated(Math.round(latest)),
    });
    return () => controls.stop();
  }, [value, shouldReduce, motionVal]);

  const shown = shouldReduce ? value : animated;
  return <span className={`font-mono-tabular ${className}`}>{shown}</span>;
}

export function StatCard({
  label,
  value,
  format = 'int',
  sub,
  icon: Icon,
  tone = 'brand',
  index = 0,
}: {
  label: string;
  value: number;
  format?: 'score' | 'int';
  sub: string;
  icon: LucideIcon;
  tone?: StatTone;
  index?: number;
}) {
  const shouldReduce = useReducedMotion();
  const cardRef = useRef<HTMLDivElement>(null);
  const style = TONE_MAP[tone];

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    cardRef.current.style.setProperty(
      '--mx',
      `${(((e.clientX - rect.left) / rect.width) * 100).toFixed(1)}%`
    );
    cardRef.current.style.setProperty(
      '--my',
      `${(((e.clientY - rect.top) / rect.height) * 100).toFixed(1)}%`
    );
  };

  return (
    <motion.div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      initial={shouldReduce ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={shouldReduce ? undefined : { y: -3 }}
      transition={{
        delay: shouldReduce ? 0 : index * 0.06,
        ...MOTION_TOKENS.view,
      }}
      className="spotlight relative overflow-hidden rounded-2xl border border-line bg-surface p-4 shadow-soft sm:p-5"
    >
      {/* Garis aksen 3px atas */}
      <motion.span
        aria-hidden="true"
        initial={shouldReduce ? false : { scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{
          delay: shouldReduce ? 0 : index * 0.06 + 0.1,
          ...MOTION_TOKENS.springOrganic,
        }}
        className={`absolute inset-x-0 top-0 h-[3px] origin-left ${style.bar}`}
      />

      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-semibold text-ink-2">{label}</span>
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${style.chip}`}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </div>
      </div>

      <div className="mt-2.5 flex items-baseline gap-2">
        {format === 'score' ? (
          <RollingScore
            value={value}
            className={`font-display text-3xl font-bold tracking-tight ${style.valueText}`}
          />
        ) : (
          <RollingInt
            value={value}
            className={`font-display text-3xl font-bold tracking-tight ${style.valueText}`}
          />
        )}
      </div>

      <p className="mt-1 text-xs text-ink-3">{sub}</p>
    </motion.div>
  );
}
