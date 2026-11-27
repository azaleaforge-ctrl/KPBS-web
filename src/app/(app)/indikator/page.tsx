'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, MapPin, Save } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { AuthenticatedPage } from '@/components/layout/AuthenticatedPage';
import { useToast } from '@/components/Providers';
import { Button } from '@/components/ui/Button';
import { TextInput } from '@/components/ui/Field';
import { Panel } from '@/components/ui/Panel';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { ErrorState, TableSkeleton } from '@/components/ui/StateViews';
import { WeightValidatorBar } from '@/components/ui/WeightValidatorBar';
import { ApiClientError, apiFetch } from '@/lib/apiClient';
import {
  DIVISI_DESKRIPSI,
  DIVISI_LIST,
  type Divisi,
  type Indikator,
  type LokasiKpbs,
  type SessionUser,
} from '@/lib/types';

interface IndikatorResponse {
  items: Indikator[];
  totalBobot: number;
  isWeightValid: boolean;
  lokasi: LokasiKpbs[];
}

const DIVISI_COUNTS: Record<Divisi, number> = {
  Produksi: 3,
  Logistik: 4,
  SPP: 3,
  KMT: 3,
  Kantor: 6,
  Kendaraan: 4,
};

function IndikatorWorkspace({
  user,
  saveHandlerRef,
  onSaveDisabledChange,
}: {
  user: SessionUser;
  saveHandlerRef: RefObject<(() => void) | null>;
  onSaveDisabledChange: (disabled: boolean) => void;
}) {
  const { notify } = useToast();
  const queryClient = useQueryClient();

  const initialDivisi: Divisi =
    user.role === 'KEPALA_DIVISI' && user.divisi ? user.divisi : 'Produksi';

  const [activeDivisi, setActiveDivisi] = useState<Divisi>(initialDivisi);
  const [selectedLokasiId, setSelectedLokasiId] = useState('LOC-PGL');
  const [edits, setEdits] = useState<
    Record<string, { bobot?: number; target?: number }>
  >({});
  const [shakeKey, setShakeKey] = useState(0);

  const query = useQuery({
    queryKey: ['indikator', activeDivisi],
    queryFn: () =>
      apiFetch<IndikatorResponse>(
        `/api/indikator?divisi=${encodeURIComponent(activeDivisi)}`
      ),
  });

  const draftRows = useMemo(() => {
    return (query.data?.items ?? []).map((item) => ({
      id_indikator: item.id_indikator,
      nama_indikator: item.nama_indikator,
      bobot: edits[item.id_indikator]?.bobot ?? item.bobot,
      target: edits[item.id_indikator]?.target ?? item.target,
      satuan: item.satuan,
      arah: item.arah,
    }));
  }, [query.data, edits]);

  const saveBobotMutation = useMutation({
    mutationFn: () =>
      apiFetch(
        `/api/indikator/divisi/${encodeURIComponent(activeDivisi)}/bobot`,
        {
          method: 'PUT',
          body: JSON.stringify({
            items: draftRows.map((r) => ({
              id_indikator: r.id_indikator,
              bobot: Number(r.bobot),
              target: Number(r.target),
            })),
          }),
        }
      ),
    onSuccess: () => {
      notify(
        `Bobot & target Divisi ${activeDivisi} (100%) berhasil diaktifkan.`
      );
      setEdits({});
      queryClient.invalidateQueries({ queryKey: ['indikator'] });
    },
    onError: (err) => {
      setShakeKey((k) => k + 1);
      notify(
        err instanceof ApiClientError ? err.message : 'Gagal menyimpan bobot.',
        'error'
      );
    },
  });

  const saveTargetMutation = useMutation({
    mutationFn: async () => {
      for (const row of draftRows) {
        await apiFetch(
          `/api/indikator/${encodeURIComponent(row.id_indikator)}/target`,
          {
            method: 'PUT',
            body: JSON.stringify({
              target: Number(row.target),
              alasan: `Pembaruan target awal periode Divisi ${activeDivisi}`,
            }),
          }
        );
      }
    },
    onSuccess: () => {
      notify(`Target indikator Divisi ${activeDivisi} berhasil diperbarui.`);
      setEdits({});
      queryClient.invalidateQueries({ queryKey: ['indikator'] });
      queryClient.invalidateQueries({ queryKey: ['audit-log'] });
    },
    onError: (err) => {
      notify(
        err instanceof ApiClientError
          ? err.message
          : 'Gagal memperbarui target.',
        'error'
      );
    },
  });

  const totalBobot =
    Math.round(
      draftRows.reduce((s, r) => s + (Number(r.bobot) || 0), 0) * 100
    ) / 100;
  const isWeightValid = Math.abs(totalBobot - 100) < 0.001;
  const canEditBobot = user.role === 'ADMIN_HR';
  const canEditTarget =
    user.role === 'ADMIN_HR' || user.role === 'KEPALA_DIVISI';

  const handleSaveAll = () => {
    if (canEditBobot) {
      if (!isWeightValid) {
        setShakeKey((k) => k + 1);
        notify(
          `Total bobot saat ini ${totalBobot}%. Harus tepat 100% sebelum disimpan.`,
          'error'
        );
        return;
      }
      saveBobotMutation.mutate();
    } else if (canEditTarget) {
      saveTargetMutation.mutate();
    }
  };

  const isSaveDisabled =
    !canEditTarget ||
    (canEditBobot && !isWeightValid) ||
    saveBobotMutation.isPending ||
    saveTargetMutation.isPending;

  useEffect(() => {
    saveHandlerRef.current = canEditTarget ? handleSaveAll : null;
    return () => {
      saveHandlerRef.current = null;
    };
  });

  useEffect(() => {
    onSaveDisabledChange(isSaveDisabled);
  }, [isSaveDisabled, onSaveDisabledChange]);

  const lokasiList = query.data?.lokasi ?? [];
  const selectedLokasi = lokasiList.find((l) => l.id_lokasi === selectedLokasiId);

  return (
    <div className="space-y-5">
      {user.role !== 'KEPALA_DIVISI' && (
        <SegmentedControl
          options={DIVISI_LIST.map((div) => ({
            value: div,
            label: div,
            count: DIVISI_COUNTS[div],
          }))}
          value={activeDivisi}
          onChange={(div) => {
            setActiveDivisi(div);
            setEdits({});
          }}
          layoutId="indikator-divisi-tab"
          scrollable
          ariaLabel="Pilih divisi KPBS"
        />
      )}

      {/* Info Divisi + Selector Kuota Lokasi Khusus Produksi */}
      <Panel padded={false} className="p-4 sm:p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-base font-bold text-ink">
              Divisi {activeDivisi} ({draftRows.length} Indikator)
            </h2>
            <p className="text-xs text-ink-2">
              {DIVISI_DESKRIPSI[activeDivisi]}
            </p>
          </div>

          {activeDivisi === 'Produksi' && lokasiList.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-brand-line bg-brand-soft px-3.5 py-2.5">
              <MapPin className="h-4 w-4 shrink-0 text-brand" />
              <div>
                <label
                  htmlFor="lokasi-kuota"
                  className="block text-[11px] font-semibold text-brand"
                >
                  Kuota Penimbangan Harian per Lokasi Pos
                </label>
                <select
                  id="lokasi-kuota"
                  value={selectedLokasiId}
                  onChange={(e) => setSelectedLokasiId(e.target.value)}
                  className="mt-0.5 bg-transparent text-xs font-bold text-ink focus:outline-none"
                >
                  {lokasiList.map((loc) => (
                    <option key={loc.id_lokasi} value={loc.id_lokasi}>
                      {loc.nama_lokasi} (
                      {loc.target_penimbangan_harian.toLocaleString('id-ID')}{' '}
                      L/hari)
                    </option>
                  ))}
                </select>
              </div>
              {selectedLokasi && (
                <span className="font-mono-tabular rounded-lg bg-surface px-2.5 py-1 text-xs font-bold text-brand shadow-soft">
                  {selectedLokasi.target_penimbangan_harian.toLocaleString(
                    'id-ID'
                  )}{' '}
                  L/hari
                </span>
              )}
            </div>
          )}
        </div>
      </Panel>

      <WeightValidatorBar
        items={draftRows.map((r) => ({
          id: r.id_indikator,
          nama: r.nama_indikator,
          bobot: Number(r.bobot) || 0,
        }))}
        shakeKey={shakeKey}
      />

      {query.isLoading ? (
        <TableSkeleton rows={5} />
      ) : query.isError ? (
        <ErrorState
          message="Gagal memuat daftar indikator divisi."
          onRetry={() => query.refetch()}
        />
      ) : (
        <Panel padded={false} className="overflow-hidden">
          {/* Tabel Desktop & Tablet (md+) */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas text-xs font-semibold text-ink-2">
                  <th className="px-4 py-3">Kode</th>
                  <th className="px-4 py-3">Indikator Kinerja</th>
                  <th className="hidden px-4 py-3 lg:table-cell">Arah</th>
                  <th className="px-4 py-3 text-right">Target</th>
                  <th className="px-4 py-3 text-right">Bobot (%)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {draftRows.map((row) => (
                  <tr
                    key={row.id_indikator}
                    className="transition-colors hover:bg-brand-soft/35"
                  >
                    <td className="font-mono-tabular px-4 py-3 text-xs font-semibold text-ink-2">
                      {row.id_indikator}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-ink">
                        {row.nama_indikator}
                      </p>
                      <p className="text-xs text-ink-3">Satuan: {row.satuan}</p>
                    </td>
                    <td className="hidden px-4 py-3 text-xs text-ink-2 lg:table-cell">
                      {row.arah === 'higher_is_better'
                        ? 'Makin besar makin baik'
                        : 'Makin kecil makin baik'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <TextInput
                          type="number"
                          step="0.1"
                          min={0.1}
                          aria-label={`Target ${row.nama_indikator}`}
                          disabled={!canEditTarget}
                          value={row.target}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setEdits((prev) => ({
                              ...prev,
                              [row.id_indikator]: {
                                ...prev[row.id_indikator],
                                target: val,
                              },
                            }));
                          }}
                          className="font-mono-tabular w-24 text-right font-semibold"
                        />
                        <span className="w-12 text-left text-xs text-ink-2">
                          {row.satuan}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <TextInput
                        type="number"
                        step="1"
                        min={1}
                        max={100}
                        aria-label={`Bobot ${row.nama_indikator}`}
                        disabled={!canEditBobot}
                        value={row.bobot}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setEdits((prev) => ({
                            ...prev,
                            [row.id_indikator]: {
                              ...prev[row.id_indikator],
                              bobot: val,
                            },
                          }));
                        }}
                        className="font-mono-tabular ml-auto w-20 text-right font-bold text-brand"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Kartu Mobile (< md) */}
          <div className="space-y-3 p-4 md:hidden">
            {draftRows.map((row) => (
              <div
                key={row.id_indikator}
                className="rounded-xl border border-line bg-canvas/60 p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono-tabular text-[11px] font-semibold text-ink-3">
                      {row.id_indikator}
                    </span>
                    <p className="text-sm font-bold text-ink">
                      {row.nama_indikator}
                    </p>
                    <p className="text-xs text-ink-2">
                      {row.arah === 'higher_is_better'
                        ? 'Makin besar makin baik'
                        : 'Makin kecil makin baik'}
                    </p>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-ink-2">
                      Target ({row.satuan})
                    </label>
                    <TextInput
                      type="number"
                      step="0.1"
                      min={0.1}
                      disabled={!canEditTarget}
                      value={row.target}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setEdits((prev) => ({
                          ...prev,
                          [row.id_indikator]: {
                            ...prev[row.id_indikator],
                            target: val,
                          },
                        }));
                      }}
                      className="font-mono-tabular mt-1 text-right font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-ink-2">
                      Bobot (%)
                    </label>
                    <TextInput
                      type="number"
                      step="1"
                      min={1}
                      max={100}
                      disabled={!canEditBobot}
                      value={row.bobot}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setEdits((prev) => ({
                          ...prev,
                          [row.id_indikator]: {
                            ...prev[row.id_indikator],
                            bobot: val,
                          },
                        }));
                      }}
                      className="font-mono-tabular mt-1 text-right font-bold text-brand"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      )}

      {!canEditBobot && canEditTarget && (
        <p className="text-xs text-ink-2">
          Catatan wewenang: Kepala Divisi dapat menyesuaikan nilai Target untuk
          divisinya sendiri. Perubahan struktur bobot indikator dikelola oleh
          Admin HR.
        </p>
      )}
    </div>
  );
}

export default function IndikatorPage() {
  const saveHandlerRef = useRef<(() => void) | null>(null);
  const [saveDisabled, setSaveDisabled] = useState(false);

  return (
    <AuthenticatedPage
      pageTitle="Indikator KPI & Validator Bobot 100%"
      pageSubtitle="23 indikator MBO pada 6 divisi KPBS Pangalengan dengan validasi bobot atomik."
      breadcrumbs={['Sistem KPI KPBS', 'Indikator KPI']}
      backHref="/dashboard"
      primaryAction={(user) =>
        user.role === 'ADMIN_HR' || user.role === 'KEPALA_DIVISI' ? (
          <Button
            variant="primary"
            icon={user.role === 'ADMIN_HR' ? CheckCircle2 : Save}
            disabled={saveDisabled}
            onClick={() => saveHandlerRef.current?.()}
          >
            {user.role === 'ADMIN_HR'
              ? 'Simpan & Aktifkan Periode'
              : 'Simpan Target Divisi'}
          </Button>
        ) : null
      }
    >
      {({ user }) => (
        <IndikatorWorkspace
          user={user}
          saveHandlerRef={saveHandlerRef}
          onSaveDisabledChange={setSaveDisabled}
        />
      )}
    </AuthenticatedPage>
  );
}
