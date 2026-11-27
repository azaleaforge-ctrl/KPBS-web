'use client';

import { motion, useReducedMotion } from 'motion/react';
import type { LucideIcon } from 'lucide-react';
import { MOTION_TOKENS } from '@/lib/motion';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: LucideIcon;
  count?: number;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  size = 'md',
  scrollable = false,
  ariaLabel = 'Pilihan opsi',
}: {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  layoutId: string;
  size?: 'sm' | 'md';
  scrollable?: boolean;
  ariaLabel?: string;
}) {
  const shouldReduce = useReducedMotion();

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex rounded-xl border border-line bg-subtle p-1 ${
        scrollable ? 'no-scrollbar max-w-full overflow-x-auto' : 'flex-wrap'
      }`}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        const Icon = opt.icon;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`relative inline-flex shrink-0 items-center gap-1.5 rounded-lg font-semibold transition-colors ${
              size === 'sm'
                ? 'min-h-[34px] px-3 py-1 text-xs'
                : 'min-h-[40px] px-3.5 py-1.5 text-xs sm:text-sm'
            } ${active ? 'text-brand' : 'text-ink-2 hover:text-ink'}`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={
                  shouldReduce ? { duration: 0.1 } : MOTION_TOKENS.springSnappy
                }
                className="absolute inset-0 rounded-lg bg-surface shadow-soft"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {Icon && <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
              <span>{opt.label}</span>
              {opt.count !== undefined && (
                <span
                  className={`font-mono-tabular rounded-md px-1.5 py-0.5 text-[11px] ${
                    active
                      ? 'bg-brand-soft text-brand'
                      : 'bg-surface/70 text-ink-3'
                  }`}
                >
                  {opt.count}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
