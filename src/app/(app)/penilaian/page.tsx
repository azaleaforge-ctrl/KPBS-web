'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Edit3,
  Pencil,
  Save,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { AuthenticatedPage } from '@/components/layout/AuthenticatedPage';
import { useToast } from '@/components/Providers';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Field, SelectInput, TextArea, TextInput } from '@/components/ui/Field';
import { KpiStatusBadge } from '@/components/ui/KpiStatusBadge';
import { MboGauge } from '@/components/ui/MboGauge';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { Panel } from '@/components/ui/Panel';
import { ScoreBar } from '@/components/ui/ScoreBar';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import {
  ErrorState,
  GuidedEmptyState,
  TableSkeleton,
} from '@/components/ui/StateViews';
import { StatusLifecycleBadge } from '@/components/ui/StatusLifecycleBadge';
import { ApiClientError, apiFetch } from '@/lib/apiClient';
import {
  calculateCapaian,
  calculateSkorIndikator,
  classifyKategori,
  formatPeriodeLabel,
  formatScoreID,
  round1,
} from '@/lib/mbo';
import { MOTION_TOKENS } from '@/lib/motion';
import type {
  Granularity,
  Indikator,
  Karyawan,
  KaryawanSkorSummary,
  PenilaianStatus,
  SessionUser,
} from '@/lib/types';

function PenilaianStatusStepper({ status }: { status?: PenilaianStatus }) {
  const stepIdx = status === 'APPROVED' ? 3 : status === 'SUBMITTED' ? 2 : 1;
  const steps = [
    { idx: 1, label: 'Draft', Icon: Pencil },
    { idx: 2, label: 'Menunggu Manajer', Icon: Send },
    { idx: 3, label: 'Disetujui', Icon: ShieldCheck },
  ];
  return (
    <div className="flex flex-wrap items-center gap-2">
      {steps.map((st, i) => {
        const done = stepIdx >= st.idx;
        const active = stepIdx === st.idx;
        const Icon = st.Icon;
        return (
          <div key={st.idx} className="flex items-center gap-2">
            {i > 0 && <span className="h-px w-4 bg-line-strong" />}
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                active
                  ? 'border-brand bg-brand-soft text-brand'
                  : done
                  ? 'border-brand-line bg-surface text-brand'
                  : 'border-line bg-canvas text-ink-3'
              }`}
            >
              <Icon className="h-3 w-3" />
              <span>{st.label}</span>
            </span>
          </div>
        );
      })}
    </div>
  );
}

function PenilaianWorkspace({
  user,
  activePeriod,
}: {
  user: SessionUser;
  activePeriod: string;
}) {
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const shouldReduce = useReducedMotion();

  const [granularity, setGranularity] = useState<Granularity>('MONTHLY');
  const [periode, setPeriode] = useState(activePeriod);
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [realisasiEdits, setRealisasiEdits] = useState<Record<string, number>>({});
  const [catatanPenilaian, setCatatanPenilaian] = useState('');
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});

  const [overrideTarget, setOverrideTarget] = useState<{
    id_penilaian: string;
    nama_karyawan: string;
    nama_indikator: string;
    skorLama: number;
    realisasiLama: number;
    bobot: number;
  } | null>(null);
  const [overrideSkor, setOverrideSkor] = useState('');
  const [overrideAlasan, setOverrideAlasan] = useState('');

  const periodeOptions = useMemo(() => {
    if (granularity === 'WEEKLY') {
      return ['2025-W44', '2025-W43', '2025-W42'];
    }
    if (granularity === 'DAILY') {
      return ['2025-10-26', '2025-10-25', '2025-10-24'];
    }
    return ['2025-10', '2025-09', '2025-08'];
  }, [granularity]);

  const effectivePeriode = periodeOptions.includes(periode)
    ? periode
    : periodeOptions[0];

  const penilaianQuery = useQuery({
    queryKey: ['penilaian', { periode: effectivePeriode, granularity }],
    queryFn: () =>
      apiFetch<{ items: KaryawanSkorSummary[]; periode: string }>(
        `/api/penilaian?periode=${encodeURIComponent(effectivePeriode)}&granularity=${granularity}`
      ),
  });

  const karyawanQuery = useQuery({
    queryKey: ['karyawan', { forPenilaian: true }],
    queryFn: () => apiFetch<{ items: Karyawan[] }>('/api/karyawan'),
    enabled: user.role === 'KEPALA_DIVISI' || user.role === 'ADMIN_HR',
  });

  const indikatorQuery = useQuery({
    queryKey: ['indikator', 'ALL'],
    queryFn: () => apiFetch<{ items: Indikator[] }>('/api/indikator'),
  });

  const employees = useMemo(
    () => karyawanQuery.data?.items ?? [],
    [karyawanQuery.data]
  );
  const effectiveEmpId = selectedEmpId || employees[0]?.id_karyawan || '';

  const selectedEmployee = employees.find((e) => e.id_karyawan === effectiveEmpId);
  const existingSummary = penilaianQuery.data?.items.find(
    (s) => s.id_karyawan === effectiveEmpId
  );

  const empIndicators = useMemo(() => {
    if (!selectedEmployee || !indikatorQuery.data?.items) return [];
    return indikatorQuery.data.items.filter(
      (i) => i.divisi === selectedEmployee.divisi && i.is_active
    );
  }, [selectedEmployee, indikatorQuery.data]);

  const realisasiMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const ind of empIndicators) {
      const editKey = `${effectiveEmpId}:${effectivePeriode}:${granularity}:${ind.id_indikator}`;
      if (editKey in realisasiEdits) {
        map[ind.id_indikator] = realisasiEdits[editKey];
      } else {
        const existingItem = existingSummary?.items.find(
          (x) => x.id_indikator === ind.id_indikator
        );
        map[ind.id_indikator] = existingItem
          ? existingItem.realisasi
          : ind.target;
      }
    }
    return map;
  }, [
    empIndicators,
    existingSummary,
    realisasiEdits,
    effectiveEmpId,
    effectivePeriode,
    granularity,
  ]);

  const liveRows = empIndicators.map((ind) => {
    const realisasi = realisasiMap[ind.id_indikator] ?? 0;
    const capaian = calculateCapaian(realisasi, ind.target, ind.arah);
    const skor = calculateSkorIndikator(capaian, ind.bobot);
    return { ind, realisasi, capaian, skor };
  });
  const liveTotalSkor = round1(liveRows.reduce((s, r) => s + r.skor, 0));
  const liveKategori = classifyKategori(liveTotalSkor);

  const draftMutation = useMutation({
    mutationFn: () =>
      apiFetch('/api/penilaian/draft', {
        method: 'POST',
        body: JSON.stringify({
          id_karyawan: effectiveEmpId,
          periode: effectivePeriode,
          granularity,
          id_lokasi: selectedEmployee?.id_lokasi,
          catatan: catatanPenilaian || null,
          items: liveRows.map((r) => ({
            id_indikator: r.ind.id_indikator,
            realisasi: Number(r.realisasi),
          })),
        }),
      }),
    onSuccess: () => {
      notify('Draft realisasi KPI berhasil disimpan.');
      queryClient.invalidateQueries({ queryKey: ['penilaian'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => {
      notify(
        err instanceof ApiClientError ? err.message : 'Gagal menyimpan draft.',
        'error'
      );
    },
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      await apiFetch('/api/penilaian/draft', {
        method: 'POST',
        body: JSON.stringify({
          id_karyawan: effectiveEmpId,
          periode: effectivePeriode,
          granularity,
          id_lokasi: selectedEmployee?.id_lokasi,
          catatan: catatanPenilaian || null,
          items: liveRows.map((r) => ({
            id_indikator: r.ind.id_indikator,
            realisasi: Number(r.realisasi),
          })),
        }),
      });
      return apiFetch(`/api/penilaian/${encodeURIComponent(effectiveEmpId)}/submit`, {
        method: 'POST',
        body: JSON.stringify({ periode: effectivePeriode, granularity }),
      });
    },
    onSuccess: () => {
      notify('Penilaian KPI dikirim ke antrean persetujuan Manajer.');
      queryClient.invalidateQueries({ queryKey: ['penilaian'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => {
      notify(
        err instanceof ApiClientError ? err.message : 'Gagal mengirim penilaian.',
        'error'
      );
    },
  });

  const approveMutation = useMutation({
    mutationFn: (idKaryawan: string) =>
      apiFetch(`/api/penilaian/${encodeURIComponent(idKaryawan)}/approve`, {
        method: 'POST',
        body: JSON.stringify({ periode: effectivePeriode, granularity }),
      }),
    onSuccess: () => {
      notify('Penilaian KPI resmi disetujui Manajer.');
      queryClient.invalidateQueries({ queryKey: ['penilaian'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['audit-log'] });
    },
    onError: (err) => {
      notify(
        err instanceof ApiClientError ? err.message : 'Gagal menyetujui penilaian.',
        'error'
      );
    },
  });

  const overrideMutation = useMutation({
    mutationFn: () =>
      apiFetch(
        `/api/penilaian/${encodeURIComponent(overrideTarget!.id_penilaian)}/override`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            skorBaru: Number(overrideSkor),
            alasan: overrideAlasan.trim(),
          }),
        }
      ),
    onSuccess: () => {
      notify('Koreksi manual tersimpan dan tercatat permanen di Audit Log.');
      setOverrideTarget(null);
      setOverrideAlasan('');
      queryClient.invalidateQueries({ queryKey: ['penilaian'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['audit-log'] });
    },
    onError: (err) => {
      notify(
        err instanceof ApiClientError ? err.message : 'Gagal melakukan koreksi.',
        'error'
      );
    },
  });

  const summaries = penilaianQuery.data?.items ?? [];
  const submittedQueue = summaries.filter((s) => s.status === 'SUBMITTED');

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      {/* Bar Pilih Rentang Waktu & Periode */}
      <Panel padded={false} className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <SegmentedControl
              options={[
                { value: 'MONTHLY' as Granularity, label: 'Bulanan' },
                { value: 'WEEKLY' as Granularity, label: 'Mingguan' },
                { value: 'DAILY' as Granularity, label: 'Harian' },
              ]}
              value={granularity}
              onChange={setGranularity}
              layoutId="penilaian-granularity"
              size="sm"
              ariaLabel="Rentang penilaian"
            />
            <div className="w-44">
              <SelectInput
                aria-label="Pilih periode"
                value={effectivePeriode}
                onChange={(e) => setPeriode(e.target.value)}
              >
                {periodeOptions.map((p) => (
                  <option key={p} value={p}>
                    {formatPeriodeLabel(p)}
                  </option>
                ))}
              </SelectInput>
            </div>
          </div>

          <PenilaianStatusStepper status={existingSummary?.status} />
        </div>
      </Panel>

      {/* Mode Input Kepala Divisi / Admin HR */}
      {(user.role === 'KEPALA_DIVISI' || user.role === 'ADMIN_HR') && (
        <>
          {employees.length === 0 ? (
            <GuidedEmptyState
              title="Belum Ada Karyawan untuk Dinilai"
              description="Tambahkan atau impor data karyawan terlebih dahulu sebelum mengisi penilaian MBO."
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <Panel
                  title="Formulir Realisasi Indikator"
                  description="Ketik angka realisasi, capaian dibatasi maksimal 120%"
                >
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
                      <div className="min-w-[220px] flex-1">
                        <Field
                          label="Pilih Karyawan yang Dinilai"
                          htmlFor="select-emp-penilaian"
                        >
                          <SelectInput
                            id="select-emp-penilaian"
                            value={effectiveEmpId}
                            onChange={(e) => setSelectedEmpId(e.target.value)}
                          >
                            {employees.map((e) => (
                              <option key={e.id_karyawan} value={e.id_karyawan}>
                                {e.id_karyawan} · {e.nama} ({e.divisi})
                              </option>
                            ))}
                          </SelectInput>
                        </Field>
                      </div>
                      {existingSummary && (
                        <StatusLifecycleBadge status={existingSummary.status} />
                      )}
                    </div>

                    <div className="space-y-3">
                      {liveRows.map(({ ind, realisasi, capaian, skor }) => (
                        <div
                          key={ind.id_indikator}
                          className="rounded-xl border border-line bg-canvas/70 p-4"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-semibold text-ink">
                                {ind.nama_indikator}
                              </p>
                              <p className="font-mono-tabular text-xs text-ink-2">
                                Bobot {ind.bobot}% · Target{' '}
                                {ind.arah === 'lower_is_better' ? '≤' : '≥'}{' '}
                                {ind.target} {ind.satuan}
                              </p>
                            </div>
                            <div className="text-right">
                              <span className="font-mono-tabular text-sm font-bold text-brand">
                                Skor {formatScoreID(skor)}
                              </span>
                              <p className="font-mono-tabular text-[11px] text-ink-3">
                                Capaian {formatScoreID(capaian)}%
                              </p>
                            </div>
                          </div>

                          <div className="mt-2.5">
                            <ScoreBar value={capaian} showMarkers={false} />
                          </div>

                          <div className="mt-3 flex items-center justify-between gap-3">
                            <label className="text-xs font-semibold text-ink">
                              Realisasi ({ind.satuan})
                            </label>
                            <TextInput
                              type="number"
                              step="0.1"
                              min={0}
                              value={realisasi}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                const editKey = `${effectiveEmpId}:${effectivePeriode}:${granularity}:${ind.id_indikator}`;
                                setRealisasiEdits((prev) => ({
                                  ...prev,
                                  [editKey]: Number.isFinite(val) ? val : 0,
                                }));
                              }}
                              className="font-mono-tabular w-32 text-right font-bold"
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <Field label="Catatan Pembinaan (Opsional)">
                      <TextArea
                        rows={2}
                        value={catatanPenilaian}
                        onChange={(e) => setCatatanPenilaian(e.target.value)}
                        placeholder="Tuliskan catatan pembinaan atau konteks capaian periode ini..."
                      />
                    </Field>

                    <div className="hidden justify-end gap-3 border-t border-line pt-4 md:flex">
                      <Button
                        variant="secondary"
                        icon={Save}
                        loading={draftMutation.isPending}
                        onClick={() => draftMutation.mutate()}
                      >
                        Simpan Draft
                      </Button>
                      <Button
                        variant="primary"
                        icon={Send}
                        loading={submitMutation.isPending}
                        onClick={() => submitMutation.mutate()}
                      >
                        Kirim ke Manajer (Submit)
                      </Button>
                    </div>
                  </div>
                </Panel>
              </div>

              {/* Panel Kanan Desktop: Gauge Sticky */}
              <div className="hidden lg:col-span-5 lg:block">
                <div className="sticky top-20">
                  <Panel
                    title="Pratinjau Skor MBO Real-Time"
                    description="Dihitung otomatis dari realisasi, target, dan bobot"
                  >
                    <div className="pt-2">
                      <MboGauge
                        score={liveTotalSkor}
                        subtitle={`${selectedEmployee?.nama ?? ''} · ${liveKategori}`}
                      />
                    </div>
                  </Panel>
                </div>
              </div>
            </div>
          )}

          {/* Mobile Sticky Summary Bar di atas Bottom Nav */}
          {employees.length > 0 && (
            <div className="fixed inset-x-3 bottom-24 z-30 flex items-center justify-between gap-2 rounded-2xl border border-line bg-surface p-3 shadow-float md:hidden">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono-tabular text-lg font-bold text-ink">
                    {formatScoreID(liveTotalSkor)}
                  </span>
                  <KpiStatusBadge kategori={liveKategori} compact />
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <Button
                  variant="secondary"
                  size="sm"
                  loading={draftMutation.isPending}
                  onClick={() => draftMutation.mutate()}
                >
                  Draft
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  loading={submitMutation.isPending}
                  onClick={() => submitMutation.mutate()}
                >
                  Kirim
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Antrean Persetujuan Manajer & Koreksi Manual (Override) */}
      {(user.role === 'MANAJER' || user.role === 'ADMIN_HR') && (
        <section className="space-y-4">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              {user.role === 'MANAJER'
                ? `Antrean Persetujuan Manajer (${submittedQueue.length} menunggu)`
                : 'Daftar Penilaian & Koreksi Manual'}
            </h2>
            <p className="text-xs text-ink-2">
              Manajer dapat menyetujui penilaian SUBMITTED atau melakukan koreksi
              manual dengan alasan wajib.
            </p>
          </div>

          {penilaianQuery.isLoading ? (
            <TableSkeleton rows={6} />
          ) : penilaianQuery.isError ? (
            <ErrorState
              message="Gagal memuat daftar penilaian."
              onRetry={() => penilaianQuery.refetch()}
            />
          ) : summaries.length === 0 ? (
            <GuidedEmptyState
              title="Belum Ada Penilaian pada Periode Ini"
              description="Penilaian yang disimpan atau dikirim oleh Kepala Divisi akan muncul di sini."
            />
          ) : (
            <div className="space-y-3">
              {(user.role === 'MANAJER'
                ? [
                    ...submittedQueue,
                    ...summaries.filter((s) => s.status !== 'SUBMITTED'),
                  ]
                : summaries
              ).map((summary) => {
                const isExpanded =
                  expandedCards[summary.id_karyawan] ??
                  summary.status === 'SUBMITTED';
                return (
                  <Panel key={summary.id_karyawan} padded={false} className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <Avatar name={summary.nama} size="md" />
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-bold text-ink">
                              {summary.nama}
                            </h3>
                            <StatusLifecycleBadge status={summary.status} />
                            <KpiStatusBadge kategori={summary.kategori} compact />
                          </div>
                          <p className="mt-1 text-xs text-ink-2">
                            {summary.id_karyawan} · {summary.divisi} ·{' '}
                            {summary.jabatan} · {summary.nama_lokasi}
                          </p>
                          <div className="mt-2.5 flex items-center gap-3">
                            <div className="w-32">
                              <ScoreBar value={summary.total_skor} />
                            </div>
                            <span className="font-mono-tabular text-sm font-bold text-ink">
                              {formatScoreID(summary.total_skor)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setExpandedCards((p) => ({
                              ...p,
                              [summary.id_karyawan]: !isExpanded,
                            }))
                          }
                        >
                          <span>Rincian</span>
                          <ChevronDown
                            className={`h-4 w-4 transition-transform ${
                              isExpanded ? 'rotate-180' : ''
                            }`}
                          />
                        </Button>

                        {user.role === 'MANAJER' &&
                          summary.status === 'SUBMITTED' && (
                            <Button
                              variant="primary"
                              icon={ShieldCheck}
                              loading={approveMutation.isPending}
                              onClick={() =>
                                approveMutation.mutate(summary.id_karyawan)
                              }
                            >
                              Setujui (Approve)
                            </Button>
                          )}
                      </div>
                    </div>

                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          initial={
                            shouldReduce
                              ? { opacity: 0 }
                              : { opacity: 0, height: 0 }
                          }
                          animate={
                            shouldReduce
                              ? { opacity: 1 }
                              : { opacity: 1, height: 'auto' }
                          }
                          exit={
                            shouldReduce
                              ? { opacity: 0 }
                              : { opacity: 0, height: 0 }
                          }
                          transition={MOTION_TOKENS.view}
                          className="overflow-hidden"
                        >
                          <div className="mt-4 divide-y divide-line border-t border-line pt-2">
                            {summary.items.map((item) => (
                              <div
                                key={item.id_penilaian}
                                className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-xs"
                              >
                                <div className="min-w-[200px] flex-1">
                                  <span className="font-semibold text-ink">
                                    {item.nama_indikator}
                                  </span>
                                  <span className="font-mono-tabular ml-2 text-ink-2">
                                    (Bobot {item.bobot_snapshot}% · Target{' '}
                                    {item.target_snapshot} {item.satuan} ·
                                    Realisasi {item.realisasi} {item.satuan})
                                  </span>
                                </div>
                                <div className="flex items-center gap-3">
                                  <span className="font-mono-tabular font-bold text-brand">
                                    Skor {formatScoreID(item.skor)}
                                  </span>
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    icon={Edit3}
                                    onClick={() => {
                                      setOverrideTarget({
                                        id_penilaian: item.id_penilaian,
                                        nama_karyawan: summary.nama,
                                        nama_indikator: item.nama_indikator,
                                        skorLama: item.skor,
                                        realisasiLama: item.realisasi,
                                        bobot: item.bobot_snapshot,
                                      });
                                      setOverrideSkor(String(item.skor));
                                      setOverrideAlasan('');
                                    }}
                                  >
                                    Koreksi
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </Panel>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Modal Koreksi Manual (Override) Wajib Alasan */}
      <ModalDialog
        open={overrideTarget !== null}
        onClose={() => setOverrideTarget(null)}
        title="Koreksi Manual Nilai KPI (Override)"
        subtitle={
          overrideTarget
            ? `${overrideTarget.nama_karyawan} · ${overrideTarget.nama_indikator}`
            : ''
        }
      >
        {overrideTarget && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              overrideMutation.mutate();
            }}
            className="space-y-4"
          >
            <Field
              label={`Skor Baru (maksimal ${round1((120 * overrideTarget.bobot) / 100)})`}
            >
              <TextInput
                type="number"
                step="0.1"
                min={0}
                max={round1((120 * overrideTarget.bobot) / 100)}
                required
                value={overrideSkor}
                onChange={(e) => setOverrideSkor(e.target.value)}
                className="font-mono-tabular font-bold"
              />
            </Field>

            <Field
              label="Alasan Koreksi Wajib (minimal 10 karakter)"
              error={
                overrideAlasan.trim().length > 0 &&
                overrideAlasan.trim().length < 10
                  ? `Alasan masih ${overrideAlasan.trim().length}/10 karakter.`
                  : null
              }
            >
              <TextArea
                rows={3}
                required
                minLength={10}
                value={overrideAlasan}
                onChange={(e) => setOverrideAlasan(e.target.value)}
                placeholder="Jelaskan dasar faktual koreksi nilai (mis. berita acara lapangan atau verifikasi absensi)..."
              />
            </Field>

            <div className="rounded-xl border border-warn-line bg-warn-soft p-3.5 text-xs">
              <p className="flex items-center gap-1.5 font-semibold text-warn">
                <AlertTriangle className="h-4 w-4" />
                Pratinjau Audit Log Immutabel
              </p>
              <p className="font-mono-tabular mt-1 text-ink-2">
                Perubahan: {formatScoreID(overrideTarget.skorLama)} →{' '}
                {overrideSkor ? formatScoreID(Number(overrideSkor)) : '-'} ·
                Aktor: {user.nama}
              </p>
              <p className="mt-1 text-ink-2">
                Alasan: {overrideAlasan.trim() || '(menunggu pengisian alasan)'}
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setOverrideTarget(null)}>
                Batal
              </Button>
              <Button
                type="submit"
                variant="primary"
                icon={CheckCircle2}
                loading={overrideMutation.isPending}
                disabled={overrideAlasan.trim().length < 10}
              >
                Simpan Koreksi & Catat Audit
              </Button>
            </div>
          </form>
        )}
      </ModalDialog>
    </div>
  );
}

export default function PenilaianPage() {
  return (
    <AuthenticatedPage
      pageTitle="Input & Persetujuan Penilaian KPI"
      pageSubtitle="Pengisian realisasi MBO, pratinjau capaian maksimal 120%, approval Manajer, dan koreksi manual beraudit."
      breadcrumbs={['Sistem KPI KPBS', 'Penilaian KPI']}
      backHref="/dashboard"
    >
      {({ user, activePeriod }) => (
        <PenilaianWorkspace user={user} activePeriod={activePeriod} />
      )}
    </AuthenticatedPage>
  );
}
