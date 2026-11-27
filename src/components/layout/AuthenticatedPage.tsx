'use client';

import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { formatPeriodeLabel } from '@/lib/mbo';
import { fadeUp, MOTION_TOKENS, scaleIn } from '@/lib/motion';
import { ROLE_LABELS, type DataMode, type SessionUser } from '@/lib/types';
import { useAppSession } from './SessionContext';

export function AuthenticatedPage({
  pageTitle,
  pageSubtitle,
  breadcrumbs,
  backHref,
  primaryAction,
  secondaryActions,
  children,
}: {
  pageTitle: string;
  pageSubtitle?: string;
  breadcrumbs: string[];
  backHref?: string;
  primaryAction?: ReactNode | ((user: SessionUser) => ReactNode);
  secondaryActions?: ReactNode | ((user: SessionUser) => ReactNode);
  children: (ctx: {
    user: SessionUser;
    dataMode: DataMode;
    activePeriod: string;
  }) => ReactNode;
}) {
  const router = useRouter();
  const shouldReduce = useReducedMotion();
  const { user, dataMode, activePeriod } = useAppSession();

  const resolvedPrimary =
    typeof primaryAction === 'function' ? primaryAction(user) : primaryAction;
  const resolvedSecondary =
    typeof secondaryActions === 'function'
      ? secondaryActions(user)
      : secondaryActions;

  const scopeLabel =
    user.role === 'KEPALA_DIVISI' && user.divisi
      ? `Divisi ${user.divisi}`
      : user.role === 'KARYAWAN'
      ? `Pribadi (${user.id_karyawan ?? user.nama})`
      : 'Seluruh KPBS Pangalengan';

  return (
    <div>
      {/* PageHeader */}
      <div className="flex flex-col justify-between gap-4 border-b border-line pb-5 sm:flex-row sm:items-end">
        <motion.div
          variants={shouldReduce ? undefined : fadeUp}
          initial={shouldReduce ? false : 'hidden'}
          animate="show"
          className="min-w-0"
        >
          <div className="mb-1.5 flex items-center gap-2 text-xs text-ink-3">
            {backHref && (
              <button
                type="button"
                onClick={() => router.push(backHref)}
                aria-label="Kembali"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-line bg-surface text-ink-2 transition-colors hover:bg-subtle hover:text-ink"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
              </button>
            )}
            <span className="truncate">
              {breadcrumbs.slice(0, 3).join(' / ')}
            </span>
          </div>

          <h1 className="font-display text-[26px] font-semibold tracking-tight text-ink sm:text-3xl xl:text-[34px]">
            {pageTitle}
          </h1>
          {pageSubtitle && (
            <p className="mt-1 max-w-2xl text-sm text-ink-2">{pageSubtitle}</p>
          )}

          <div className="mt-3 inline-flex max-w-full flex-wrap items-center gap-x-1.5 gap-y-1 rounded-full border border-line bg-surface px-3 py-1 text-xs text-ink-2">
            <span className="font-semibold text-ink">
              {ROLE_LABELS[user.role]}
            </span>
            <span>·</span>
            <span>{scopeLabel}</span>
            <span>·</span>
            <span className="font-mono-tabular">
              {formatPeriodeLabel(activePeriod)}
            </span>
            <span>·</span>
            <span
              className={
                dataMode === 'DEMO'
                  ? 'font-semibold text-warn'
                  : 'font-semibold text-brand'
              }
            >
              {dataMode === 'DEMO' ? 'Data Demo' : 'Data Asli KPBS'}
            </span>
          </div>
        </motion.div>

        {(resolvedSecondary || resolvedPrimary) && (
          <motion.div
            variants={shouldReduce ? undefined : scaleIn}
            initial={shouldReduce ? false : 'hidden'}
            animate="show"
            transition={MOTION_TOKENS.springSnappy}
            className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto sm:justify-end"
          >
            {resolvedSecondary}
            {resolvedPrimary && (
              <div className="w-full sm:w-auto [&>*]:w-full sm:[&>*]:w-auto">
                {resolvedPrimary}
              </div>
            )}
          </motion.div>
        )}
      </div>

      <div className="mt-6">
        {children({ user, dataMode, activePeriod })}
      </div>
    </div>
  );
}
