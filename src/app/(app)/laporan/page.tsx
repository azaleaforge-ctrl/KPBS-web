'use client';

import { useQuery } from '@tanstack/react-query';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
} from 'lucide-react';
import { useState } from 'react';
import { AuthenticatedPage } from '@/components/layout/AuthenticatedPage';
import { useToast } from '@/components/Providers';
import { Button } from '@/components/ui/Button';
import { Field, SelectInput } from '@/components/ui/Field';
import { Panel } from '@/components/ui/Panel';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { apiFetch, downloadFromApi } from '@/lib/apiClient';
import { formatPeriodeLabel } from '@/lib/mbo';
import { DIVISI_LIST, type Karyawan, type SessionUser } from '@/lib/types';

function LaporanWorkspace({
  user,
  activePeriod,
}: {
  user: SessionUser;
  activePeriod: string;
}) {
  const { notify } = useToast();
  const [format, setFormat] = useState<'pdf' | 'xlsx'>('pdf');
  const [scope, setScope] = useState<'ALL' | 'DIVISI' | 'KARYAWAN'>('ALL');
  const [divisi, setDivisi] = useState<string>(
    user.role === 'KEPALA_DIVISI' && user.divisi ? user.divisi : 'Produksi'
  );
  const [idKaryawan, setIdKaryawan] = useState('');
  const [periode, setPeriode] = useState(activePeriod);
  const [downloading, setDownloading] = useState(false);

  const karyawanQuery = useQuery({
    queryKey: ['karyawan', { forLaporan: true }],
    queryFn: () => apiFetch<{ items: Karyawan[] }>('/api/karyawan'),
  });

  const employees = karyawanQuery.data?.items ?? [];

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const params = new URLSearchParams({
        format,
        periode,
      });
      if (scope === 'DIVISI') params.set('divisi', divisi);
      if (scope === 'KARYAWAN' && (idKaryawan || employees[0]?.id_karyawan)) {
        params.set('idKaryawan', idKaryawan || employees[0].id_karyawan);
      }

      await downloadFromApi(
        `/api/laporan/export?${params.toString()}`,
        `Laporan_KPI_KPBS_${periode}.${format}`
      );
      notify(`Laporan ${format.toUpperCase()} berhasil diunduh.`);
    } catch {
      notify('Gagal mengunduh laporan.', 'error');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <Panel
          title="Konfigurasi Dokumen Resmi KPBS"
          description={`Menghasilkan dokumen periode ${formatPeriodeLabel(periode)}`}
        >
          <div className="space-y-5">
            {/* Pilihan Format 2 Kartu Besar */}
            <div>
              <p className="mb-2 text-xs font-semibold text-ink">
                1. Pilih Format Dokumen
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[
                  {
                    id: 'pdf' as const,
                    title: 'Dokumen PDF Siap Cetak',
                    desc: 'A4 berkop KPBS Pangalengan + kolom tanda tangan Kepala Divisi & Manajer.',
                    Icon: FileText,
                  },
                  {
                    id: 'xlsx' as const,
                    title: 'Workbook Excel (.xlsx)',
                    desc: '3 sheet terpisah: Rekap Karyawan, Rincian Indikator, dan Pelatihan.',
                    Icon: FileSpreadsheet,
                  },
                ].map((opt) => {
                  const active = format === opt.id;
                  const Icon = opt.Icon;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFormat(opt.id)}
                      className={`relative rounded-2xl border p-4 text-left transition-all ${
                        active
                          ? 'border-brand bg-brand-soft ring-2 ring-brand/20'
                          : 'border-line bg-canvas/60 hover:bg-surface'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                            active
                              ? 'bg-brand text-white'
                              : 'bg-surface text-brand'
                          }`}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        {active && (
                          <CheckCircle2 className="h-5 w-5 text-brand" />
                        )}
                      </div>
                      <p className="mt-3 text-sm font-bold text-ink">
                        {opt.title}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-ink-2">
                        {opt.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Cakupan & Periode */}
            <div className="space-y-4">
              <div>
                <p className="mb-2 text-xs font-semibold text-ink">
                  2. Pilih Cakupan Data
                </p>
                <SegmentedControl
                  options={[
                    { value: 'ALL' as const, label: 'Rekap Keseluruhan' },
                    { value: 'DIVISI' as const, label: 'Per Divisi' },
                    { value: 'KARYAWAN' as const, label: 'Per Karyawan' },
                  ]}
                  value={scope}
                  onChange={setScope}
                  layoutId="laporan-scope"
                  scrollable
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Periode Laporan">
                  <SelectInput
                    value={periode}
                    onChange={(e) => setPeriode(e.target.value)}
                  >
                    <option value="2025-10">Oktober 2025</option>
                    <option value="2025-09">September 2025</option>
                    <option value="2025-08">Agustus 2025</option>
                    <option value="2025-07">Juli 2025</option>
                  </SelectInput>
                </Field>

                {scope === 'DIVISI' && (
                  <Field label="Pilih Divisi">
                    <SelectInput
                      value={divisi}
                      onChange={(e) => setDivisi(e.target.value)}
                    >
                      {DIVISI_LIST.map((d) => (
                        <option key={d} value={d}>
                          Divisi {d}
                        </option>
                      ))}
                    </SelectInput>
                  </Field>
                )}

                {scope === 'KARYAWAN' && (
                  <Field label="Pilih Karyawan">
                    <SelectInput
                      value={idKaryawan || employees[0]?.id_karyawan || ''}
                      onChange={(e) => setIdKaryawan(e.target.value)}
                    >
                      {employees.map((e) => (
                        <option key={e.id_karyawan} value={e.id_karyawan}>
                          {e.id_karyawan} · {e.nama} ({e.divisi})
                        </option>
                      ))}
                    </SelectInput>
                  </Field>
                )}
              </div>
            </div>

            <div className="border-t border-line pt-4">
              <Button
                variant="primary"
                size="lg"
                icon={Download}
                loading={downloading}
                onClick={handleDownload}
                className="w-full sm:w-auto"
              >
                {downloading
                  ? 'Menyiapkan Berkas...'
                  : `Unduh Laporan ${format.toUpperCase()}`}
              </Button>
            </div>
          </div>
        </Panel>
      </div>

      <div className="lg:col-span-5">
        <Panel
          title="Rincian Isi Dokumen"
          description="Format standar resmi KPBS Pangalengan"
        >
          <ul className="space-y-3 text-xs text-ink-2">
            <li className="rounded-xl border border-line bg-canvas p-3.5">
              <strong className="text-ink">PDF Siap Cetak (A4):</strong> Berkop
              resmi KPBS Pangalengan, ringkasan periode{' '}
              {formatPeriodeLabel(periode)}, skor & kategori warna, serta blok
              tanda tangan Kepala Divisi dan Manajer.
            </li>
            <li className="rounded-xl border border-line bg-canvas p-3.5">
              <strong className="text-ink">Workbook Excel (.xlsx):</strong>{' '}
              Terdiri dari 3 sheet: Rekap Karyawan & Kategori, Rincian per
              Indikator MBO, dan Daftar Rekomendasi Pelatihan.
            </li>
            {(user.role === 'MANAJER' || user.role === 'ADMIN_KEUANGAN') && (
              <li className="flex items-start gap-2.5 rounded-xl border border-brand-line bg-brand-soft p-3.5 text-brand">
                <Download className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Kolom <strong>Gaji Pokok</strong> disertakan otomatis sesuai
                  hak akses {user.role === 'MANAJER' ? 'Manajer' : 'Admin Keuangan'}.
                </span>
              </li>
            )}
          </ul>
        </Panel>
      </div>
    </div>
  );
}

export default function LaporanPage() {
  return (
    <AuthenticatedPage
      pageTitle="Pusat Laporan Resmi PDF & Excel"
      pageSubtitle="Ekspor laporan KPI berkop KPBS Pangalengan dan rekap kompensasi tervalidasi."
      breadcrumbs={['Sistem KPI KPBS', 'Pusat Laporan']}
      backHref="/dashboard"
    >
      {({ user, activePeriod }) => (
        <LaporanWorkspace user={user} activePeriod={activePeriod} />
      )}
    </AuthenticatedPage>
  );
}
