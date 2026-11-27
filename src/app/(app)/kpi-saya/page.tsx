'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  GraduationCap,
  Lock,
  MessageSquareWarning,
  Send,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { AuthenticatedPage } from '@/components/layout/AuthenticatedPage';
import { useToast } from '@/components/Providers';
import { Button } from '@/components/ui/Button';
import { Field, SelectInput, TextArea } from '@/components/ui/Field';
import { KpiTrendChart, type TrendPoint } from '@/components/ui/KpiTrendChart';
import { MboGauge } from '@/components/ui/MboGauge';
import { Panel } from '@/components/ui/Panel';
import { ScoreBar } from '@/components/ui/ScoreBar';
import { SlideOverDrawer } from '@/components/ui/SlideOverDrawer';
import {
  CardGridSkeleton,
  ErrorState,
  GuidedEmptyState,
} from '@/components/ui/StateViews';
import { StatusLifecycleBadge } from '@/components/ui/StatusLifecycleBadge';
import { ApiClientError, apiFetch } from '@/lib/apiClient';
import { formatPeriodeLabel, formatScoreID } from '@/lib/mbo';
import { MOTION_TOKENS } from '@/lib/motion';
import type {
  FeedbackBanding,
  Granularity,
  KaryawanSkorSummary,
  KpiKategori,
  RekomendasiPelatihan,
  SessionUser,
} from '@/lib/types';

const ENCOURAGEMENT_COPY: Record<KpiKategori, string> = {
  'Sangat Baik': 'Luar biasa, pertahankan konsistensi kerja Anda!',
  Baik: 'Kinerja stabil dan sesuai target MBO koperasi.',
  Cukup: 'Ada ruang peningkatan pada beberapa indikator terlemah.',
  Kurang: 'Kami siapkan rekomendasi pelatihan terarah untuk membantu Anda.',
};

function KpiSayaWorkspace({
  user,
  activePeriod,
  bandingOpen,
  setBandingOpen,
}: {
  user: SessionUser;
  activePeriod: string;
  bandingOpen: boolean;
  setBandingOpen: (open: boolean) => void;
}) {
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const shouldReduce = useReducedMotion();

  const [granularity, setGranularity] = useState<Granularity>('MONTHLY');
  const [selectedPenilaianId, setSelectedPenilaianId] = useState('');
  const [kronologi, setKronologi] = useState('');

  const myId = user.id_karyawan ?? '';

  const penilaianQuery = useQuery({
    queryKey: ['penilaian', { self: myId, periode: activePeriod }],
    queryFn: () =>
      apiFetch<{ items: KaryawanSkorSummary[] }>(
        `/api/penilaian?periode=${encodeURIComponent(activePeriod)}`
      ),
    enabled: Boolean(myId),
  });

  const trenQuery = useQuery({
    queryKey: ['tren', myId, granularity],
    queryFn: () =>
      apiFetch<{ points: TrendPoint[] }>(
        `/api/penilaian/tren/${encodeURIComponent(myId)}?granularity=${granularity}`
      ),
    enabled: Boolean(myId),
  });

  const pelatihanQuery = useQuery({
    queryKey: ['pelatihan', activePeriod],
    queryFn: () =>
      apiFetch<{ items: RekomendasiPelatihan[] }>(
        `/api/pelatihan?periode=${encodeURIComponent(activePeriod)}`
      ),
  });

  const bandingQuery = useQuery({
    queryKey: ['banding'],
    queryFn: () => apiFetch<{ items: FeedbackBanding[] }>('/api/banding'),
  });

  const submitBandingMutation = useMutation({
    mutationFn: () =>
      apiFetch('/api/banding', {
        method: 'POST',
        body: JSON.stringify({
          id_penilaian: selectedPenilaianId,
          catatan: kronologi.trim(),
          tipe: 'KEBERATAN_KARYAWAN',
        }),
      }),
    onSuccess: () => {
      notify('Pengajuan keberatan / banding tertulis berhasil dikirim.');
      setBandingOpen(false);
      setKronologi('');
      queryClient.invalidateQueries({ queryKey: ['banding'] });
    },
    onError: (err) => {
      notify(
        err instanceof ApiClientError ? err.message : 'Gagal mengirim keberatan.',
        'error'
      );
    },
  });

  if (penilaianQuery.isLoading) {
    return <CardGridSkeleton count={3} />;
  }

  if (penilaianQuery.isError) {
    return (
      <ErrorState
        message="Gagal memuat hasil KPI pribadi Anda."
        onRetry={() => penilaianQuery.refetch()}
      />
    );
  }

  const myKpi = penilaianQuery.data?.items[0] ?? null;
  const trainings = pelatihanQuery.data?.items ?? [];
  const bandings = bandingQuery.data?.items ?? [];

  const handleOpenBanding = (penId?: string) => {
    if (penId) {
      setSelectedPenilaianId(penId);
    } else if (myKpi?.items[0]) {
      setSelectedPenilaianId(myKpi.items[0].id_penilaian);
    }
    setBandingOpen(true);
  };

  const handleSubmitBanding = (e: FormEvent) => {
    e.preventDefault();
    submitBandingMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2.5 rounded-2xl border border-line bg-surface px-4 py-3 text-xs text-ink-2 shadow-soft">
        <Lock className="h-4 w-4 shrink-0 text-brand" />
        <span>
          Prinsip Kerahasiaan KPI: Skor dan rincian kinerja hanya dapat diakses
          oleh Anda, Kepala Divisi Anda, dan Manajer KPBS.
        </span>
      </div>

      {!myKpi ? (
        <GuidedEmptyState
          title="Belum Ada Skor KPI Resmi"
          description={`Penilaian periode ${formatPeriodeLabel(activePeriod)} Anda sedang dalam proses atau belum disetujui Manajer.`}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Hero Gauge Pribadi + Pesan Dorongan */}
            <div className="lg:col-span-4">
              <Panel className="h-full">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-semibold text-ink-2">
                    {formatPeriodeLabel(myKpi.periode)}
                  </span>
                  <StatusLifecycleBadge status={myKpi.status} />
                </div>
                <MboGauge
                  score={myKpi.total_skor}
                  size={188}
                  subtitle={`${myKpi.indikator_tercapai} dari ${myKpi.total_indikator} indikator mencapai target`}
                />
                <motion.p
                  initial={shouldReduce ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="mt-4 rounded-xl bg-canvas p-3 text-center text-xs font-medium text-ink-2"
                >
                  {ENCOURAGEMENT_COPY[myKpi.kategori]}
                </motion.p>
              </Panel>
            </div>

            {/* Grafik Tren Interaktif */}
            <div className="lg:col-span-8">
              <KpiTrendChart
                points={trenQuery.data?.points ?? []}
                granularity={granularity}
                onGranularityChange={setGranularity}
                loading={trenQuery.isLoading}
              />
            </div>
          </div>

          {/* Rekomendasi Pelatihan Otomatis */}
          <AnimatePresence>
            {(myKpi.total_skor < 70 || trainings.length > 0) && (
              <motion.section
                initial={shouldReduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
                animate={shouldReduce ? { opacity: 1 } : { opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={MOTION_TOKENS.view}
                className="overflow-hidden rounded-2xl border border-warn-line bg-warn-soft p-5 shadow-soft"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface text-warn">
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <h2 className="font-display text-base font-bold text-ink">
                      Rekomendasi Pelatihan & Pembinaan Otomatis
                    </h2>
                    <p className="mt-0.5 text-xs text-ink-2">
                      Dipetakan langsung ke indikator dengan capaian di bawah
                      target agar skor periode berikutnya meningkat.
                    </p>
                    <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {trainings.map((t) => (
                        <div
                          key={t.id_rekomendasi}
                          className="rounded-xl border border-warn-line bg-surface p-3.5"
                        >
                          <p className="text-sm font-bold text-ink">
                            {t.nama_pelatihan}
                          </p>
                          <p className="mt-1 text-xs text-ink-2">
                            Indikator Pemicu: {t.nama_indikator}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.section>
            )}
          </AnimatePresence>

          {/* Rincian Indikator MBO dengan ScoreBar */}
          <Panel
            title="Rincian Pencapaian Indikator MBO Anda"
            description="Klik Banding jika terdapat kondisi lapangan di luar kendali Anda"
          >
            <div className="divide-y divide-line">
              {myKpi.items.map((item) => (
                <div
                  key={item.id_penilaian}
                  className="flex flex-wrap items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-[220px] flex-1">
                    <p className="text-sm font-semibold text-ink">
                      {item.nama_indikator}
                    </p>
                    <div className="mt-1.5 max-w-xs">
                      <ScoreBar value={item.capaian_persen} showMarkers={false} />
                    </div>
                    <p className="font-mono-tabular mt-1.5 text-xs text-ink-2">
                      Bobot {item.bobot_snapshot}% · Target {item.target_snapshot}{' '}
                      {item.satuan} · Realisasi {item.realisasi} {item.satuan} ·
                      Capaian {formatScoreID(item.capaian_persen)}%
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono-tabular text-base font-bold text-brand">
                      {formatScoreID(item.skor)}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={MessageSquareWarning}
                      onClick={() => handleOpenBanding(item.id_penilaian)}
                    >
                      Banding
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        </>
      )}

      {/* Riwayat Banding sebagai Timeline Vertikal */}
      {bandings.length > 0 && (
        <Panel title={`Riwayat Tiket Keberatan / Feedback (${bandings.length})`}>
          <div className="relative space-y-4 pl-5">
            <div
              aria-hidden="true"
              className="absolute top-2 bottom-2 left-2 w-0.5 bg-line"
            />
            {bandings.slice(0, 4).map((b) => {
              const dotCls =
                b.status === 'RESOLVED'
                  ? 'bg-brand'
                  : b.status === 'REJECTED'
                  ? 'bg-danger'
                  : b.status === 'IN_REVIEW'
                  ? 'bg-info'
                  : 'bg-warn';
              return (
                <div
                  key={b.id_feedback}
                  className="relative rounded-xl border border-line bg-canvas/70 p-3.5 text-xs"
                >
                  <span
                    className={`absolute top-4 -left-[17px] h-2.5 w-2.5 rounded-full ring-4 ring-surface ${dotCls}`}
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-ink">
                      {b.nama_indikator}
                    </span>
                    <span className="font-mono-tabular rounded-lg border border-line bg-surface px-2 py-0.5 font-semibold">
                      {b.status}
                    </span>
                  </div>
                  <p className="mt-1 text-ink-2">{b.catatan}</p>
                  {b.tanggapan && (
                    <p className="mt-1.5 font-medium text-brand">
                      Tanggapan: {b.tanggapan}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </Panel>
      )}

      <SlideOverDrawer
        open={bandingOpen}
        onClose={() => setBandingOpen(false)}
        title="Ajukan Keberatan / Banding Tertulis"
        subtitle="Sampaikan kronologi faktual indikator yang ingin ditinjau ulang."
      >
        <form onSubmit={handleSubmitBanding} className="space-y-4">
          <Field label="Indikator yang Disengketakan">
            <SelectInput
              required
              value={selectedPenilaianId}
              onChange={(e) => setSelectedPenilaianId(e.target.value)}
            >
              {(myKpi?.items ?? []).map((item) => (
                <option key={item.id_penilaian} value={item.id_penilaian}>
                  {item.nama_indikator} (Skor {formatScoreID(item.skor)})
                </option>
              ))}
            </SelectInput>
          </Field>

          <Field label="Kronologi Faktual (minimal 10 karakter)">
            <TextArea
              rows={5}
              required
              minLength={10}
              value={kronologi}
              onChange={(e) => setKronologi(e.target.value)}
              placeholder="Tuliskan tanggal, lokasi pos, serta fakta lapangan yang menjelaskan capaian indikator Anda..."
            />
          </Field>

          <Button
            type="submit"
            variant="primary"
            icon={Send}
            fullWidth
            loading={submitBandingMutation.isPending}
            disabled={!selectedPenilaianId}
          >
            Kirim Pengajuan Banding
          </Button>
        </form>
      </SlideOverDrawer>
    </div>
  );
}

export default function KpiSayaPage() {
  const [bandingOpen, setBandingOpen] = useState(false);

  return (
    <AuthenticatedPage
      pageTitle="Skor & Tren Kinerja Saya"
      pageSubtitle="Pantau capaian MBO pribadi, grafik tren waktu, rekomendasi pelatihan, dan pengajuan banding."
      breadcrumbs={['Sistem KPI KPBS', 'Skor & Tren Saya']}
      primaryAction={
        <Button
          variant="primary"
          icon={MessageSquareWarning}
          onClick={() => setBandingOpen(true)}
        >
          Ajukan Keberatan / Banding
        </Button>
      }
    >
      {({ user, activePeriod }) => (
        <KpiSayaWorkspace
          user={user}
          activePeriod={activePeriod}
          bandingOpen={bandingOpen}
          setBandingOpen={setBandingOpen}
        />
      )}
    </AuthenticatedPage>
  );
}
