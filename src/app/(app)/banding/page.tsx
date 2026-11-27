'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageSquareWarning, Send } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { AuthenticatedPage } from '@/components/layout/AuthenticatedPage';
import { useToast } from '@/components/Providers';
import { Button } from '@/components/ui/Button';
import { Field, SelectInput, TextArea } from '@/components/ui/Field';
import { Panel } from '@/components/ui/Panel';
import { SlideOverDrawer } from '@/components/ui/SlideOverDrawer';
import {
  ErrorState,
  GuidedEmptyState,
  TableSkeleton,
} from '@/components/ui/StateViews';
import { ApiClientError, apiFetch } from '@/lib/apiClient';
import { formatScoreID, formatTanggalID } from '@/lib/mbo';
import type { BandingStatus, FeedbackBanding, KaryawanSkorSummary } from '@/lib/types';

const STATUS_STYLE: Record<BandingStatus, { chip: string; dot: string; label: string }> = {
  OPEN: {
    chip: 'border-warn-line bg-warn-soft text-warn',
    dot: 'bg-warn',
    label: 'Terbuka (OPEN)',
  },
  IN_REVIEW: {
    chip: 'border-info-line bg-info-soft text-info',
    dot: 'bg-info',
    label: 'Ditinjau (IN_REVIEW)',
  },
  RESOLVED: {
    chip: 'border-brand-line bg-brand-soft text-brand',
    dot: 'bg-brand',
    label: 'Selesai (RESOLVED)',
  },
  REJECTED: {
    chip: 'border-danger-line bg-danger-soft text-danger',
    dot: 'bg-danger',
    label: 'Ditolak (REJECTED)',
  },
};

function BandingWorkspace({
  activePeriod,
  drawerOpen,
  setDrawerOpen,
}: {
  activePeriod: string;
  drawerOpen: boolean;
  setDrawerOpen: (v: boolean) => void;
}) {
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const [selectedPenId, setSelectedPenId] = useState('');
  const [catatan, setCatatan] = useState('');

  const bandingQuery = useQuery({
    queryKey: ['banding'],
    queryFn: () => apiFetch<{ items: FeedbackBanding[] }>('/api/banding'),
  });

  const penilaianQuery = useQuery({
    queryKey: ['penilaian', { periode: activePeriod }],
    queryFn: () =>
      apiFetch<{ items: KaryawanSkorSummary[] }>(
        `/api/penilaian?periode=${encodeURIComponent(activePeriod)}`
      ),
  });

  const submitMutation = useMutation({
    mutationFn: () =>
      apiFetch('/api/banding', {
        method: 'POST',
        body: JSON.stringify({
          id_penilaian:
            selectedPenId || penilaianQuery.data?.items[0]?.items[0]?.id_penilaian,
          catatan: catatan.trim(),
          tipe: 'KEBERATAN_KARYAWAN',
        }),
      }),
    onSuccess: () => {
      notify('Tiket keberatan berhasil dikirim.');
      setDrawerOpen(false);
      setCatatan('');
      queryClient.invalidateQueries({ queryKey: ['banding'] });
    },
    onError: (err) => {
      notify(
        err instanceof ApiClientError ? err.message : 'Gagal mengirim keberatan.',
        'error'
      );
    },
  });

  const items = bandingQuery.data?.items ?? [];
  const kpiItems = penilaianQuery.data?.items[0]?.items ?? [];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitMutation.mutate();
  };

  return (
    <div className="space-y-4">
      {bandingQuery.isLoading ? (
        <TableSkeleton rows={4} />
      ) : bandingQuery.isError ? (
        <ErrorState
          message="Gagal memuat daftar banding."
          onRetry={() => bandingQuery.refetch()}
        />
      ) : items.length === 0 ? (
        <GuidedEmptyState
          title="Belum Ada Pengajuan Banding"
          description="Anda belum memiliki tiket keberatan atau feedback penilaian KPI."
          action={
            <Button
              variant="primary"
              icon={MessageSquareWarning}
              onClick={() => setDrawerOpen(true)}
            >
              Ajukan Keberatan Baru
            </Button>
          }
        />
      ) : (
        <div className="relative space-y-4 pl-6">
          <div
            aria-hidden="true"
            className="absolute top-4 bottom-4 left-2.5 w-0.5 bg-line"
          />
          {items.map((b) => {
            const st = STATUS_STYLE[b.status];
            return (
              <div key={b.id_feedback} className="relative">
                <span
                  aria-hidden="true"
                  className={`absolute top-6 -left-[20px] h-3 w-3 rounded-full ring-4 ring-canvas ${st.dot}`}
                />
                <Panel>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-ink">
                        {b.nama_indikator}
                      </h3>
                      <p className="font-mono-tabular text-xs text-ink-3">
                        Periode {b.periode} · {formatTanggalID(b.created_at)}
                      </p>
                    </div>
                    <span
                      className={`rounded-xl border px-2.5 py-1 text-xs font-semibold ${st.chip}`}
                    >
                      {st.label}
                    </span>
                  </div>
                  <p className="mt-3 text-sm text-ink">{b.catatan}</p>
                  {b.tanggapan && (
                    <div className="mt-3 rounded-xl border border-brand-line bg-brand-soft p-3 text-xs text-brand">
                      <strong>Tanggapan Atasan/Manajer:</strong> {b.tanggapan}
                    </div>
                  )}
                </Panel>
              </div>
            );
          })}
        </div>
      )}

      <SlideOverDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Ajukan Keberatan / Banding"
        subtitle="Pengajuan tertulis resmi sebagai pengganti unggah foto bukti."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Pilih Indikator">
            <SelectInput
              value={selectedPenId || kpiItems[0]?.id_penilaian || ''}
              onChange={(e) => setSelectedPenId(e.target.value)}
            >
              {kpiItems.map((it) => (
                <option key={it.id_penilaian} value={it.id_penilaian}>
                  {it.nama_indikator} (Skor {formatScoreID(it.skor)})
                </option>
              ))}
            </SelectInput>
          </Field>
          <Field label="Kronologi Faktual (min. 10 karakter)">
            <TextArea
              rows={5}
              required
              minLength={10}
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
            />
          </Field>
          <Button
            type="submit"
            variant="primary"
            icon={Send}
            fullWidth
            loading={submitMutation.isPending}
            disabled={kpiItems.length === 0}
          >
            Kirim Pengajuan Banding
          </Button>
        </form>
      </SlideOverDrawer>
    </div>
  );
}

export default function BandingPage() {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <AuthenticatedPage
      pageTitle="Banding & Feedback Penilaian"
      pageSubtitle="Pantau status penyelesaian tiket keberatan tertulis Anda (OPEN, IN_REVIEW, RESOLVED)."
      breadcrumbs={['Sistem KPI KPBS', 'Banding / Keberatan']}
      backHref="/kpi-saya"
      primaryAction={
        <Button
          variant="primary"
          icon={MessageSquareWarning}
          onClick={() => setDrawerOpen(true)}
        >
          Ajukan Keberatan
        </Button>
      }
    >
      {({ activePeriod }) => (
        <BandingWorkspace
          activePeriod={activePeriod}
          drawerOpen={drawerOpen}
          setDrawerOpen={setDrawerOpen}
        />
      )}
    </AuthenticatedPage>
  );
}
