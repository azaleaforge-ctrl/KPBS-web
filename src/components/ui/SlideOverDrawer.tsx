'use client';

import { AnimatePresence, motion, useReducedMotion, type PanInfo } from 'motion/react';
import { X } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { MOTION_TOKENS } from '@/lib/motion';

export function SlideOverDrawer({
  open,
  onClose,
  title,
  subtitle,
  children,
  widthClass = 'max-w-xl',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  widthClass?: string;
}) {
  const shouldReduce = useReducedMotion();
  const isMobile = useMediaQuery('(max-width: 639px)');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.y > 120 || info.velocity.y > 600) {
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className={`fixed inset-0 z-50 flex ${
            isMobile ? 'items-end justify-center' : 'justify-end'
          }`}
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={MOTION_TOKENS.micro}
            onClick={onClose}
            className="fixed inset-0 bg-pine/40 backdrop-blur-[3px]"
          />

          {isMobile ? (
            <motion.aside
              initial={shouldReduce ? { opacity: 0 } : { y: '100%' }}
              animate={shouldReduce ? { opacity: 1 } : { y: 0 }}
              exit={shouldReduce ? { opacity: 0 } : { y: '100%' }}
              transition={
                shouldReduce ? { duration: 0.1 } : MOTION_TOKENS.springSnappy
              }
              drag={shouldReduce ? false : 'y'}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.5 }}
              onDragEnd={handleDragEnd}
              className="relative z-10 flex max-h-[88dvh] w-full flex-col rounded-t-3xl border-t border-line bg-surface shadow-float"
              style={{ overscrollBehavior: 'contain' }}
            >
              <div className="flex justify-center pt-2.5 pb-1">
                <span className="h-1.5 w-10 rounded-full bg-line-strong" />
              </div>

              <header className="flex items-start justify-between gap-3 border-b border-line px-5 py-3.5">
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-semibold text-ink">
                    {title}
                  </h2>
                  {subtitle && (
                    <p className="mt-0.5 text-xs text-ink-2">{subtitle}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup panel"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-ink-2 hover:bg-subtle hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              </header>

              <div className="pb-safe flex-1 overflow-y-auto px-5 py-4">
                {children}
              </div>
            </motion.aside>
          ) : (
            <motion.aside
              initial={shouldReduce ? { opacity: 0 } : { x: '100%' }}
              animate={shouldReduce ? { opacity: 1 } : { x: 0 }}
              exit={shouldReduce ? { opacity: 0 } : { x: '100%' }}
              transition={
                shouldReduce ? { duration: 0.1 } : MOTION_TOKENS.springSnappy
              }
              className={`relative z-10 flex h-full w-full ${widthClass} flex-col rounded-l-3xl border-l border-line bg-surface shadow-float`}
              style={{ overscrollBehavior: 'contain' }}
            >
              <header className="flex items-start justify-between gap-3 border-b border-line px-6 py-4">
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-semibold text-ink">
                    {title}
                  </h2>
                  {subtitle && (
                    <p className="mt-0.5 text-xs text-ink-2">{subtitle}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup panel"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-ink-2 transition-colors hover:bg-subtle hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              </header>

              <div className="pb-safe flex-1 overflow-y-auto px-6 py-5">
                {children}
              </div>
            </motion.aside>
          )}
        </div>
      )}
    </AnimatePresence>
  );
}
