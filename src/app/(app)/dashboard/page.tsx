'use client';

import { useQuery } from '@tanstack/react-query';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  Award,
  Building2,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Cog,
  FileSpreadsheet,
  GraduationCap,
  Leaf,
  MessageSquareWarning,
  Milk,
  Package,
  Plus,
  Truck,
  Users,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AuthenticatedPage } from '@/components/layout/AuthenticatedPage';
import { useAppSession } from '@/components/layout/SessionContext';
import { Avatar } from '@/components/ui/Avatar';
import { Button, ButtonLink } from '@/components/ui/Button';
import { CategoryDonut } from '@/components/ui/CategoryDonut';
import { SelectInput } from '@/components/ui/Field';
import { HillsBackdrop } from '@/components/ui/HillsBackdrop';
import { KpiStatusBadge } from '@/components/ui/KpiStatusBadge';
import { MboGauge } from '@/components/ui/MboGauge';
import { Panel } from '@/components/ui/Panel';
import { ScoreBar } from '@/components/ui/ScoreBar';
import { SlideOverDrawer } from '@/components/ui/SlideOverDrawer';
import { StatCard } from '@/components/ui/StatCard';
import {
  CardGridSkeleton,
  ErrorState,
  GuidedEmptyState,
  TableSkeleton,
} from '@/components/ui/StateViews';
import { StatusLifecycleBadge } from '@/components/ui/StatusLifecycleBadge';
import { apiFetch } from '@/lib/apiClient';
import { formatPeriodeLabel, formatScoreID } from '@/lib/mbo';
import { fadeUp, MOTION_TOKENS, staggerContainer } from '@/lib/motion';
import type {
  DashboardSummaryData,
  Divisi,
  KaryawanSkorSummary,
  KpiKategori,
  SessionUser,
} from '@/lib/types';

const DIVISI_ICONS: Record<Divisi, LucideIcon> = {
  Produksi: Milk,
  Logistik: Cog,
  SPP: Package,
  KMT: Leaf,
  Kantor: Building2,
  Kendaraan: Truck,
};

function getGreeting(date: Date): string {
  const h = date.getHours();
  if (h >= 4 && h <= 10) return 'Selamat pagi';
  if (h >= 11 && h <= 14) return 'Selamat siang';
  if (h >= 15 && h <= 17) return 'Selamat sore';
  return 'Selamat malam';
}

function getRoleContextText(user: SessionUser, data: DashboardSummaryData): string {
  if (user.role === 'KEPALA_DIVISI' && user.divisi) {
    return `Pantau capaian Divisi ${user.divisi} dan pastikan seluruh realisasi indikator lengkap sebelum dikirim.`;
  }
  if (user.role === 'MANAJER') {
    return `${data.menunggu_persetujuan} penilaian menunggu persetujuan Anda dan ${data.promosi_menunggu} promosi siap diputus.`;
  }
  if (user.role === 'PENYULUH') {
    return `${data.promosi_menunggu} pengajuan promosi menunggu verifikasi kelayakan lapangan Tahap 2.`;
  }
  if (user.role === 'ADMIN_KEUANGAN') {
    return `Rekap kompensasi dan capaian KPI seluruh karyawan KPBS untuk periode ${formatPeriodeLabel(data.periode)}.`;
  }
  return `Ringkasan operasional 6 divisi KPBS Pangalengan pada periode ${formatPeriodeLabel(data.periode)}.`;
}

function MiniDivisionRing({ score }: { score: number }) {
  const size = 44;
  const r = 17;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(score, 120)) / 120;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90 shrink-0">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#ECEBE4" strokeWidth={4} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="#1F5F4A"
        strokeWidth={4}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - pct)}
      />
    </svg>
  );
}

function DashboardContent({
  user,
  activePeriod,
}: {
  user: SessionUser;
  activePeriod: string;
}) {
  const router = useRouter();
  const shouldReduce = useReducedMotion();
  const [selectedPeriode, setSelectedPeriode] = useState(activePeriod);
  const [selectedKategori, setSelectedKategori] = useState<KpiKategori | 'ALL'>('ALL');
  const [selectedDivisi, setSelectedDivisi] = useState<Divisi | 'ALL'>(
    user.role === 'KEPALA_DIVISI' && user.divisi ? user.divisi : 'ALL'
  );
  const [detailEmployee, setDetailEmployee] =
    useState<KaryawanSkorSummary | null>(null);

  useEffect(() => {
    if (user.role === 'KARYAWAN') {
      router.replace('/kpi-saya');
    }
  }, [user.role, router]);

  const query = useQuery({
    queryKey: ['dashboard', selectedPeriode],
    queryFn: () =>
      apiFetch<DashboardSummaryData>(
        `/api/dashboard/summary?periode=${encodeURIComponent(selectedPeriode)}`
      ),
    enabled: user.role !== 'KARYAWAN',
  });

  if (query.isLoading) {
    return (
      <div className="space-y-6">
        <div className="skeleton-shimmer h-44 w-full rounded-2xl" />
        <CardGridSkeleton count={4} />
        <TableSkeleton rows={6} />
      </div>
    );
  }

  if (query.isError || !query.data) {
    return (
      <ErrorState
        message="Gagal memuat ringkasan dashboard KPI."
        onRetry={() => query.refetch()}
      />
    );
  }

  const data = query.data;
  const filteredList = data.daftar_skor.filter((item) => {
    if (selectedKategori !== 'ALL' && item.kategori !== selectedKategori) {
      return false;
    }
    if (selectedDivisi !== 'ALL' && item.divisi !== selectedDivisi) {
      return false;
    }
    return true;
  });

  const actionItems: Array<{
    label: string;
    count: number;
    href: string;
    tone: 'info' | 'warn' | 'danger' | 'brand';
    Icon: LucideIcon;
  }> = [];

  if (data.menunggu_persetujuan > 0 && user.role !== 'PENYULUH') {
    actionItems.push({
      label:
        user.role === 'MANAJER'
          ? 'Penilaian siap disetujui Manajer'
          : 'Penilaian menunggu persetujuan',
      count: data.menunggu_persetujuan,
      href: '/penilaian',
      tone: 'info',
      Icon: ClipboardCheck,
    });
  }
  if (data.promosi_menunggu > 0 && user.role !== 'ADMIN_KEUANGAN') {
    actionItems.push({
      label:
        user.role === 'PENYULUH'
          ? 'Promosi menunggu verifikasi Tahap 2'
          : 'Pengajuan promosi berjalan',
      count: data.promosi_menunggu,
      href: '/promosi',
      tone: 'brand',
      Icon: Award,
    });
  }
  if (data.banding_terbuka > 0 && user.role !== 'PENYULUH' && user.role !== 'ADMIN_KEUANGAN') {
    actionItems.push({
      label: 'Tiket banding / keberatan terbuka',
      count: data.banding_terbuka,
      href: '/promosi',
      tone: 'warn',
      Icon: MessageSquareWarning,
    });
  }
  if (data.perlu_pelatihan > 0) {
    actionItems.push({
      label: 'Karyawan perlu pembinaan (< 70)',
      count: data.perlu_pelatihan,
      href: user.role === 'ADMIN_KEUANGAN' ? '/laporan' : '/penilaian',
      tone: 'danger',
      Icon: GraduationCap,
    });
  }

  const firstName = user.nama.split(' ')[0] ?? user.nama;

  return (
    <div className="space-y-6">
      {/* Hero Band Tenang dengan Hills Backdrop & Gauge Rata-rata */}
      <section className="relative overflow-hidden rounded-3xl border border-brand-line bg-brand-soft p-6 sm:p-8">
        <div className="relative z-10 grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <div>
              <p className="text-xs font-semibold tracking-wider text-brand uppercase">
                {getGreeting(new Date())}, {firstName}
              </p>
              <h2 className="font-display mt-1 text-2xl font-bold text-ink sm:text-3xl">
                Ringkasan Kinerja {formatPeriodeLabel(data.periode)}
              </h2>
              <p className="mt-1.5 max-w-xl text-sm text-ink-2">
                {getRoleContextText(user, data)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="w-full sm:w-44">
                <SelectInput
                  aria-label="Pilih periode penilaian"
                  value={selectedPeriode}
                  onChange={(e) => setSelectedPeriode(e.target.value)}
                >
                  <option value="2025-10">Oktober 2025</option>
                  <option value="2025-09">September 2025</option>
                  <option value="2025-08">Agustus 2025</option>
                  <option value="2025-07">Juli 2025</option>
                </SelectInput>
              </div>

              {user.role !== 'KEPALA_DIVISI' &&
                user.role !== 'PENYULUH' &&
                data.ringkasan_divisi.length > 1 && (
                  <div className="w-full sm:w-56">
                    <SelectInput
                      aria-label="Filter divisi"
                      value={selectedDivisi}
                      onChange={(e) =>
                        setSelectedDivisi(e.target.value as Divisi | 'ALL')
                      }
                    >
                      <option value="ALL">Semua Divisi (Mandiri)</option>
                      {data.ringkasan_divisi.map((d) => (
                        <option key={d.divisi} value={d.divisi}>
                          Divisi {d.divisi}
                        </option>
                      ))}
                    </SelectInput>
                  </div>
                )}

              {selectedKategori !== 'ALL' && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setSelectedKategori('ALL')}
                >
                  Reset Filter: {selectedKategori}
                </Button>
              )}
            </div>
          </div>

          <div className="flex justify-center lg:col-span-4 lg:justify-end">
            <div className="rounded-2xl border border-brand-line bg-surface/95 p-5 shadow-soft">
              <MboGauge
                score={data.rata_rata_skor}
                label="Rata-rata MBO"
                size={156}
              />
            </div>
          </div>
        </div>
        <HillsBackdrop tone="light" className="opacity-55" />
      </section>

      {/* 4 StatCard */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          index={0}
          label="Rata-rata Skor MBO"
          value={data.rata_rata_skor}
          format="score"
          sub="Maksimal teoretis 120,0"
          icon={Award}
          tone="brand"
        />
        <StatCard
          index={1}
          label="Karyawan Dinilai"
          value={data.total_dinilai}
          format="int"
          sub={`Dari ${data.total_karyawan} karyawan aktif`}
          icon={Users}
          tone="info"
        />
        <StatCard
          index={2}
          label={
            user.role === 'PENYULUH'
              ? 'Verifikasi Promosi'
              : 'Menunggu Persetujuan'
          }
          value={
            user.role === 'PENYULUH'
              ? data.promosi_menunggu
              : data.menunggu_persetujuan
          }
          format="int"
          sub={
            user.role === 'PENYULUH'
              ? 'Tiket Tahap 2 lapangan'
              : 'Status SUBMITTED'
          }
          icon={ClipboardCheck}
          tone="warn"
        />
        <StatCard
          index={3}
          label="Perlu Pelatihan (< 70)"
          value={data.perlu_pelatihan}
          format="int"
          sub={`${data.banding_terbuka} tiket banding terbuka`}
          icon={GraduationCap}
          tone={data.perlu_pelatihan > 0 ? 'danger' : 'brand'}
        />
      </section>

      {/* Grid 12 Kolom: Distribusi Donut + Perlu Tindakan */}
      {data.total_karyawan > 0 && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Panel
              title="Distribusi 4 Kategori Skor KPI"
              description="Klik segmen atau kartu kategori untuk menyaring daftar karyawan"
            >
              <CategoryDonut
                distribusi={data.distribusi_kategori}
                selected={selectedKategori}
                onSelect={setSelectedKategori}
              />
            </Panel>
          </div>

          <div className="lg:col-span-5">
            <Panel
              title="Perlu Tindakan"
              description="Ringkasan tugas aktif sesuai peran Anda"
              className="h-full"
            >
              {actionItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-brand-line bg-brand-soft/60 px-4 py-8 text-center">
                  <motion.div
                    initial={shouldReduce ? false : { scale: 0.7 }}
                    animate={{ scale: 1 }}
                    transition={MOTION_TOKENS.springSnappy}
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-brand text-white"
                  >
                    <CheckCircle2 className="h-6 w-6" />
                  </motion.div>
                  <p className="mt-3 text-sm font-semibold text-ink">
                    Semua beres pada periode ini
                  </p>
                  <p className="mt-0.5 text-xs text-ink-2">
                    Tidak ada antrean tertunda yang memerlukan tindakan segera.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {actionItems.map((act) => {
                    const Icon = act.Icon;
                    const toneCls =
                      act.tone === 'danger'
                        ? 'bg-danger-soft text-danger border-danger-line'
                        : act.tone === 'warn'
                        ? 'bg-warn-soft text-warn border-warn-line'
                        : act.tone === 'info'
                        ? 'bg-info-soft text-info border-info-line'
                        : 'bg-brand-soft text-brand border-brand-line';
                    return (
                      <Link
                        key={act.label}
                        href={act.href}
                        className="group flex items-center justify-between gap-3 rounded-xl border border-line bg-canvas/60 p-3.5 transition-colors hover:border-brand hover:bg-surface"
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${toneCls}`}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <div>
                            <p className="text-xs font-semibold text-ink">
                              {act.label}
                            </p>
                            <p className="font-mono-tabular text-[11px] text-ink-3">
                              {act.count} item aktif
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-ink-3 transition-transform group-hover:translate-x-0.5 group-hover:text-brand" />
                      </Link>
                    );
                  })}
                </div>
              )}
            </Panel>
          </div>
        </div>
      )}

      {/* Ringkasan per Divisi Secara Terpisah (TANPA Grafik Perbandingan Antar-Divisi) */}
      {user.role !== 'KEPALA_DIVISI' &&
        user.role !== 'PENYULUH' &&
        data.ringkasan_divisi.length > 0 && (
          <section className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">
                  Ringkasan Operasional per Divisi (Mandiri)
                </h2>
                <p className="text-xs text-ink-2">
                  Setiap divisi dievaluasi terhadap target dan bobotnya sendiri
                </p>
              </div>
              {data.skor_tertinggi && data.skor_terendah && (
                <p className="text-xs text-ink-2">
                  Tertinggi:{' '}
                  <strong className="text-brand">
                    {data.skor_tertinggi.nama} ({formatScoreID(data.skor_tertinggi.skor)})
                  </strong>
                  {' · '}
                  Terendah:{' '}
                  <strong className="text-danger">
                    {data.skor_terendah.nama} ({formatScoreID(data.skor_terendah.skor)})
                  </strong>
                </p>
              )}
            </div>

            <motion.div
              variants={shouldReduce ? undefined : staggerContainer(0.05)}
              initial={shouldReduce ? false : 'hidden'}
              animate="show"
              className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3"
            >
              {data.ringkasan_divisi.map((div) => {
                const Icon = DIVISI_ICONS[div.divisi];
                const isSelected = selectedDivisi === div.divisi;
                return (
                  <motion.div
                    key={div.divisi}
                    variants={shouldReduce ? undefined : fadeUp}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedDivisi(isSelected ? 'ALL' : div.divisi)
                      }
                      className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left shadow-soft transition-all ${
                        isSelected
                          ? 'border-brand bg-brand-soft ring-2 ring-brand/20'
                          : 'border-line bg-surface hover:border-line-strong'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                            <Icon className="h-3.5 w-3.5" />
                          </span>
                          <span className="text-sm font-bold text-ink">
                            Divisi {div.divisi}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-1 text-xs text-ink-2">
                          {div.deskripsi}
                        </p>
                        <p className="font-mono-tabular mt-2 text-[11px] text-ink-3">
                          {div.jumlah_karyawan} orang · {div.dinilai} dinilai
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-col items-center">
                        <div className="relative flex items-center justify-center">
                          <MiniDivisionRing score={div.rata_rata_skor} />
                          <span className="font-mono-tabular absolute text-[11px] font-bold text-ink">
                            {formatScoreID(div.rata_rata_skor)}
                          </span>
                        </div>
                      </div>
                    </button>
                  </motion.div>
                );
              })}
            </motion.div>
          </section>
        )}

      {/* Panel Pelatihan Aktif */}
      {data.pelatihan_aktif.length > 0 && (
        <Panel
          title="Rekomendasi Pelatihan Aktif"
          description="Dipicu otomatis bagi karyawan dengan skor di bawah 70 atau indikator di bawah target"
          icon={GraduationCap}
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {data.pelatihan_aktif.slice(0, 4).map((rec) => (
              <div
                key={rec.id_rekomendasi}
                className="flex items-center gap-3 rounded-xl border border-warn-line bg-warn-soft/70 p-3.5"
              >
                <Avatar name={rec.nama_karyawan ?? rec.id_karyawan} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-ink">
                    {rec.nama_karyawan}
                  </p>
                  <p className="truncate text-xs font-medium text-warn">
                    {rec.nama_pelatihan}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      )}

      {/* Daftar Karyawan & Skor */}
      {data.total_karyawan === 0 ? (
        <GuidedEmptyState
          title="Belum Ada Data Karyawan Aktif"
          description="Data demo telah dibersihkan. Sistem siap menerima data karyawan asli KPBS Pangalengan melalui impor Excel atau input manual."
          action={
            user.role === 'ADMIN_HR' ? (
              <>
                <ButtonLink
                  href="/pengaturan"
                  variant="primary"
                  icon={FileSpreadsheet}
                >
                  Impor Excel Karyawan Asli
                </ButtonLink>
                <ButtonLink href="/karyawan" variant="secondary" icon={Plus}>
                  Tambah Karyawan Pertama
                </ButtonLink>
              </>
            ) : null
          }
        />
      ) : filteredList.length === 0 ? (
        <GuidedEmptyState
          title="Tidak Ada Hasil Penilaian yang Cocok"
          description={`Tidak ada karyawan pada periode ${formatPeriodeLabel(selectedPeriode)} untuk filter yang dipilih.`}
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setSelectedKategori('ALL');
                setSelectedDivisi(
                  user.role === 'KEPALA_DIVISI' && user.divisi
                    ? user.divisi
                    : 'ALL'
                );
              }}
            >
              Tampilkan Semua
            </Button>
          }
        />
      ) : (
        <Panel
          title={`Daftar Capaian Kinerja (${filteredList.length} karyawan)`}
          description="Klik baris atau kartu karyawan untuk membuka rincian skor MBO"
          padded={false}
        >
          {/* Tabel Desktop & Tablet (md+) */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-y border-line bg-canvas text-xs font-semibold text-ink-2">
                  <th className="px-4 py-3">Karyawan</th>
                  <th className="hidden px-4 py-3 lg:table-cell">Indikator</th>
                  <th className="px-4 py-3">Capaian Skor</th>
                  <th className="hidden px-4 py-3 lg:table-cell">Status</th>
                  <th className="px-4 py-3 text-right">Kategori</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredList.map((row) => (
                  <tr
                    key={row.id_karyawan}
                    onClick={() => setDetailEmployee(row)}
                    className="group h-[52px] cursor-pointer transition-colors hover:bg-brand-soft/40"
                  >
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-3">
                        <Avatar name={row.nama} size="sm" />
                        <div className="min-w-0">
                          <p className="font-semibold text-ink group-hover:text-brand">
                            {row.nama}
                          </p>
                          <p className="font-mono-tabular text-xs text-ink-3">
                            {row.id_karyawan} · {row.divisi} · {row.jabatan}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="font-mono-tabular hidden px-4 py-2.5 text-xs text-ink-2 lg:table-cell">
                      {row.indikator_tercapai} / {row.total_indikator} tercapai
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-3">
                        <div className="w-24">
                          <ScoreBar value={row.total_skor} />
                        </div>
                        <span className="font-mono-tabular text-sm font-bold text-ink">
                          {formatScoreID(row.total_skor)}
                        </span>
                      </div>
                    </td>
                    <td className="hidden px-4 py-2.5 lg:table-cell">
                      <StatusLifecycleBadge status={row.status} />
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <KpiStatusBadge kategori={row.kategori} compact />
                        <ChevronRight className="h-4 w-4 -translate-x-1 text-brand opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Kartu Ringkas Mobile (< md) */}
          <div className="space-y-3 p-4 md:hidden">
            {filteredList.map((row) => (
              <button
                key={row.id_karyawan}
                type="button"
                onClick={() => setDetailEmployee(row)}
                className="w-full rounded-2xl border border-line bg-canvas/50 p-4 text-left transition-colors hover:bg-surface"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Avatar name={row.nama} size="sm" />
                    <div>
                      <p className="text-sm font-bold text-ink">{row.nama}</p>
                      <p className="text-xs text-ink-2">
                        {row.id_karyawan} · {row.divisi}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono-tabular text-xl font-bold text-ink">
                    {formatScoreID(row.total_skor)}
                  </span>
                </div>

                <div className="mt-3">
                  <ScoreBar value={row.total_skor} />
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <StatusLifecycleBadge status={row.status} />
                  <KpiStatusBadge kategori={row.kategori} compact />
                </div>
              </button>
            ))}
          </div>
        </Panel>
      )}

      {/* Drawer Detail Skor MBO */}
      <SlideOverDrawer
        open={detailEmployee !== null}
        onClose={() => setDetailEmployee(null)}
        title={detailEmployee?.nama ?? ''}
        subtitle={
          detailEmployee
            ? `${detailEmployee.id_karyawan} · ${detailEmployee.divisi} · ${detailEmployee.jabatan} · ${detailEmployee.nama_lokasi}`
            : ''
        }
      >
        {detailEmployee && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-line bg-canvas p-5">
              <MboGauge
                score={detailEmployee.total_skor}
                subtitle={`${detailEmployee.indikator_tercapai} dari ${detailEmployee.total_indikator} indikator mencapai target · Periode ${formatPeriodeLabel(detailEmployee.periode)}`}
              />
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-bold text-ink">
                Rincian Indikator MBO
              </h3>
              {detailEmployee.items.map((item) => (
                <div
                  key={item.id_penilaian}
                  className="rounded-xl border border-line bg-surface p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-ink">
                      {item.nama_indikator}
                    </p>
                    <span className="font-mono-tabular text-sm font-bold text-brand">
                      {formatScoreID(item.skor)}
                    </span>
                  </div>
                  <div className="mt-2">
                    <ScoreBar value={item.capaian_persen} showMarkers={false} />
                  </div>
                  <div className="font-mono-tabular mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2">
                    <span>Bobot: {item.bobot_snapshot}%</span>
                    <span>
                      Target: {item.target_snapshot} {item.satuan}
                    </span>
                    <span>
                      Realisasi: {item.realisasi} {item.satuan}
                    </span>
                    <span>Capaian: {formatScoreID(item.capaian_persen)}%</span>
                  </div>
                  {item.is_manual_override && (
                    <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-warn">
                      <AlertTriangle className="h-3 w-3" />
                      Dikoreksi manual oleh Manajer/HR
                    </p>
                  )}
                </div>
              ))}
            </div>

            {detailEmployee.total_skor < 70 && (
              <div className="rounded-xl border border-danger-line bg-danger-soft p-4">
                <p className="flex items-center gap-2 text-sm font-bold text-danger">
                  <GraduationCap className="h-4 w-4" />
                  Rekomendasi Pelatihan Otomatis Aktif
                </p>
                <p className="mt-1 text-xs text-ink-2">
                  Skor total di bawah 70 memicu rekomendasi pembinaan otomatis
                  pada indikator terlemah karyawan ini.
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-2.5 pt-2">
              {(user.role === 'KEPALA_DIVISI' || user.role === 'ADMIN_HR') && (
                <ButtonLink
                  href={`/penilaian?karyawan=${detailEmployee.id_karyawan}`}
                  variant="primary"
                  icon={CheckCircle2}
                >
                  Buka Form Penilaian
                </ButtonLink>
              )}
              <ButtonLink
                href={`/api/laporan/export?format=pdf&idKaryawan=${detailEmployee.id_karyawan}&periode=${detailEmployee.periode}`}
                target="_blank"
                variant="secondary"
                icon={FileSpreadsheet}
              >
                Unduh PDF Karyawan
              </ButtonLink>
            </div>
          </div>
        )}
      </SlideOverDrawer>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAppSession();

  const renderPrimaryAction = (u: SessionUser) => {
    if (u.role === 'KEPALA_DIVISI' || u.role === 'ADMIN_HR') {
      return (
        <ButtonLink href="/penilaian" variant="primary" icon={Plus}>
          Input Penilaian KPI
        </ButtonLink>
      );
    }
    if (u.role === 'MANAJER') {
      return (
        <ButtonLink href="/penilaian" variant="primary" icon={ClipboardCheck}>
          Tinjau Antrean Persetujuan
        </ButtonLink>
      );
    }
    if (u.role === 'PENYULUH') {
      return (
        <ButtonLink href="/promosi" variant="primary" icon={Award}>
          Verifikasi Promosi
        </ButtonLink>
      );
    }
    if (u.role === 'ADMIN_KEUANGAN') {
      return (
        <ButtonLink href="/laporan" variant="primary" icon={FileSpreadsheet}>
          Ekspor Kompensasi
        </ButtonLink>
      );
    }
    return null;
  };

  return (
    <AuthenticatedPage
      pageTitle={
        user.role === 'KEPALA_DIVISI' && user.divisi
          ? `Dashboard Divisi ${user.divisi}`
          : 'Dashboard Kinerja KPI KPBS'
      }
      pageSubtitle="Ringkasan capaian MBO, distribusi kategori warna, dan tindak lanjut pembinaan."
      breadcrumbs={['Sistem KPI KPBS', 'Dashboard']}
      primaryAction={renderPrimaryAction}
    >
      {({ user: authUser, activePeriod }) => (
        <DashboardContent user={authUser} activePeriod={activePeriod} />
      )}
    </AuthenticatedPage>
  );
}
