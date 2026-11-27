'use client';

import { motion, useReducedMotion } from 'motion/react';
import type { LucideIcon } from 'lucide-react';
import { useRef, type PointerEvent, type ReactNode } from 'react';
import { MOTION_TOKENS } from '@/lib/motion';

export function Panel({
  title,
  description,
  action,
  icon: Icon,
  children,
  className = '',
  padded = true,
  interactive = false,
  onClick,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  icon?: LucideIcon;
  children: ReactNode;
  className?: string;
  padded?: boolean;
  interactive?: boolean;
  onClick?: () => void;
}) {
  const shouldReduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!interactive || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    ref.current.style.setProperty('--mx', `${xPct.toFixed(1)}%`);
    ref.current.style.setProperty('--my', `${yPct.toFixed(1)}%`);
  };

  return (
    <motion.section
      ref={ref}
      onPointerMove={interactive ? handlePointerMove : undefined}
      onClick={onClick}
      whileHover={interactive && !shouldReduce ? { y: -2 } : undefined}
      transition={MOTION_TOKENS.micro}
      className={`rounded-2xl border border-line bg-surface shadow-soft ${
        interactive ? 'spotlight transition-colors' : ''
      } ${padded ? 'p-5 sm:p-6' : ''} ${className}`}
    >
      {(title || description || action || Icon) && (
        <header
          className={`flex flex-wrap items-start justify-between gap-3 ${
            padded ? 'mb-4' : 'px-5 pt-5 pb-4'
          }`}
        >
          <div className="flex min-w-0 items-start gap-3">
            {Icon && (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </div>
            )}
            <div className="min-w-0">
              {title && (
                <h2 className="font-display text-lg font-semibold text-ink">
                  {title}
                </h2>
              )}
              {description && (
                <p className="mt-0.5 text-sm text-ink-2">{description}</p>
              )}
            </div>
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </header>
      )}
      {children}
    </motion.section>
  );
}
