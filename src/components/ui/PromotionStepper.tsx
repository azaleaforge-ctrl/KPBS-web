'use client';

import { motion, useReducedMotion } from 'motion/react';
import { Check, Clock, XCircle } from 'lucide-react';
import { MOTION_TOKENS } from '@/lib/motion';
import type { PromosiStatus } from '@/lib/types';

const STAGES = [
  { key: 1, title: 'Kepala Divisi', subtitle: 'Pengajuan & Histori KPI' },
  { key: 2, title: 'Penyuluh', subtitle: 'Verifikasi Lapangan' },
  { key: 3, title: 'Manajer', subtitle: 'Keputusan Final' },
];

export function PromotionStepper({ status }: { status: PromosiStatus }) {
  const shouldReduce = useReducedMotion();

  const activeStage =
    status === 'MENUNGGU_PENYULUH'
      ? 2
      : status === 'MENUNGGU_MANAJER'
      ? 3
      : 4;

  const isRejected = status === 'REJECTED';

  const progressPct =
    status === 'MENUNGGU_PENYULUH'
      ? 50
      : status === 'MENUNGGU_MANAJER'
      ? 100
      : 100;

  return (
    <div className="relative py-2">
      <div className="relative flex items-start justify-between gap-2">
        {/* Garis latar belakang */}
        <div
          aria-hidden="true"
          className="absolute top-4 right-8 left-8 h-0.5 bg-line"
        />
        {/* Garis progres teranimasi */}
        <motion.div
          aria-hidden="true"
          initial={shouldReduce ? false : { width: '0%' }}
          animate={{ width: `calc(${progressPct}% - 4rem)` }}
          transition={
            shouldReduce ? { duration: 0.1 } : MOTION_TOKENS.springOrganic
          }
          style={{ left: '2rem' }}
          className={`absolute top-4 h-0.5 ${
            isRejected ? 'bg-danger' : 'bg-brand'
          }`}
        />

        {STAGES.map((stage) => {
          const isCompleted =
            stage.key === 1 ||
            (stage.key === 2 &&
              (status === 'MENUNGGU_MANAJER' || status === 'APPROVED')) ||
            (stage.key === 3 && status === 'APPROVED');

          const isCurrent =
            (stage.key === 2 && status === 'MENUNGGU_PENYULUH') ||
            (stage.key === 3 && status === 'MENUNGGU_MANAJER');

          const isRejectedStage = isRejected && stage.key === 3;

          return (
            <div
              key={stage.key}
              className="relative z-10 flex flex-1 flex-col items-center text-center"
            >
              <motion.div
                animate={
                  isCurrent && !shouldReduce
                    ? { scale: [1, 1.08, 1] }
                    : { scale: 1 }
                }
                transition={{
                  repeat: isCurrent ? Infinity : 0,
                  repeatDelay: 2.2,
                  duration: 0.6,
                }}
                className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold transition-colors ${
                  isRejectedStage
                    ? 'border-danger bg-danger-soft text-danger'
                    : isCompleted
                    ? 'border-brand bg-brand text-white'
                    : isCurrent
                    ? 'border-brand bg-brand-soft text-brand ring-4 ring-brand/15'
                    : 'border-line-strong bg-white text-ink-3'
                }`}
              >
                {isRejectedStage ? (
                  <XCircle className="h-4 w-4" />
                ) : isCompleted ? (
                  <Check className="h-4 w-4" />
                ) : isCurrent ? (
                  <Clock className="h-3.5 w-3.5" />
                ) : (
                  stage.key
                )}
              </motion.div>
              <p className="mt-1.5 text-xs font-semibold text-ink">
                Tahap {stage.key}: {stage.title}
              </p>
              <p className="text-[11px] text-ink-2">{stage.subtitle}</p>
            </div>
          );
        })}
      </div>
      <span className="sr-only">Status alur promosi: {status} (tahap aktif {activeStage})</span>
    </div>
  );
}
