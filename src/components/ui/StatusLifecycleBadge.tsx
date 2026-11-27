'use client';

import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Pencil, RotateCcw, Send, ShieldCheck } from 'lucide-react';
import { MOTION_TOKENS } from '@/lib/motion';
import type { PenilaianStatus } from '@/lib/types';

const STATUS_META: Record<
  PenilaianStatus,
  { label: string; style: string; Icon: typeof Pencil }
> = {
  DRAFT: {
    label: 'Draft',
    style: 'border-line-strong bg-subtle text-ink-2',
    Icon: Pencil,
  },
  SUBMITTED: {
    label: 'Menunggu Manajer',
    style: 'border-info-line bg-info-soft text-info',
    Icon: Send,
  },
  APPROVED: {
    label: 'Disetujui Resmi',
    style: 'border-brand-line bg-brand-soft text-brand',
    Icon: ShieldCheck,
  },
  REVISION: {
    label: 'Perlu Revisi',
    style: 'border-warn-line bg-warn-soft text-warn',
    Icon: RotateCcw,
  },
};

export function StatusLifecycleBadge({ status }: { status: PenilaianStatus }) {
  const shouldReduce = useReducedMotion();
  const meta = STATUS_META[status];
  const Icon = meta.Icon;

  return (
    <AnimatePresence mode="wait">
      <motion.span
        key={status}
        initial={shouldReduce ? false : { opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={shouldReduce ? undefined : { opacity: 0, scale: 0.92 }}
        transition={MOTION_TOKENS.micro}
        className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-semibold ${meta.style}`}
      >
        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{meta.label}</span>
      </motion.span>
    </AnimatePresence>
  );
}
