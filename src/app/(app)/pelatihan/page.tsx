'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { GraduationCap } from 'lucide-react';
import { AuthenticatedPage } from '@/components/layout/AuthenticatedPage';
import { useToast } from '@/components/Providers';
import { Panel } from '@/components/ui/Panel';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import {
  ErrorState,
  GuidedEmptyState,
  TableSkeleton,
} from '@/components/ui/StateViews';
import { apiFetch } from '@/lib/apiClient';
import { formatScoreID } from '@/lib/mbo';
import type { PelatihanStatus, RekomendasiPelatihan } from '@/lib/types';

function PelatihanWorkspace({ activePeriod }: { activePeriod: string }) {
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['pelatihan', activePeriod],
    queryFn: () =>
      apiFetch<{ items: RekomendasiPelatihan[] }>(
        `/api/pelatihan?periode=${encodeURIComponent(activePeriod)}`
      ),
  });

  const statusMutation = useMutation({
    mutationFn: (payload: { id_rekomendasi: string; status: PelatihanStatus }) =>
      apiFetch('/api/pelatihan', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      notify('Status progres pelatihan berhasil diperbarui.');
      queryClient.invalidateQueries({ queryKey: ['pelatihan'] });
    },
  });

  if (query.isLoading) return <TableSkeleton rows={3} />;
  if (query.isError) {
    return (
      <ErrorState
        message="Gagal memuat daftar rekomendasi pelatihan."
        onRetry={() => query.refetch()}
      />
    );
  }

  const items = query.data?.items ?? [];
  if (items.length === 0) {
    return (
      <GuidedEmptyState
        title="Tidak Ada Pelatihan Wajib Saat Ini"
        description="Capaian indikator KPI Anda berada di level aman. Rekomendasi pelatihan muncul otomatis apabila skor < 70 atau ada indikator di bawah target."
      />
    );
  }

  return (
    <div className="space-y-4">
      {items.map((item) => (
        <Panel key={item.id_rekomendasi}>
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-ink">
                  {item.nama_pelatihan}
                </h3>
                <p className="mt-0.5 text-xs text-ink-2">
                  Indikator Pemicu: {item.nama_indikator} · Skor Periode:{' '}
                  <span className="font-mono-tabular font-semibold text-ink">
                    {formatScoreID(item.skor_pemicu)}
                  </span>
                </p>
              </div>
            </div>

            <SegmentedControl
              options={[
                { value: 'ASSIGNED' as PelatihanStatus, label: 'Ditugaskan' },
                { value: 'IN_PROGRESS' as PelatihanStatus, label: 'Sedang Diikuti' },
                { value: 'COMPLETED' as PelatihanStatus, label: 'Selesai' },
              ]}
              value={item.status}
              onChange={(nextStatus) =>
                statusMutation.mutate({
                  id_rekomendasi: item.id_rekomendasi,
                  status: nextStatus,
                })
              }
              layoutId={`pelatihan-step-${item.id_rekomendasi}`}
              size="sm"
              scrollable
              ariaLabel={`Progres ${item.nama_pelatihan}`}
            />
          </div>
        </Panel>
      ))}
    </div>
  );
}

export default function PelatihanPage() {
  return (
    <AuthenticatedPage
      pageTitle="Rekomendasi Pelatihan"
      pageSubtitle="Program pembinaan terarah yang dipicu otomatis dari indikator terlemah Anda."
      breadcrumbs={['Sistem KPI KPBS', 'Rekomendasi Pelatihan']}
      backHref="/kpi-saya"
    >
      {({ activePeriod }) => <PelatihanWorkspace activePeriod={activePeriod} />}
    </AuthenticatedPage>
  );
}
