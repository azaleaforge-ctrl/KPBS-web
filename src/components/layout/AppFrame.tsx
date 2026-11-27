'use client';

import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Award,
  Calendar,
  CheckSquare,
  ChevronDown,
  ClipboardCheck,
  FileSpreadsheet,
  GraduationCap,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareWarning,
  PanelLeftOpen,
  Settings,
  SlidersHorizontal,
  TrendingUp,
  UserCircle,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Button, ButtonLink } from '@/components/ui/Button';
import { HillsBackdrop } from '@/components/ui/HillsBackdrop';
import { LogoutModal } from '@/components/ui/LogoutModal';
import { SlideOverDrawer } from '@/components/ui/SlideOverDrawer';
import { useWaveCurtain } from '@/components/ui/WaveCurtain';
import { useSession } from '@/hooks/useSession';
import { formatPeriodeLabel } from '@/lib/mbo';
import { MOTION_TOKENS, scaleIn } from '@/lib/motion';
import {
  getDefaultHomeForRole,
  isRouteAllowedForRole,
  ROLE_NAV_MENUS,
  type NavIconName,
} from '@/lib/navigation';
import { ROLE_LABELS } from '@/lib/types';
import { AppSessionContext } from './SessionContext';

export function NavIcon({
  name,
  className = 'h-4 w-4',
}: {
  name: NavIconName;
  className?: string;
}) {
  const icons: Record<NavIconName, typeof LayoutDashboard> = {
    LayoutDashboard,
    Users,
    SlidersHorizontal,
    ClipboardCheck,
    Award,
    History,
    Settings,
    CheckSquare,
    FileSpreadsheet,
    TrendingUp,
    MessageSquareWarning,
    GraduationCap,
    UserCircle,
    Wallet,
  };
  const Icon = icons[name] ?? LayoutDashboard;
  return <Icon className={className} aria-hidden="true" />;
}

function getGreeting(date: Date): string {
  const h = date.getHours();
  if (h >= 4 && h <= 10) return 'Selamat pagi';
  if (h >= 11 && h <= 14) return 'Selamat siang';
  if (h >= 15 && h <= 17) return 'Selamat sore';
  return 'Selamat malam';
}

export function AppFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const shouldReduce = useReducedMotion();
  const { user, dataMode, activePeriod, isLoading, isError } = useSession();
  const { isActive: isCurtainActive } = useWaveCurtain();

  const [firstEntry] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !window.sessionStorage.getItem('kpbs-entered');
  });
  const [showWelcome, setShowWelcome] = useState(firstEntry);
  const [tabletDrawerOpen, setTabletDrawerOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [mobileAccountOpen, setMobileAccountOpen] = useState(false);
  const [desktopAccountOpen, setDesktopAccountOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  const requestLogout = async () => {
    setDesktopAccountOpen(false);
    setMobileAccountOpen(false);
    setTabletDrawerOpen(false);
    setLogoutModalOpen(true);
  };

  useEffect(() => {
    if (!isLoading && (isError || !user)) {
      router.replace('/login');
    }
  }, [isLoading, isError, user, router]);

  useEffect(() => {
    if (!user || typeof window === 'undefined') return;
    window.sessionStorage.setItem('kpbs-entered', '1');
  }, [user]);

  useEffect(() => {
    if (!showWelcome || isCurtainActive) return;
    const timer = setTimeout(() => setShowWelcome(false), 3600);
    return () => clearTimeout(timer);
  }, [showWelcome, isCurtainActive]);

  useEffect(() => {
    if (!desktopAccountOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(e.target as Node)
      ) {
        setDesktopAccountOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDesktopAccountOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [desktopAccountOpen]);

  if (isLoading || !user) {
    return (
      <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-pine px-6 text-white">
        <HillsBackdrop tone="dark" className="opacity-40" />
        <div className="relative z-10 flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-honey font-display text-3xl font-bold text-pine shadow-float">
            K
          </div>
          <p className="font-display mt-5 text-xl font-semibold text-white">
            KPBS Pangalengan
          </p>
          <p className="mt-1 text-sm text-white/70">
            Menyiapkan ruang kerja Anda...
          </p>
        </div>
      </div>
    );
  }

  const menus = ROLE_NAV_MENUS[user.role];
  const primaryMobileMenus = menus.slice(0, 4);
  const extraMobileMenus = menus.slice(4);
  const activeMenu = menus.find(
    (m) => pathname === m.href || pathname.startsWith(`${m.href}/`)
  );
  const activeMenuLabel = activeMenu?.label ?? 'Workspace';
  const isAllowed = isRouteAllowedForRole(pathname, user.role);
  const firstName = user.nama.split(' ')[0] ?? user.nama;

  return (
    <AppSessionContext.Provider
      value={{ user, dataMode, activePeriod, logout: requestLogout }}
    >
      <div className="flex min-h-dvh bg-canvas text-ink">
        {/* Desktop Sidebar Floating Sticky (xl >= 1280px) */}
        <motion.aside
          initial={
            firstEntry && !shouldReduce ? { x: -24, opacity: 0 } : false
          }
          animate={{ x: 0, opacity: 1 }}
          transition={MOTION_TOKENS.view}
          className="relative my-3 ml-3 hidden h-[calc(100dvh-1.5rem)] w-[272px] shrink-0 flex-col overflow-hidden rounded-3xl bg-pine text-white shadow-float xl:sticky xl:top-3 xl:flex"
        >
          {/* Header Logo */}
          <div className="relative z-10 flex items-center gap-3 px-5 pt-5 pb-4">
            <Link
              href={getDefaultHomeForRole(user.role)}
              className="flex items-center gap-3"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-honey font-display text-lg font-bold text-pine shadow-soft">
                K
              </div>
              <div className="leading-tight">
                <p className="font-display text-base font-semibold text-white">
                  KPBS Pangalengan
                </p>
                <p className="text-[11px] text-white/60">Sistem KPI MBO</p>
              </div>
            </Link>
          </div>

          <div className="relative z-10 px-5 pt-2 pb-2">
            <p className="text-[11px] font-semibold tracking-wider text-white/45 uppercase">
              Menu {ROLE_LABELS[user.role]}
            </p>
          </div>

          {/* Nav Scrollable di tengah */}
          <nav
            aria-label="Navigasi utama"
            className="no-scrollbar relative z-10 flex-1 space-y-1 overflow-y-auto px-3 pb-3"
          >
            {menus.map((item, idx) => {
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <motion.div
                  key={item.href}
                  initial={
                    firstEntry && !shouldReduce
                      ? { opacity: 0, x: -10 }
                      : false
                  }
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    delay: firstEntry && !shouldReduce ? idx * 0.04 : 0,
                    ...MOTION_TOKENS.view,
                  }}
                >
                  <Link
                    href={item.href}
                    className={`group relative flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
                      active
                        ? 'text-white'
                        : 'text-white/70 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="nav-active"
                        transition={
                          shouldReduce
                            ? { duration: 0.1 }
                            : MOTION_TOKENS.springSnappy
                        }
                        className="absolute inset-0 rounded-xl bg-white/10"
                      />
                    )}
                    {active && (
                      <motion.span
                        layoutId="nav-active-bar"
                        transition={
                          shouldReduce
                            ? { duration: 0.1 }
                            : MOTION_TOKENS.springSnappy
                        }
                        className="absolute top-2.5 bottom-2.5 left-0 w-[3px] rounded-r bg-honey"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-3">
                      <NavIcon
                        name={item.icon}
                        className={`h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 ${
                          active ? 'text-honey' : ''
                        }`}
                      />
                      <span>{item.label}</span>
                    </span>
                  </Link>
                </motion.div>
              );
            })}
          </nav>

          {/* Footer Selalu Terlihat + Hills Backdrop */}
          <div className="relative z-10 shrink-0 border-t border-white/10 p-3.5">
            <div className="mb-2.5 flex items-center gap-2 rounded-xl bg-white/8 px-3 py-1.5 text-[11px] font-medium text-white/85">
              <span
                className={`h-2 w-2 rounded-full ${
                  dataMode === 'DEMO'
                    ? 'animate-pulse bg-honey'
                    : 'bg-mist'
                }`}
              />
              <span>
                {dataMode === 'DEMO'
                  ? 'Mode Demo (Okt 2025)'
                  : 'Mode Produksi (Data Asli)'}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-2xl bg-pine-2/90 p-2.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <Avatar name={user.nama} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-white">
                    {user.nama}
                  </p>
                  <p className="truncate text-[11px] text-white/65">
                    {ROLE_LABELS[user.role]}
                    {user.divisi ? ` · ${user.divisi}` : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={requestLogout}
                title="Keluar Sistem"
                aria-label="Keluar Sistem"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white/75 transition-colors hover:bg-danger/90 hover:text-white"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>

          <HillsBackdrop tone="dark" className="opacity-35" />
        </motion.aside>

        {/* Tablet Icon Rail Sticky (md 768px - 1279px) */}
        <aside className="relative my-3 ml-3 hidden h-[calc(100dvh-1.5rem)] w-[76px] shrink-0 flex-col items-center rounded-3xl bg-pine py-4 text-white shadow-float md:sticky md:top-3 md:flex xl:hidden">
          <button
            type="button"
            onClick={() => setTabletDrawerOpen(true)}
            aria-label="Perluas menu navigasi"
            title="Buka menu lengkap"
            className="flex h-11 w-11 items-center justify-center rounded-xl bg-honey font-display text-lg font-bold text-pine shadow-soft transition-transform hover:scale-105"
          >
            <PanelLeftOpen className="h-5 w-5" />
          </button>

          <nav
            aria-label="Navigasi tablet"
            className="no-scrollbar mt-5 flex flex-1 flex-col items-center gap-2 overflow-y-auto px-2"
          >
            {menus.map((item) => {
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-label={item.label}
                  className="group relative flex h-12 w-12 items-center justify-center rounded-xl text-white/75 transition-colors hover:bg-white/10 hover:text-white"
                >
                  {active && (
                    <motion.span
                      layoutId="rail-active"
                      transition={
                        shouldReduce
                          ? { duration: 0.1 }
                          : MOTION_TOKENS.springSnappy
                      }
                      className="absolute inset-0 rounded-xl bg-white/12 ring-1 ring-honey/60"
                    />
                  )}
                  <NavIcon
                    name={item.icon}
                    className={`relative z-10 h-5 w-5 ${
                      active ? 'text-honey' : ''
                    }`}
                  />
                  {/* Floating hover tooltip */}
                  <span className="pointer-events-none absolute left-14 z-50 hidden whitespace-nowrap rounded-xl bg-pine px-3 py-1.5 text-xs font-semibold text-white shadow-float group-hover:block group-focus-visible:block">
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={requestLogout}
            aria-label="Keluar Sistem"
            title="Keluar Sistem"
            className="mt-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white/80 hover:bg-danger hover:text-white"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </aside>

        {/* Overlay Drawer Tablet */}
        <AnimatePresence>
          {tabletDrawerOpen && (
            <div
              className="fixed inset-0 z-50 flex xl:hidden"
              role="dialog"
              aria-modal="true"
              aria-label="Menu navigasi lengkap"
            >
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setTabletDrawerOpen(false)}
                className="fixed inset-0 bg-pine/40 backdrop-blur-[3px]"
              />
              <motion.aside
                initial={shouldReduce ? { opacity: 0 } : { x: '-100%' }}
                animate={shouldReduce ? { opacity: 1 } : { x: 0 }}
                exit={shouldReduce ? { opacity: 0 } : { x: '-100%' }}
                transition={MOTION_TOKENS.springSnappy}
                className="relative z-10 flex h-full w-72 flex-col bg-pine p-4 text-white shadow-float"
              >
                <div className="flex items-center justify-between pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-honey font-display text-base font-bold text-pine">
                      K
                    </div>
                    <span className="font-display text-base font-semibold">
                      KPBS Pangalengan
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTabletDrawerOpen(false)}
                    aria-label="Tutup menu"
                    className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <nav className="flex-1 space-y-1 overflow-y-auto">
                  {menus.map((item) => {
                    const active =
                      pathname === item.href ||
                      pathname.startsWith(`${item.href}/`);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setTabletDrawerOpen(false)}
                        className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium ${
                          active
                            ? 'bg-white/12 text-white'
                            : 'text-white/75 hover:bg-white/5 hover:text-white'
                        }`}
                      >
                        <NavIcon
                          name={item.icon}
                          className={`h-4 w-4 ${active ? 'text-honey' : ''}`}
                        />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </nav>

                <div className="border-t border-white/10 pt-3">
                  <Button
                    variant="danger"
                    icon={LogOut}
                    fullWidth
                    onClick={requestLogout}
                  >
                    Keluar Sistem
                  </Button>
                </div>
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        {/* Kolom Konten Kanan */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Topbar Mobile (< md) */}
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-canvas/85 px-4 backdrop-blur-md md:hidden">
            <div className="flex min-w-0 items-center gap-2.5">
              <Link
                href={getDefaultHomeForRole(user.role)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-pine font-display text-sm font-bold text-honey"
              >
                K
              </Link>
              <span className="truncate font-display text-sm font-semibold text-ink">
                {activeMenuLabel}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  dataMode === 'DEMO'
                    ? 'bg-warn-soft text-warn'
                    : 'bg-brand-soft text-brand'
                }`}
              >
                {dataMode === 'DEMO' ? 'Demo' : 'Asli'}
              </span>
              <button
                type="button"
                onClick={() => setMobileAccountOpen(true)}
                aria-label="Menu akun pengguna"
                className="flex h-10 w-10 items-center justify-center rounded-full"
              >
                <Avatar name={user.nama} size="sm" />
              </button>
            </div>
          </header>

          {/* Topbar Desktop & Tablet (md+) */}
          <motion.header
            initial={
              firstEntry && !shouldReduce ? { y: -12, opacity: 0 } : false
            }
            animate={{ y: 0, opacity: 1 }}
            transition={MOTION_TOKENS.view}
            className="sticky top-0 z-20 hidden h-16 items-center justify-between border-b border-line/70 bg-canvas/80 px-6 backdrop-blur-md md:flex xl:px-10"
          >
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 text-xs text-ink-3"
            >
              <span>KPBS</span>
              <span>/</span>
              <span className="font-semibold text-ink">{activeMenuLabel}</span>
            </nav>

            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-ink-2">
                <Calendar className="h-3.5 w-3.5 text-brand" />
                <span className="font-mono-tabular">
                  {formatPeriodeLabel(activePeriod)}
                </span>
              </span>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                  dataMode === 'DEMO'
                    ? 'border-warn-line bg-warn-soft text-warn'
                    : 'border-brand-line bg-brand-soft text-brand'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    dataMode === 'DEMO' ? 'bg-warn' : 'bg-brand'
                  }`}
                />
                {dataMode === 'DEMO' ? 'Mode Demo (Okt 2025)' : 'Produksi KPBS'}
              </span>

              {/* Menu Avatar & Keluar Topbar */}
              <div ref={accountMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setDesktopAccountOpen((o) => !o)}
                  aria-expanded={desktopAccountOpen}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-line bg-surface py-1 pr-3 pl-1.5 text-xs font-semibold text-ink transition-colors hover:bg-subtle"
                >
                  <Avatar name={user.nama} size="sm" />
                  <span>{firstName}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-ink-3" />
                </button>

                <AnimatePresence>
                  {desktopAccountOpen && (
                    <motion.div
                      variants={shouldReduce ? undefined : scaleIn}
                      initial={shouldReduce ? { opacity: 0 } : 'hidden'}
                      animate={shouldReduce ? { opacity: 1 } : 'show'}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={MOTION_TOKENS.micro}
                      className="absolute right-0 mt-2 w-64 origin-top-right rounded-2xl border border-line bg-surface p-3 shadow-float"
                    >
                      <div className="border-b border-line pb-2.5">
                        <p className="text-sm font-semibold text-ink">
                          {user.nama}
                        </p>
                        <p className="text-xs text-ink-2">
                          {ROLE_LABELS[user.role]}
                          {user.divisi ? ` · ${user.divisi}` : ''}
                        </p>
                        <p className="font-mono-tabular mt-0.5 text-[11px] text-ink-3">
                          {user.email}
                        </p>
                      </div>
                      <div className="mt-2 space-y-1">
                        {user.role === 'KARYAWAN' && (
                          <Link
                            href="/profil"
                            onClick={() => setDesktopAccountOpen(false)}
                            className="flex min-h-[38px] items-center gap-2 rounded-xl px-2.5 text-xs font-semibold text-ink-2 hover:bg-subtle hover:text-ink"
                          >
                            <UserCircle className="h-4 w-4" />
                            <span>Profil Opsional</span>
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={requestLogout}
                          className="flex min-h-[38px] w-full items-center gap-2 rounded-xl px-2.5 text-xs font-semibold text-danger hover:bg-danger-soft"
                        >
                          <LogOut className="h-4 w-4" />
                          <span>Keluar dari Sistem</span>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.header>

          {/* Welcome Banner Mengambang saat baru masuk (muncul setelah tirai gelombang terbuka) */}
          <AnimatePresence>
            {showWelcome && !isCurtainActive && (
              <motion.div
                initial={shouldReduce ? { opacity: 0 } : { opacity: 0, y: -16, x: 16 }}
                animate={{ opacity: 1, y: 0, x: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={MOTION_TOKENS.springSnappy}
                className="fixed top-16 right-4 z-40 flex max-w-sm items-center gap-3 rounded-2xl border border-brand-line bg-surface px-4 py-3 shadow-float md:top-20 md:right-8"
              >
                <Avatar name={user.nama} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-ink">
                    {getGreeting(new Date())}, {firstName}
                  </p>
                  <p className="text-xs text-ink-2">
                    Masuk sebagai {ROLE_LABELS[user.role]}
                    {user.divisi ? ` · Divisi ${user.divisi}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowWelcome(false)}
                  aria-label="Tutup sambutan"
                  className="rounded-lg p-1 text-ink-3 hover:bg-subtle hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Area Konten Utama */}
          <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 pt-4 pb-28 sm:px-6 md:pb-10 xl:px-10">
            {isAllowed ? (
              children
            ) : (
              <div className="rounded-2xl border border-danger-line bg-danger-soft p-6 text-center">
                <p className="text-sm font-semibold text-danger">
                  Halaman ini tidak tersedia untuk role {ROLE_LABELS[user.role]}.
                </p>
                <div className="mt-4">
                  <ButtonLink
                    href={getDefaultHomeForRole(user.role)}
                    variant="primary"
                  >
                    Kembali ke Beranda Role Saya
                  </ButtonLink>
                </div>
              </div>
            )}
          </main>
        </div>

        {/* Bottom Navigation Bar Mengambang Mobile (< md) */}
        <nav
          aria-label="Navigasi seluler"
          className="pb-safe fixed inset-x-3 bottom-3 z-40 rounded-2xl bg-pine/95 px-2 pt-1.5 text-white shadow-float backdrop-blur-md md:hidden"
        >
          <div className="flex items-center justify-around">
            {primaryMobileMenus.map((item) => {
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="relative flex min-h-[46px] min-w-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium"
                >
                  {active && (
                    <motion.span
                      layoutId="mobile-nav-active"
                      transition={
                        shouldReduce
                          ? { duration: 0.1 }
                          : MOTION_TOKENS.springSnappy
                      }
                      className="absolute inset-0.5 rounded-xl bg-white/12"
                    />
                  )}
                  <motion.span
                    whileTap={shouldReduce ? undefined : { scale: 0.9 }}
                    className="relative z-10 flex flex-col items-center"
                  >
                    <NavIcon
                      name={item.icon}
                      className={`h-4 w-4 ${
                        active ? 'text-honey' : 'text-white/75'
                      }`}
                    />
                    <span
                      className={`mt-0.5 max-w-[68px] truncate ${
                        active ? 'font-semibold text-white' : 'text-white/70'
                      }`}
                    >
                      {item.shortLabel}
                    </span>
                  </motion.span>
                </Link>
              );
            })}

            {extraMobileMenus.length > 0 && (
              <button
                type="button"
                onClick={() => setMobileMoreOpen(true)}
                className="flex min-h-[46px] min-w-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium text-white/75"
              >
                <Menu className="h-4 w-4" />
                <span>Lainnya</span>
              </button>
            )}
          </div>
        </nav>

        {/* Bottom Sheet Menu Lainnya Mobile */}
        <SlideOverDrawer
          open={mobileMoreOpen}
          onClose={() => setMobileMoreOpen(false)}
          title="Menu Lainnya"
          subtitle={`${user.nama} · ${ROLE_LABELS[user.role]}`}
        >
          <div className="grid grid-cols-2 gap-3">
            {extraMobileMenus.map((item) => {
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMoreOpen(false)}
                  className={`flex min-h-[76px] flex-col items-start justify-between rounded-2xl border p-3.5 text-sm font-semibold ${
                    active
                      ? 'border-brand-line bg-brand-soft text-brand'
                      : 'border-line bg-surface text-ink'
                  }`}
                >
                  <NavIcon name={item.icon} className="h-5 w-5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </SlideOverDrawer>

        {/* Bottom Sheet Akun Mobile */}
        <SlideOverDrawer
          open={mobileAccountOpen}
          onClose={() => setMobileAccountOpen(false)}
          title="Akun Pengguna"
          subtitle={ROLE_LABELS[user.role]}
        >
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-2xl border border-line bg-canvas p-4">
              <Avatar name={user.nama} size="lg" />
              <div className="min-w-0">
                <p className="truncate font-display text-base font-semibold text-ink">
                  {user.nama}
                </p>
                <p className="text-xs text-ink-2">
                  {ROLE_LABELS[user.role]}
                  {user.divisi ? ` · Divisi ${user.divisi}` : ''}
                </p>
                <p className="font-mono-tabular mt-0.5 text-xs text-ink-3">
                  {user.email}
                </p>
              </div>
            </div>

            {user.role === 'KARYAWAN' && (
              <ButtonLink
                href="/profil"
                variant="secondary"
                icon={UserCircle}
                fullWidth
                onClick={() => setMobileAccountOpen(false)}
              >
                Buka Profil Opsional
              </ButtonLink>
            )}

            <Button
              variant="danger"
              icon={LogOut}
              fullWidth
              onClick={requestLogout}
            >
              Keluar dari Sistem
            </Button>
          </div>
        </SlideOverDrawer>

        <LogoutModal
          open={logoutModalOpen}
          user={user}
          onClose={() => setLogoutModalOpen(false)}
          onCompleteLogout={() => {
            queryClient.clear();
            router.replace('/login');
          }}
        />
      </div>
    </AppSessionContext.Provider>
  );
}
