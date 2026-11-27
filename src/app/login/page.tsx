'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  ChevronDown,
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
  ShieldCheck,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Field, TextInput } from '@/components/ui/Field';
import { HillsBackdrop } from '@/components/ui/HillsBackdrop';
import { useWaveCurtain } from '@/components/ui/WaveCurtain';
import { ApiClientError, apiFetch } from '@/lib/apiClient';
import { formatPeriodeLabel } from '@/lib/mbo';
import { fadeUp, MOTION_TOKENS, staggerContainer } from '@/lib/motion';
import { getDefaultHomeForRole } from '@/lib/navigation';
import type { DataMode, SessionUser } from '@/lib/types';

interface SystemStatusPayload {
  dataMode: DataMode;
  activePeriod: string;
  counts: {
    totalKaryawan: number;
    totalIndikator: number;
    totalLokasi: number;
  };
}

const FEATURE_HIGHLIGHTS = [
  'Perhitungan MBO otomatis dengan batas capaian maksimal 120% per indikator.',
  'Isolasi data per divisi untuk Kepala Divisi dan privasi skor pribadi karyawan.',
  'Audit log immutabel serta ekspor laporan resmi berkop KPBS Pangalengan.',
];

const DEMO_QUICK_ACCOUNTS = [
  { role: 'Admin HR (Permanen)', nama: 'Elya Rahmawati', identifier: 'admin@kpbs.co.id', pass: 'AdminKPBS2025!' },
  { role: 'Manajer', nama: 'H. Rahmat Hidayat', identifier: 'manajer@kpbs.co.id', pass: 'Kpbs2025!' },
  { role: 'Kepala Divisi (Produksi)', nama: 'Asep Saepudin', identifier: 'K-001', pass: 'Kpbs2025!' },
  { role: 'Penyuluh (Tahap 2)', nama: 'Ir. Bambang Supriadi', identifier: 'penyuluh@kpbs.co.id', pass: 'Kpbs2025!' },
  { role: 'Admin Keuangan', nama: 'Sari Wulandari', identifier: 'keuangan@kpbs.co.id', pass: 'Kpbs2025!' },
  { role: 'Karyawan (Skor < 70)', nama: 'Slamet Riyadi', identifier: 'K-030', pass: 'Kpbs2025!' },
  { role: 'Karyawan (Sangat Baik)', nama: 'Dede Sumarna', identifier: 'K-002', pass: 'Kpbs2025!' },
];

export default function LoginPage() {
  const queryClient = useQueryClient();
  const shouldReduce = useReducedMotion();
  const { startLoginCurtain } = useWaveCurtain();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shakeTick, setShakeTick] = useState(0);
  const [showDemoList, setShowDemoList] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setHighlightIdx((i) => (i + 1) % FEATURE_HIGHLIGHTS.length);
    }, 3200);
    return () => clearInterval(timer);
  }, []);

  const statusQuery = useQuery({
    queryKey: ['system', 'status'],
    queryFn: () => apiFetch<SystemStatusPayload>('/api/system/status'),
  });

  const detectedFormat = identifier.trim().includes('@')
    ? 'Format terdeteksi: Email KPBS'
    : identifier.trim().length > 0
    ? 'Format terdeteksi: ID Karyawan'
    : null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      const result = await apiFetch<{ user: SessionUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier, password }),
      });
      await queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
      if (typeof window !== 'undefined') {
        window.sessionStorage.removeItem('kpbs-entered');
      }
      startLoginCurtain(result.user, getDefaultHomeForRole(result.user.role));
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : 'Gagal terhubung ke server. Coba lagi.';
      setErrorMsg(msg);
      setShakeTick((n) => n + 1);
      setLoading(false);
    }
  };

  const dataMode = statusQuery.data?.dataMode ?? 'DEMO';
  const activePeriod = statusQuery.data?.activePeriod ?? '2025-10';

  return (
    <div className="min-h-dvh bg-canvas lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* Panel Kiri Pinus (Desktop lg+) */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-pine p-10 text-white lg:flex xl:p-14">
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-honey font-display text-xl font-bold text-pine shadow-soft">
              K
            </div>
            <div>
              <p className="font-display text-base font-bold text-white">
                KPBS Pangalengan
              </p>
              <p className="text-xs text-white/65">Sistem Informasi KPI MBO</p>
            </div>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/85 transition-colors hover:bg-white/10"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke beranda</span>
          </Link>
        </div>

        <div className="relative z-10 max-w-lg space-y-6">
          <div>
            <p className="text-xs font-semibold tracking-wider text-honey uppercase">
              Ruang Kerja Terpadu
            </p>
            <h1 className="font-display mt-2 text-4xl font-bold text-white xl:text-5xl">
              Selamat datang kembali.
            </h1>
          </div>

          <div className="min-h-[56px]">
            <AnimatePresence mode="wait">
              <motion.p
                key={highlightIdx}
                initial={shouldReduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={shouldReduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
                transition={MOTION_TOKENS.view}
                className="text-base leading-relaxed text-white/80"
              >
                {FEATURE_HIGHLIGHTS[highlightIdx]}
              </motion.p>
            </AnimatePresence>
          </div>

          <div className="rounded-2xl border border-white/12 bg-pine-2/90 p-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-3 text-xs">
              <span className="font-semibold text-white/70 uppercase">
                Status Periode Aktif
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-semibold ${
                  dataMode === 'DEMO'
                    ? 'bg-honey/20 text-honey'
                    : 'bg-brand-soft/20 text-mist'
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                {dataMode === 'DEMO'
                  ? 'Mode Demo (Okt 2025)'
                  : 'Mode Produksi (Data Asli)'}
              </span>
            </div>

            <dl className="mt-3.5 grid grid-cols-3 gap-4">
              <div>
                <dt className="text-xs text-white/60">Periode</dt>
                <dd className="font-mono-tabular mt-0.5 text-sm font-semibold text-white">
                  {formatPeriodeLabel(activePeriod)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-white/60">Karyawan</dt>
                <dd className="font-mono-tabular mt-0.5 text-sm font-semibold text-white">
                  {statusQuery.data?.counts.totalKaryawan ?? 0} orang
                </dd>
              </div>
              <div>
                <dt className="text-xs text-white/60">Indikator</dt>
                <dd className="font-mono-tabular mt-0.5 text-sm font-semibold text-white">
                  {statusQuery.data?.counts.totalIndikator ?? 0} baris
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-white/65">
          <ShieldCheck className="h-4 w-4 text-honey" />
          <span>
            Skor KPI bersifat rahasia per individu dan terisolasi per divisi.
          </span>
        </div>

        <HillsBackdrop tone="dark" className="opacity-40" />
      </aside>

      {/* Header Pinus Ringkas untuk Mobile & Tablet (< lg) */}
      <div className="relative overflow-hidden bg-pine px-5 pt-5 pb-10 text-white lg:hidden">
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-honey font-display text-base font-bold text-pine">
              K
            </div>
            <div>
              <p className="font-display text-sm font-bold">KPBS Pangalengan</p>
              <p className="text-[11px] text-white/70">Sistem KPI MBO</p>
            </div>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Beranda</span>
          </Link>
        </div>
        <h1 className="font-display relative z-10 mt-5 text-2xl font-bold">
          Selamat datang kembali.
        </h1>
        <HillsBackdrop tone="dark" className="opacity-45" />
      </div>

      {/* Sisi Kanan: Form Login Terpusat */}
      <main className="flex items-center justify-center px-4 py-8 sm:px-6 lg:py-12">
        <motion.div
          key={shakeTick}
          variants={shouldReduce ? undefined : fadeUp}
          initial={shouldReduce ? false : 'hidden'}
          animate={
            shakeTick > 0 && !shouldReduce
              ? { x: [0, -7, 7, -5, 5, 0], opacity: 1, y: 0 }
              : 'show'
          }
          transition={{ duration: 0.28 }}
          className="w-full max-w-md rounded-3xl border border-line bg-surface p-6 shadow-soft sm:p-8"
        >
          <h2 className="font-display text-2xl font-bold text-ink">
            Masuk ke Sistem KPI
          </h2>
          <p className="mt-1 text-sm text-ink-2">
            Gunakan ID Karyawan (mis. K-001) atau email resmi KPBS Anda.
          </p>

          <motion.form
            onSubmit={handleSubmit}
            variants={shouldReduce ? undefined : staggerContainer(0.06)}
            initial={shouldReduce ? false : 'hidden'}
            animate="show"
            className="mt-6 space-y-4"
          >
            <motion.div variants={shouldReduce ? undefined : fadeUp}>
              <Field
                label="ID Karyawan atau Email"
                htmlFor="login-identifier"
                hint={detectedFormat ?? undefined}
              >
                <TextInput
                  id="login-identifier"
                  type="text"
                  autoComplete="username"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Contoh: K-001 atau admin@kpbs.co.id"
                />
              </Field>
            </motion.div>

            <motion.div variants={shouldReduce ? undefined : fadeUp}>
              <Field label="Kata Sandi" htmlFor="login-password">
                <div className="relative">
                  <TextInput
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={
                      showPassword
                        ? 'Sembunyikan kata sandi'
                        : 'Tampilkan kata sandi'
                    }
                    className="absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-ink-2 hover:bg-subtle hover:text-ink"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </Field>
            </motion.div>

            {errorMsg && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-danger-line bg-danger-soft px-3.5 py-2.5 text-xs font-medium text-danger"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <motion.div variants={shouldReduce ? undefined : fadeUp}>
              <Button
                type="submit"
                variant="primary"
                size="lg"
                icon={LogIn}
                loading={loading}
                fullWidth
              >
                {loading ? 'Memverifikasi Sesi...' : 'Masuk ke Sistem'}
              </Button>
            </motion.div>
          </motion.form>

          {dataMode === 'DEMO' && (
            <div className="mt-6 border-t border-line pt-4">
              <button
                type="button"
                onClick={() => setShowDemoList((v) => !v)}
                className="flex w-full items-center justify-between text-xs font-semibold text-ink-2 hover:text-ink"
              >
                <span className="inline-flex items-center gap-1.5">
                  <KeyRound className="h-3.5 w-3.5 text-brand" />
                  Akun Uji Coba 6 Role (Khusus Mode Demo)
                </span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${
                    showDemoList ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {showDemoList && (
                  <motion.div
                    initial={shouldReduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
                    animate={shouldReduce ? { opacity: 1 } : { opacity: 1, height: 'auto' }}
                    exit={shouldReduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
                    transition={MOTION_TOKENS.view}
                    className="overflow-hidden"
                  >
                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {DEMO_QUICK_ACCOUNTS.map((acc) => (
                        <button
                          key={acc.identifier}
                          type="button"
                          onClick={() => {
                            setIdentifier(acc.identifier);
                            setPassword(acc.pass);
                            setErrorMsg(null);
                          }}
                          className="flex items-center gap-2.5 rounded-xl border border-line bg-canvas p-2.5 text-left text-xs transition-colors hover:border-brand hover:bg-brand-soft"
                        >
                          <Avatar name={acc.nama} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink">
                              {acc.role}
                            </p>
                            <p className="font-mono-tabular truncate text-[11px] text-ink-2">
                              {acc.identifier}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </motion.div>
      </main>
    </div>
  );
}
