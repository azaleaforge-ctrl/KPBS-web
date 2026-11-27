'use client';

import { useQuery } from '@tanstack/react-query';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, FileSpreadsheet, History, Lock } from 'lucide-react';
import { useState } from 'react';
import { AuthenticatedPage } from '@/components/layout/AuthenticatedPage';
import { Avatar } from '@/components/ui/Avatar';
import { ButtonLink } from '@/components/ui/Button';
import { SelectInput } from '@/components/ui/Field';
import { Panel } from '@/components/ui/Panel';
import {
  ErrorState,
  GuidedEmptyState,
  TableSkeleton,
} from '@/components/ui/StateViews';
import { apiFetch } from '@/lib/apiClient';
import { formatTanggalID } from '@/lib/mbo';
import { fadeUp } from '@/lib/motion';
import {
  DIVISI_LIST,
  ROLE_LABELS,
  type AuditLog,
  type SessionUser,
} from '@/lib/types';

function getActionDotClass(aksi: string): string {
  if (aksi === 'OVERRIDE_NILAI') return 'bg-warn';
  if (aksi === 'UBAH_TARGET') return 'bg-info';
  if (aksi.startsWith('APPROVE_')) return 'bg-brand';
  if (aksi === 'WIPE_DEMO') return 'bg-danger';
  return 'bg-ink-3';
}

function formatFieldValue(val: unknown): string {
  if (val === null || val === undefined) return '-';
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
}

function AuditLogWorkspace({ user }: { user: SessionUser }) {
  const shouldReduce = useReducedMotion();
  const [divisi, setDivisi] = useState<string>(
    user.role === 'KEPALA_DIVISI' && user.divisi ? user.divisi : 'ALL'
  );

  const query = useQuery({
    queryKey: ['audit-log', { divisi }],
    queryFn: () => {
      const params = new URLSearchParams();
      if (divisi !== 'ALL') params.set('divisi', divisi);
      return apiFetch<{ items: AuditLog[] }>(
        `/api/audit-log?${params.toString()}`
      );
    },
  });

  const items = query.data?.items ?? [];

  return (
    <div className="space-y-5">
      <Panel padded={false} className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-ink-2">
            <Lock className="h-4 w-4 shrink-0 text-brand" />
            <span>
              Jejak Audit Immutabel (Append-Only): catatan perubahan nilai,
              target, dan transisi sistem tidak dapat diubah atau dihapus.
            </span>
          </div>

          {user.role !== 'KEPALA_DIVISI' && (
            <div className="w-full sm:w-48">
              <SelectInput
                aria-label="Filter divisi audit log"
                value={divisi}
                onChange={(e) => setDivisi(e.target.value)}
              >
                <option value="ALL">Semua Divisi</option>
                {DIVISI_LIST.map((d) => (
                  <option key={d} value={d}>
                    Divisi {d}
                  </option>
                ))}
              </SelectInput>
            </div>
          )}
        </div>
      </Panel>

      {query.isLoading ? (
        <TableSkeleton rows={6} />
      ) : query.isError ? (
        <ErrorState
          message="Gagal memuat Audit Log."
          onRetry={() => query.refetch()}
        />
      ) : items.length === 0 ? (
        <GuidedEmptyState
          title="Belum Ada Catatan Audit"
          description="Aktivitas koreksi nilai, perubahan target, dan penghapusan data demo akan tercatat otomatis di sini."
        />
      ) : (
        <div className="relative space-y-4 pl-6">
          <div
            aria-hidden="true"
            className="absolute top-4 bottom-4 left-2.5 w-0.5 bg-line"
          />

          {items.map((log, idx) => {
            const before = log.nilai_sebelum ?? {};
            const after = log.nilai_sesudah ?? {};
            const keys = Array.from(
              new Set([...Object.keys(before), ...Object.keys(after)])
            );
            const dotClass = getActionDotClass(log.aksi);

            return (
              <motion.div
                key={log.id_log}
                variants={shouldReduce ? undefined : fadeUp}
                initial={shouldReduce ? false : 'hidden'}
                whileInView="show"
                viewport={{ once: true, margin: '-40px' }}
                transition={{ delay: shouldReduce ? 0 : Math.min(idx * 0.04, 0.2) }}
                className="relative"
              >
                <span
                  aria-hidden="true"
                  className={`absolute top-6 -left-[20px] h-3 w-3 rounded-full ring-4 ring-canvas ${dotClass}`}
                />

                <Panel padded={false} className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Avatar name={log.aktor_nama ?? 'Sistem'} size="sm" />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-lg border border-line bg-canvas px-2 py-0.5 font-mono-tabular text-xs font-bold text-ink">
                            <History className="h-3 w-3 text-brand" />
                            {log.aksi}
                          </span>
                          <span className="text-xs font-semibold text-ink">
                            {log.aktor_nama}
                          </span>
                        </div>
                        <p className="text-[11px] text-ink-3">
                          {log.aktor_role ? ROLE_LABELS[log.aktor_role] : 'Sistem'}
                          {log.divisi ? ` · Divisi ${log.divisi}` : ''}
                        </p>
                      </div>
                    </div>

                    <span className="font-mono-tabular text-xs text-ink-3">
                      {formatTanggalID(log.created_at)}
                    </span>
                  </div>

                  {log.alasan && (
                    <p className="mt-3 text-sm text-ink">
                      <span className="font-semibold text-ink-2">Alasan:</span>{' '}
                      {log.alasan}
                    </p>
                  )}

                  {keys.length > 0 && (
                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {keys.map((key) => (
                        <div
                          key={key}
                          className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-canvas/70 px-3 py-2 text-xs"
                        >
                          <span className="font-mono-tabular font-semibold text-ink-2">
                            {key}:
                          </span>
                          {key in before && (
                            <>
                              <span className="font-mono-tabular rounded-md bg-danger-soft px-1.5 py-0.5 text-danger line-through">
                                {formatFieldValue(before[key])}
                              </span>
                              <ArrowRight className="h-3 w-3 text-ink-3" />
                            </>
                          )}
                          <span className="font-mono-tabular rounded-md bg-brand-soft px-1.5 py-0.5 font-semibold text-brand">
                            {formatFieldValue(after[key])}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </Panel>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function AuditLogPage() {
  return (
    <AuthenticatedPage
      pageTitle="Audit Log Immutabel"
      pageSubtitle="Riwayat kronologis read-only setiap koreksi nilai, perubahan target, dan keputusan sistem."
      breadcrumbs={['Sistem KPI KPBS', 'Audit Log']}
      backHref="/dashboard"
      primaryAction={(user) =>
        user.role === 'ADMIN_HR' || user.role === 'MANAJER' ? (
          <ButtonLink href="/laporan" variant="primary" icon={FileSpreadsheet}>
            Buka Pusat Laporan PDF/Excel
          </ButtonLink>
        ) : null
      }
    >
      {({ user }) => <AuditLogWorkspace user={user} />}
    </AuthenticatedPage>
  );
}
