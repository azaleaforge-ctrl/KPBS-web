'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  DatabaseBackup,
  Download,
  FileSpreadsheet,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from 'react';
import { AuthenticatedPage } from '@/components/layout/AuthenticatedPage';
import { useToast } from '@/components/Providers';
import { Button } from '@/components/ui/Button';
import { Field, TextInput } from '@/components/ui/Field';
import { HillsBackdrop } from '@/components/ui/HillsBackdrop';
import { Panel } from '@/components/ui/Panel';
import { ErrorState, TableSkeleton } from '@/components/ui/StateViews';
import { ApiClientError, apiFetch, downloadFromApi } from '@/lib/apiClient';
import { formatTanggalID } from '@/lib/mbo';
import { MOTION_TOKENS } from '@/lib/motion';
import type { BackupArchiveMeta, DataMode } from '@/lib/types';

interface SystemStatusData {
  dataMode: DataMode;
  activePeriod: string;
  demoWipedAt: string | null;
  counts: {
    totalKaryawan: number;
    demoKaryawan: number;
    produksiKaryawan: number;
    totalIndikator: number;
    totalLokasi: number;
    totalPenilaian: number;
  };
}

interface ImportDryRunResult {
  dryRun: boolean;
  totalRows: number;
  validCount: number;
  invalidCount: number;
  rows: Array<{
    rowNumber: number;
    id_karyawan: string;
    nama: string;
    divisi: string;
    jabatan: string;
    lokasi: string;
    errors: string[];
  }>;
}

function PengaturanWorkspace() {
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const shouldReduce = useReducedMotion();

  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [stepDir, setStepDir] = useState<1 | -1>(1);
  const [keepIndicators, setKeepIndicators] = useState(true);
  const [keepLocations, setKeepLocations] = useState(true);
  const [adminPassword, setAdminPassword] = useState('');
  const [confirmPhrase, setConfirmPhrase] = useState('');

  const [importFile, setImportFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [dryRunResult, setDryRunResult] = useState<ImportDryRunResult | null>(null);

  const [restoreFile, setRestoreFile] = useState<File | null>(null);

  const statusQuery = useQuery({
    queryKey: ['system', 'status'],
    queryFn: () => apiFetch<SystemStatusData>('/api/system/status'),
  });

  const backupQuery = useQuery({
    queryKey: ['system', 'backups'],
    queryFn: () => apiFetch<{ archives: BackupArchiveMeta[] }>('/api/system/backup'),
  });

  const createBackupMutation = useMutation({
    mutationFn: () => apiFetch('/api/system/backup', { method: 'POST' }),
    onSuccess: () => {
      notify('Arsip cadangan database (.json.gz) berhasil dibuat.');
      queryClient.invalidateQueries({ queryKey: ['system', 'backups'] });
    },
    onError: (err) => {
      notify(
        err instanceof ApiClientError ? err.message : 'Gagal membuat cadangan.',
        'error'
      );
    },
  });

  const wipeDemoMutation = useMutation({
    mutationFn: () =>
      apiFetch('/api/system/wipe-demo', {
        method: 'POST',
        body: JSON.stringify({
          confirmPhrase,
          adminPassword,
          keepMasterIndicators: keepIndicators,
          keepLocations,
        }),
      }),
    onSuccess: async () => {
      notify(
        'Seluruh data demo telah dihapus. Sistem kini aktif dalam Mode Produksi KPBS!'
      );
      setAdminPassword('');
      setConfirmPhrase('');
      setWizardStep(1);
      await queryClient.invalidateQueries();
    },
    onError: (err) => {
      notify(
        err instanceof ApiClientError ? err.message : 'Gagal menghapus data demo.',
        'error'
      );
    },
  });

  const reseedDemoMutation = useMutation({
    mutationFn: () => apiFetch('/api/system/seed-demo', { method: 'POST' }),
    onSuccess: async () => {
      notify('Data demo 32 karyawan Oktober 2025 dimuat ulang.');
      await queryClient.invalidateQueries();
    },
  });

  const dryRunMutation = useMutation({
    mutationFn: async (file: File) => {
      const fd = new FormData();
      fd.append('file', file);
      return apiFetch<ImportDryRunResult>('/api/karyawan/import?dryRun=true', {
        method: 'POST',
        body: fd,
      });
    },
    onSuccess: (res) => {
      setDryRunResult(res);
    },
    onError: (err) => {
      notify(
        err instanceof ApiClientError ? err.message : 'Gagal memvalidasi file impor.',
        'error'
      );
    },
  });

  const commitImportMutation = useMutation({
    mutationFn: async () => {
      if (!importFile) throw new Error('Pilih file terlebih dahulu.');
      const fd = new FormData();
      fd.append('file', importFile);
      return apiFetch<{ importedCount: number }>(
        '/api/karyawan/import?dryRun=false',
        {
          method: 'POST',
          body: fd,
        }
      );
    },
    onSuccess: async (res) => {
      notify(`${res.importedCount} karyawan asli KPBS berhasil diimpor ke produksi.`);
      setImportFile(null);
      setDryRunResult(null);
      await queryClient.invalidateQueries();
    },
    onError: (err) => {
      notify(
        err instanceof ApiClientError ? err.message : 'Gagal mengimpor data.',
        'error'
      );
    },
  });

  const restoreMutation = useMutation({
    mutationFn: async (file: File) => {
      const fd = new FormData();
      fd.append('file', file);
      return apiFetch<{ restoredKaryawan: number }>('/api/system/restore', {
        method: 'POST',
        body: fd,
      });
    },
    onSuccess: async (res) => {
      notify(
        `Database berhasil dipulihkan (${res.restoredKaryawan} karyawan aktif).`
      );
      setRestoreFile(null);
      await queryClient.invalidateQueries();
    },
    onError: (err) => {
      notify(
        err instanceof ApiClientError ? err.message : 'Gagal memulihkan cadangan.',
        'error'
      );
    },
  });

  if (statusQuery.isLoading) return <TableSkeleton rows={6} />;
  if (statusQuery.isError || !statusQuery.data) {
    return (
      <ErrorState
        message="Gagal memuat status sistem."
        onRetry={() => statusQuery.refetch()}
      />
    );
  }

  const st = statusQuery.data;
  const isDemo = st.dataMode === 'DEMO';

  const goStep = (next: 1 | 2 | 3) => {
    setStepDir(next >= wizardStep ? 1 : -1);
    setWizardStep(next);
  };

  const processSelectedFile = (file: File | null) => {
    setImportFile(file);
    setDryRunResult(null);
    if (file) {
      dryRunMutation.mutate(file);
    }
  };

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    processSelectedFile(e.target.files?.[0] ?? null);
  };

  const handleDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0] ?? null;
    if (file) processSelectedFile(file);
  };

  const handleWipeSubmit = (e: FormEvent) => {
    e.preventDefault();
    wipeDemoMutation.mutate();
  };

  return (
    <div className="space-y-6">
      {/* 1. Kartu Status Mode Data Besar */}
      <section
        className={`relative overflow-hidden rounded-3xl border p-6 shadow-soft sm:p-7 ${
          isDemo
            ? 'border-warn-line bg-warn-soft'
            : 'border-brand-line bg-brand-soft'
        }`}
      >
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-ink-2 uppercase">
              <span
                className={`h-2 w-2 rounded-full ${
                  isDemo ? 'animate-pulse bg-warn' : 'bg-brand'
                }`}
              />
              Status Mode Data Aktif
            </span>
            <h2 className="font-display mt-1 text-2xl font-bold text-ink">
              {isDemo
                ? 'Mode Demo (32 Karyawan Contoh Okt 2025)'
                : 'Mode Produksi (Data Asli KPBS Pangalengan)'}
            </h2>
            <p className="mt-1.5 text-xs text-ink-2">
              Total Karyawan:{' '}
              <strong className="font-mono-tabular">{st.counts.totalKaryawan}</strong>{' '}
              (Demo: {st.counts.demoKaryawan} · Produksi: {st.counts.produksiKaryawan}) ·{' '}
              Indikator:{' '}
              <strong className="font-mono-tabular">{st.counts.totalIndikator}</strong> ·{' '}
              Lokasi:{' '}
              <strong className="font-mono-tabular">{st.counts.totalLokasi}</strong>
            </p>
          </div>

          {!isDemo && (
            <Button
              variant="secondary"
              icon={RefreshCw}
              loading={reseedDemoMutation.isPending}
              onClick={() => reseedDemoMutation.mutate()}
            >
              Muat Ulang Data Demo (Simulasi)
            </Button>
          )}
        </div>
        <HillsBackdrop tone="light" className="opacity-45" />
      </section>

      {/* 2. Wizard 3 Langkah Transisi Demo -> Produksi */}
      {isDemo && (
        <Panel
          title="Wizard Transisi: Hapus Data Demo & Beralih ke Data Asli"
          description="Menghapus seluruh baris bertanda is_demo = true secara atomik sambil menjaga akun Admin HR produksi dan master indikator KPBS."
          icon={ShieldAlert}
        >
          {/* Stepper 3 Langkah Beranimasi */}
          <div className="relative mb-6">
            <div className="grid grid-cols-3 gap-2">
              {[
                { n: 1 as const, label: 'Cadangan Pra-Hapus' },
                { n: 2 as const, label: 'Opsi Master Data' },
                { n: 3 as const, label: 'Konfirmasi Admin' },
              ].map((step) => {
                const done = wizardStep > step.n;
                const active = wizardStep === step.n;
                return (
                  <button
                    key={step.n}
                    type="button"
                    onClick={() => goStep(step.n)}
                    className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                      active
                        ? 'border-brand bg-brand-soft text-brand'
                        : done
                        ? 'border-brand-line bg-surface text-brand'
                        : 'border-line bg-canvas text-ink-2'
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                        done || active
                          ? 'bg-brand text-white'
                          : 'bg-subtle text-ink-2'
                      }`}
                    >
                      {done ? <Check className="h-3.5 w-3.5" /> : step.n}
                    </span>
                    <span className="truncate">{step.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={wizardStep}
              initial={
                shouldReduce
                  ? { opacity: 0 }
                  : { opacity: 0, x: stepDir * 20 }
              }
              animate={shouldReduce ? { opacity: 1 } : { opacity: 1, x: 0 }}
              exit={
                shouldReduce
                  ? { opacity: 0 }
                  : { opacity: 0, x: stepDir * -20 }
              }
              transition={MOTION_TOKENS.view}
            >
              {wizardStep === 1 && (
                <div className="space-y-4">
                  <p className="text-sm text-ink-2">
                    Sebelum data demo dihapus, sistem akan otomatis membuat
                    arsip cadangan pra-hapus. Anda juga dapat membuat dan
                    mengunduh cadangan manual sekarang.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <Button
                      variant="secondary"
                      icon={DatabaseBackup}
                      loading={createBackupMutation.isPending}
                      onClick={() => createBackupMutation.mutate()}
                    >
                      Buat Cadangan Sebelum Hapus
                    </Button>
                    <Button variant="primary" onClick={() => goStep(2)}>
                      Lanjut ke Langkah 2
                    </Button>
                  </div>
                </div>
              )}

              {wizardStep === 2 && (
                <div className="space-y-4">
                  <label className="flex items-start gap-3 rounded-xl border border-line bg-canvas p-3.5 text-sm">
                    <input
                      type="checkbox"
                      checked={keepIndicators}
                      onChange={(e) => setKeepIndicators(e.target.checked)}
                      className="mt-1 h-4 w-4 accent-brand"
                    />
                    <span>
                      <strong className="text-ink">
                        Pertahankan 23 Master Indikator KPI KPBS
                      </strong>
                      <span className="block text-xs text-ink-2">
                        Mengubah flag indikator menjadi data produksi agar siap
                        dipakai langsung untuk karyawan asli.
                      </span>
                    </span>
                  </label>

                  <label className="flex items-start gap-3 rounded-xl border border-line bg-canvas p-3.5 text-sm">
                    <input
                      type="checkbox"
                      checked={keepLocations}
                      onChange={(e) => setKeepLocations(e.target.checked)}
                      className="mt-1 h-4 w-4 accent-brand"
                    />
                    <span>
                      <strong className="text-ink">
                        Pertahankan 3 Lokasi & Kuota Penimbangan (1.400L / 1.300L / 1.000L)
                      </strong>
                      <span className="block text-xs text-ink-2">
                        Menjaga referensi pos penimbangan KPBS Pangalengan,
                        Kertamanah, dan Cikalong / Gununghalu.
                      </span>
                    </span>
                  </label>

                  <div className="flex gap-3">
                    <Button variant="secondary" onClick={() => goStep(1)}>
                      Kembali
                    </Button>
                    <Button variant="primary" onClick={() => goStep(3)}>
                      Lanjut ke Langkah 3
                    </Button>
                  </div>
                </div>
              )}

              {wizardStep === 3 && (
                <form
                  onSubmit={handleWipeSubmit}
                  className="space-y-4 rounded-2xl border border-danger-line bg-danger-soft/50 p-4 sm:p-5"
                >
                  <div className="flex items-start gap-2 text-xs text-danger">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>
                      <p className="font-bold">
                        Zona Berbahaya: Konfirmasi Penghapusan Data Demo
                      </p>
                      <p className="mt-0.5 text-ink-2">
                        Akun Admin HR permanen (admin@kpbs.co.id) tetap aman dan
                        aktif. Akun dan skor demo akan dihapus permanen.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Field label="Kata Sandi Admin HR">
                      <TextInput
                        type="password"
                        required
                        value={adminPassword}
                        onChange={(e) => setAdminPassword(e.target.value)}
                        placeholder="Masukkan kata sandi Admin HR"
                      />
                    </Field>
                    <Field label="Ketik Persis: HAPUS DATA DEMO">
                      <TextInput
                        type="text"
                        required
                        value={confirmPhrase}
                        onChange={(e) => setConfirmPhrase(e.target.value)}
                        placeholder="HAPUS DATA DEMO"
                        className="font-mono-tabular"
                      />
                    </Field>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <Button variant="secondary" onClick={() => goStep(2)}>
                      Kembali
                    </Button>
                    <Button
                      type="submit"
                      variant="danger"
                      icon={Trash2}
                      loading={wipeDemoMutation.isPending}
                      disabled={confirmPhrase.trim() !== 'HAPUS DATA DEMO'}
                    >
                      Hapus Data Demo & Beralih ke Produksi
                    </Button>
                  </div>
                </form>
              )}
            </motion.div>
          </AnimatePresence>
        </Panel>
      )}

      {/* 3. Impor Data Asli KPBS (Excel / CSV) dengan Dropzone */}
      <Panel
        title="Impor Massal Data Karyawan Asli KPBS (Excel / CSV)"
        description="Unduh template resmi, letakkan berkas di area unggah untuk pratinjau validasi per baris, lalu impor ke produksi."
        icon={FileSpreadsheet}
        action={
          <Button
            variant="secondary"
            size="sm"
            icon={FileSpreadsheet}
            onClick={() =>
              downloadFromApi(
                '/api/karyawan/import-template',
                'Template_Impor_Karyawan_KPBS.xlsx'
              )
            }
          >
            Unduh Template (.xlsx)
          </Button>
        }
      >
        <div className="space-y-4">
          <label
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
              dragActive
                ? 'border-brand bg-brand-soft'
                : 'border-line-strong bg-canvas/60 hover:border-brand hover:bg-brand-soft/40'
            }`}
          >
            <Upload className="h-6 w-6 text-brand" />
            <p className="mt-2 text-sm font-semibold text-ink">
              {importFile
                ? `Berkas terpilih: ${importFile.name}`
                : 'Tarik & lepas file Excel (.xlsx) atau CSV di sini'}
            </p>
            <p className="mt-0.5 text-xs text-ink-2">
              Atau klik untuk memilih file dari komputer Anda
            </p>
            <input
              type="file"
              accept=".xlsx,.csv"
              onChange={handleFileSelect}
              className="sr-only"
            />
          </label>

          {dryRunResult &&
            dryRunResult.validCount > 0 &&
            dryRunResult.invalidCount === 0 && (
              <Button
                variant="primary"
                icon={CheckCircle2}
                loading={commitImportMutation.isPending}
                onClick={() => commitImportMutation.mutate()}
              >
                Impor {dryRunResult.validCount} Karyawan ke Produksi
              </Button>
            )}

          {dryRunResult && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-ink">
                Hasil Validasi Pratinjau: {dryRunResult.validCount} baris valid ·{' '}
                <span
                  className={
                    dryRunResult.invalidCount > 0 ? 'text-danger' : 'text-brand'
                  }
                >
                  {dryRunResult.invalidCount} baris bermasalah
                </span>
              </p>
              <div className="max-h-60 overflow-auto rounded-xl border border-line">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="bg-canvas text-ink-2">
                    <tr>
                      <th className="px-3 py-2">Baris</th>
                      <th className="px-3 py-2">ID</th>
                      <th className="px-3 py-2">Nama</th>
                      <th className="px-3 py-2">Divisi</th>
                      <th className="px-3 py-2">Status Validasi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {dryRunResult.rows.map((r) => (
                      <tr key={r.rowNumber}>
                        <td className="font-mono-tabular px-3 py-2">
                          {r.rowNumber}
                        </td>
                        <td className="font-mono-tabular px-3 py-2">
                          {r.id_karyawan}
                        </td>
                        <td className="px-3 py-2">{r.nama}</td>
                        <td className="px-3 py-2">{r.divisi}</td>
                        <td className="px-3 py-2">
                          {r.errors.length === 0 ? (
                            <span className="font-semibold text-brand">
                              Valid
                            </span>
                          ) : (
                            <span className="font-semibold text-danger">
                              {r.errors.join(', ')}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </Panel>

      {/* 4. Backup & Restore Database */}
      <Panel
        title="Backup & Restore Database Terkompresi"
        description="Setiap cadangan disertai checksum SHA-256 dan cadangan pengaman otomatis sebelum proses restore."
        icon={DatabaseBackup}
        action={
          <Button
            variant="primary"
            icon={DatabaseBackup}
            loading={createBackupMutation.isPending}
            onClick={() => createBackupMutation.mutate()}
          >
            Buat Backup Sekarang
          </Button>
        }
      >
        <div className="space-y-3">
          {(backupQuery.data?.archives ?? []).length === 0 ? (
            <p className="text-xs text-ink-2">
              Belum ada arsip cadangan manual. Klik &quot;Buat Backup
              Sekarang&quot; untuk membuat snapshot pertama.
            </p>
          ) : (
            (backupQuery.data?.archives ?? []).map((arc) => (
              <div
                key={arc.filename}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-canvas px-4 py-3 text-xs"
              >
                <div>
                  <p className="font-mono-tabular font-semibold text-ink">
                    {arc.filename}
                  </p>
                  <p className="font-mono-tabular text-ink-2">
                    {formatTanggalID(arc.created_at)} · {arc.total_karyawan}{' '}
                    karyawan · SHA-256: {arc.sha256.slice(0, 12)}...
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={Download}
                  onClick={() =>
                    downloadFromApi(
                      `/api/system/backup?file=${encodeURIComponent(arc.filename)}`,
                      arc.filename
                    )
                  }
                >
                  Unduh (.json.gz)
                </Button>
              </div>
            ))
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-line pt-4">
          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-line-strong bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-subtle">
            <Upload className="h-4 w-4" />
            <span>
              {restoreFile
                ? `Arsip: ${restoreFile.name}`
                : 'Unggah File Restore (.json.gz)'}
            </span>
            <input
              type="file"
              accept=".gz"
              onChange={(e) => setRestoreFile(e.target.files?.[0] ?? null)}
              className="sr-only"
            />
          </label>

          {restoreFile && (
            <Button
              variant="primary"
              icon={RefreshCw}
              loading={restoreMutation.isPending}
              onClick={() => restoreMutation.mutate(restoreFile)}
            >
              Verifikasi Checksum & Restore
            </Button>
          )}
        </div>
      </Panel>
    </div>
  );
}

export default function PengaturanPage() {
  return (
    <AuthenticatedPage
      pageTitle="Pengaturan Sistem & Pengelola Data"
      pageSubtitle="Backup/Restore database, impor data karyawan asli KPBS, dan transisi Mode Demo ke Produksi."
      breadcrumbs={['Sistem KPI KPBS', 'Pengaturan & Data']}
      backHref="/dashboard"
    >
      {() => <PengaturanWorkspace />}
    </AuthenticatedPage>
  );
}
