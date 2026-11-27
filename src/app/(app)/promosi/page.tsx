'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  MessageSquareWarning,
  Plus,
  XCircle,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { AuthenticatedPage } from '@/components/layout/AuthenticatedPage';
import { useToast } from '@/components/Providers';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Field, SelectInput, TextArea, TextInput } from '@/components/ui/Field';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { Panel } from '@/components/ui/Panel';
import { PromotionStepper } from '@/components/ui/PromotionStepper';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { SlideOverDrawer } from '@/components/ui/SlideOverDrawer';
import {
  ErrorState,
  GuidedEmptyState,
  TableSkeleton,
} from '@/components/ui/StateViews';
import { ApiClientError, apiFetch } from '@/lib/apiClient';
import { formatScoreID, formatTanggalID } from '@/lib/mbo';
import type {
  FeedbackBanding,
  Karyawan,
  PengajuanPromosi,
  SessionUser,
} from '@/lib/types';

function MiniSparkline({ histori }: { histori: Array<{ periode: string; skor: number }> }) {
  if (histori.length < 2) return null;
  const w = 132;
  const h = 36;
  const min = Math.min(...histori.map((p) => p.skor), 60);
  const max = Math.max(...histori.map((p) => p.skor), 115);
  const pts = histori.map((p, idx) => {
    const x = 4 + (idx / (histori.length - 1)) * (w - 8);
    const y = h - 4 - ((p.skor - min) / (max - min || 1)) * (h - 8);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <polyline
        fill="none"
        stroke="#1F5F4A"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pts.join(' ')}
      />
    </svg>
  );
}

function PromosiWorkspace({
  user,
  createOpen,
  setCreateOpen,
}: {
  user: SessionUser;
  createOpen: boolean;
  setCreateOpen: (v: boolean) => void;
}) {
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<'promosi' | 'banding'>('promosi');
  const [verifyTarget, setVerifyTarget] = useState<PengajuanPromosi | null>(null);
  const [verifyNote, setVerifyNote] = useState('');

  const [candId, setCandId] = useState('');
  const [jabatanUsulan, setJabatanUsulan] = useState('');

  const [bandingTarget, setBandingTarget] = useState<FeedbackBanding | null>(null);
  const [bandingTanggapan, setBandingTanggapan] = useState('');
  const [bandingStatus, setBandingStatus] = useState<'IN_REVIEW' | 'RESOLVED' | 'REJECTED'>('RESOLVED');

  const promosiQuery = useQuery({
    queryKey: ['promosi'],
    queryFn: () => apiFetch<{ items: PengajuanPromosi[] }>('/api/promosi'),
  });

  const bandingQuery = useQuery({
    queryKey: ['banding'],
    queryFn: () => apiFetch<{ items: FeedbackBanding[] }>('/api/banding'),
    enabled: user.role !== 'PENYULUH',
  });

  const karyawanQuery = useQuery({
    queryKey: ['karyawan', { forPromosi: true }],
    queryFn: () => apiFetch<{ items: Karyawan[] }>('/api/karyawan'),
    enabled: user.role === 'KEPALA_DIVISI' || user.role === 'ADMIN_HR',
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiFetch('/api/promosi', {
        method: 'POST',
        body: JSON.stringify({
          id_karyawan: candId || karyawanQuery.data?.items[0]?.id_karyawan,
          jabatan_usulan: jabatanUsulan.trim(),
        }),
      }),
    onSuccess: () => {
      notify('Pengajuan promosi diteruskan ke Penyuluh (Tahap 2).');
      setCreateOpen(false);
      setJabatanUsulan('');
      queryClient.invalidateQueries({ queryKey: ['promosi'] });
    },
    onError: (err) => {
      notify(
        err instanceof ApiClientError ? err.message : 'Gagal mengajukan promosi.',
        'error'
      );
    },
  });

  const verifyMutation = useMutation({
    mutationFn: (payload: { id: string; keputusan: 'SETUJU' | 'TOLAK'; catatan: string }) =>
      apiFetch(`/api/promosi/${encodeURIComponent(payload.id)}/verifikasi`, {
        method: 'POST',
        body: JSON.stringify({
          keputusan: payload.keputusan,
          catatan: payload.catatan,
        }),
      }),
    onSuccess: () => {
      notify('Keputusan verifikasi promosi berhasil dicatat.');
      setVerifyTarget(null);
      setVerifyNote('');
      queryClient.invalidateQueries({ queryKey: ['promosi'] });
      queryClient.invalidateQueries({ queryKey: ['karyawan'] });
      queryClient.invalidateQueries({ queryKey: ['audit-log'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => {
      notify(
        err instanceof ApiClientError ? err.message : 'Gagal memverifikasi promosi.',
        'error'
      );
    },
  });

  const resolveBandingMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/api/banding/${encodeURIComponent(bandingTarget!.id_feedback)}/resolve`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: bandingStatus,
          tanggapan: bandingTanggapan.trim(),
        }),
      }),
    onSuccess: () => {
      notify('Tanggapan tiket banding berhasil disimpan.');
      setBandingTarget(null);
      setBandingTanggapan('');
      queryClient.invalidateQueries({ queryKey: ['banding'] });
    },
    onError: (err) => {
      notify(
        err instanceof ApiClientError ? err.message : 'Gagal menanggapi banding.',
        'error'
      );
    },
  });

  const items = promosiQuery.data?.items ?? [];
  const bandings = bandingQuery.data?.items ?? [];
  const employees = karyawanQuery.data?.items ?? [];

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    createMutation.mutate();
  };

  return (
    <div className="space-y-5">
      {user.role === 'KEPALA_DIVISI' && (
        <SegmentedControl
          options={[
            { value: 'promosi' as const, label: 'Verifikasi Promosi', count: items.length },
            { value: 'banding' as const, label: 'Banding Karyawan Divisi', count: bandings.length },
          ]}
          value={activeTab}
          onChange={setActiveTab}
          layoutId="promosi-kadiv-tab"
        />
      )}

      {activeTab === 'promosi' ? (
        promosiQuery.isLoading ? (
          <TableSkeleton rows={4} />
        ) : promosiQuery.isError ? (
          <ErrorState
            message="Gagal memuat daftar pengajuan promosi."
            onRetry={() => promosiQuery.refetch()}
          />
        ) : items.length === 0 ? (
          <GuidedEmptyState
            title="Belum Ada Pengajuan Promosi Jabatan"
            description="Kepala Divisi dapat mengajukan kandidat promosi beserta histori skor KPI 3 sampai 6 bulan terakhir."
          />
        ) : (
          <div className="space-y-4">
            {items.map((promo) => {
              const canPenyuluhAct =
                user.role === 'PENYULUH' && promo.status_alur === 'MENUNGGU_PENYULUH';
              const canManajerAct =
                user.role === 'MANAJER' && promo.status_alur === 'MENUNGGU_MANAJER';

              return (
                <Panel key={promo.id_promosi}>
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
                    <div className="flex items-start gap-3">
                      <Avatar name={promo.nama_karyawan ?? promo.id_karyawan} size="md" />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-lg font-bold text-ink">
                            {promo.nama_karyawan}
                          </h3>
                          <span className="font-mono-tabular rounded-lg border border-line bg-canvas px-2 py-0.5 text-xs font-semibold text-ink-2">
                            {promo.id_karyawan} · {promo.divisi}
                          </span>
                        </div>
                        <p className="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-ink-2">
                          <span>{promo.jabatan_lama}</span>
                          <ArrowRight className="h-3.5 w-3.5 text-brand" />
                          <strong className="text-brand">{promo.jabatan_usulan}</strong>
                        </p>
                      </div>
                    </div>

                    {(canPenyuluhAct || canManajerAct) && (
                      <Button
                        variant="primary"
                        icon={Award}
                        onClick={() => {
                          setVerifyTarget(promo);
                          setVerifyNote('');
                        }}
                      >
                        {canPenyuluhAct
                          ? 'Verifikasi Lapangan (Tahap 2)'
                          : 'Putuskan Final (Tahap 3)'}
                      </Button>
                    )}
                  </div>

                  <div className="mt-4">
                    <PromotionStepper status={promo.status_alur} />
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-4 rounded-xl border border-line bg-canvas p-4 sm:grid-cols-2">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold text-ink-2">
                            Ringkasan Histori KPI Terlampir
                          </p>
                          <p className="mt-0.5 text-sm text-ink">
                            Rata-rata:{' '}
                            <strong className="font-mono-tabular text-brand">
                              {formatScoreID(promo.ringkasan_kpi.rata_rata_skor)}
                            </strong>{' '}
                            ({promo.ringkasan_kpi.kategori_terakhir})
                          </p>
                        </div>
                        <MiniSparkline histori={promo.ringkasan_kpi.histori} />
                      </div>
                      <div className="font-mono-tabular mt-2.5 flex flex-wrap gap-1.5 text-xs text-ink-2">
                        {promo.ringkasan_kpi.histori.map((h) => (
                          <span
                            key={h.periode}
                            className="rounded-lg border border-line bg-surface px-2 py-0.5"
                          >
                            {h.periode}: {formatScoreID(h.skor)}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5 text-xs text-ink-2">
                      {promo.catatan_penyuluh && (
                        <p>
                          <strong className="text-ink">Catatan Penyuluh:</strong>{' '}
                          {promo.catatan_penyuluh}
                        </p>
                      )}
                      {promo.catatan_manajer && (
                        <p>
                          <strong className="text-ink">Keputusan Manajer:</strong>{' '}
                          {promo.catatan_manajer}
                        </p>
                      )}
                      <p className="font-mono-tabular text-[11px] text-ink-3">
                        Diajukan pada {formatTanggalID(promo.created_at)}
                      </p>
                    </div>
                  </div>
                </Panel>
              );
            })}
          </div>
        )
      ) : (
        <div className="space-y-3">
          {bandings.length === 0 ? (
            <GuidedEmptyState
              title="Tidak Ada Tiket Banding di Divisi Anda"
              description="Pengajuan keberatan tertulis dari karyawan divisi akan muncul di sini."
            />
          ) : (
            bandings.map((b) => (
              <Panel key={b.id_feedback}>
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3">
                    <Avatar name={b.nama_karyawan ?? b.id_karyawan} size="md" />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-ink">
                          {b.nama_karyawan}
                        </span>
                        <span className="font-mono-tabular text-xs text-ink-2">
                          · {b.nama_indikator} · {b.status}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-ink-2">{b.catatan}</p>
                      {b.tanggapan && (
                        <p className="mt-1 text-xs font-medium text-brand">
                          Tanggapan: {b.tanggapan}
                        </p>
                      )}
                    </div>
                  </div>

                  <Button
                    variant="secondary"
                    size="sm"
                    icon={MessageSquareWarning}
                    onClick={() => {
                      setBandingTarget(b);
                      setBandingTanggapan(b.tanggapan ?? '');
                      setBandingStatus('RESOLVED');
                    }}
                  >
                    Tanggapi Banding
                  </Button>
                </div>
              </Panel>
            ))
          )}
        </div>
      )}

      <SlideOverDrawer
        open={verifyTarget !== null}
        onClose={() => setVerifyTarget(null)}
        title={
          user.role === 'PENYULUH'
            ? 'Verifikasi Lapangan Penyuluh (Tahap 2)'
            : 'Keputusan Final Manajer (Tahap 3)'
        }
        subtitle={
          verifyTarget
            ? `${verifyTarget.nama_karyawan} · ${verifyTarget.jabatan_lama} → ${verifyTarget.jabatan_usulan}`
            : ''
        }
      >
        {verifyTarget && (
          <div className="space-y-5">
            <div className="rounded-xl border border-line bg-canvas p-4 text-xs">
              <p className="font-semibold text-ink">
                Histori Skor KPI Terlampir
              </p>
              <p className="mt-1 text-ink-2">
                Rata-rata skor:{' '}
                <strong className="font-mono-tabular text-brand">
                  {formatScoreID(verifyTarget.ringkasan_kpi.rata_rata_skor)}
                </strong>
              </p>
              {verifyTarget.catatan_penyuluh && (
                <p className="mt-2 text-ink-2">
                  <strong>Catatan Penyuluh:</strong> {verifyTarget.catatan_penyuluh}
                </p>
              )}
            </div>

            <Field label="Catatan Verifikasi (minimal 5 karakter)">
              <TextArea
                rows={4}
                value={verifyNote}
                onChange={(e) => setVerifyNote(e.target.value)}
                placeholder="Tuliskan hasil verifikasi kelayakan lapangan atau catatan keputusan..."
              />
            </Field>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <Button
                variant="primary"
                icon={CheckCircle2}
                loading={verifyMutation.isPending}
                disabled={verifyNote.trim().length < 5}
                onClick={() =>
                  verifyMutation.mutate({
                    id: verifyTarget.id_promosi,
                    keputusan: 'SETUJU',
                    catatan: verifyNote.trim(),
                  })
                }
                className="flex-1"
              >
                {user.role === 'PENYULUH'
                  ? 'Teruskan ke Manajer'
                  : 'Setujui Promosi Jabatan'}
              </Button>
              <Button
                variant="danger"
                icon={XCircle}
                loading={verifyMutation.isPending}
                disabled={verifyNote.trim().length < 5}
                onClick={() =>
                  verifyMutation.mutate({
                    id: verifyTarget.id_promosi,
                    keputusan: 'TOLAK',
                    catatan: verifyNote.trim(),
                  })
                }
              >
                Kembalikan / Tolak
              </Button>
            </div>
          </div>
        )}
      </SlideOverDrawer>

      <ModalDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Ajukan Kenaikan / Mutasi Jabatan"
        subtitle="Histori KPI 3 sampai 6 bulan terakhir akan dilampirkan otomatis."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <Field label="Pilih Kandidat Karyawan">
            <SelectInput
              value={candId || employees[0]?.id_karyawan || ''}
              onChange={(e) => setCandId(e.target.value)}
            >
              {employees.map((e) => (
                <option key={e.id_karyawan} value={e.id_karyawan}>
                  {e.id_karyawan} · {e.nama} ({e.jabatan})
                </option>
              ))}
            </SelectInput>
          </Field>
          <Field label="Jabatan Usulan Baru">
            <TextInput
              type="text"
              required
              placeholder="Mis. Koordinator Pos Penimbangan"
              value={jabatanUsulan}
              onChange={(e) => setJabatanUsulan(e.target.value)}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={createMutation.isPending}
              disabled={employees.length === 0}
            >
              Kirim ke Tahap Penyuluh
            </Button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={bandingTarget !== null}
        onClose={() => setBandingTarget(null)}
        title="Penyelesaian Tiket Banding"
        subtitle={
          bandingTarget
            ? `${bandingTarget.nama_karyawan} · ${bandingTarget.nama_indikator}`
            : ''
        }
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            resolveBandingMutation.mutate();
          }}
          className="space-y-4"
        >
          <Field label="Status Penyelesaian">
            <SelectInput
              value={bandingStatus}
              onChange={(e) =>
                setBandingStatus(
                  e.target.value as 'IN_REVIEW' | 'RESOLVED' | 'REJECTED'
                )
              }
            >
              <option value="IN_REVIEW">Sedang Ditinjau (IN_REVIEW)</option>
              <option value="RESOLVED">Selesai / Diterima (RESOLVED)</option>
              <option value="REJECTED">Ditolak (REJECTED)</option>
            </SelectInput>
          </Field>
          <Field label="Tanggapan Resmi (min. 5 karakter)">
            <TextArea
              rows={4}
              required
              minLength={5}
              value={bandingTanggapan}
              onChange={(e) => setBandingTanggapan(e.target.value)}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setBandingTarget(null)}>
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={resolveBandingMutation.isPending}
            >
              Simpan Tanggapan
            </Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}

export default function PromosiPage() {
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <AuthenticatedPage
      pageTitle="Verifikasi Promosi & Mutasi (3 Tahap)"
      pageSubtitle="Alur persetujuan berjenjang Kepala Divisi → Penyuluh → Manajer beserta histori KPI terlampir."
      breadcrumbs={['Sistem KPI KPBS', 'Promosi 3 Tahap']}
      backHref="/dashboard"
      primaryAction={(user) =>
        user.role === 'KEPALA_DIVISI' || user.role === 'ADMIN_HR' ? (
          <Button
            variant="primary"
            icon={Plus}
            onClick={() => setCreateOpen(true)}
          >
            Ajukan Promosi
          </Button>
        ) : null
      }
    >
      {({ user }) => (
        <PromosiWorkspace
          user={user}
          createOpen={createOpen}
          setCreateOpen={setCreateOpen}
        />
      )}
    </AuthenticatedPage>
  );
}
