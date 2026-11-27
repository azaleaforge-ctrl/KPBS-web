import type { UserRole } from './types';

export type NavIconName =
  | 'LayoutDashboard'
  | 'Users'
  | 'SlidersHorizontal'
  | 'ClipboardCheck'
  | 'Award'
  | 'History'
  | 'Settings'
  | 'CheckSquare'
  | 'FileSpreadsheet'
  | 'TrendingUp'
  | 'MessageSquareWarning'
  | 'GraduationCap'
  | 'UserCircle'
  | 'Wallet';

export interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon: NavIconName;
  primaryMobile?: boolean;
}

/**
 * Navigasi Adaptif Berbasis Role sesuai PRD Bagian 2.1:
 * - ADMIN_HR: 7 menu
 * - MANAJER: 6 menu
 * - KEPALA_DIVISI: 6 menu
 * - PENYULUH: 2 menu
 * - ADMIN_KEUANGAN: 3 menu
 * - KARYAWAN: 4 menu
 */
export const ROLE_NAV_MENUS: Record<UserRole, NavItem[]> = {
  ADMIN_HR: [
    { href: '/dashboard', label: 'Dashboard', shortLabel: 'Dashboard', icon: 'LayoutDashboard', primaryMobile: true },
    { href: '/karyawan', label: 'Karyawan', shortLabel: 'Karyawan', icon: 'Users', primaryMobile: true },
    { href: '/indikator', label: 'Indikator KPI', shortLabel: 'Indikator', icon: 'SlidersHorizontal', primaryMobile: true },
    { href: '/penilaian', label: 'Penilaian', shortLabel: 'Nilai', icon: 'ClipboardCheck', primaryMobile: true },
    { href: '/promosi', label: 'Promosi', shortLabel: 'Promosi', icon: 'Award' },
    { href: '/audit-log', label: 'Audit Log', shortLabel: 'Audit', icon: 'History' },
    { href: '/pengaturan', label: 'Pengaturan & Data', shortLabel: 'Pengaturan', icon: 'Settings' },
  ],
  MANAJER: [
    { href: '/dashboard', label: 'Dashboard', shortLabel: 'Dashboard', icon: 'LayoutDashboard', primaryMobile: true },
    { href: '/penilaian', label: 'Antrean Persetujuan', shortLabel: 'Persetujuan', icon: 'CheckSquare', primaryMobile: true },
    { href: '/karyawan', label: 'Karyawan & Gaji', shortLabel: 'Karyawan', icon: 'Users', primaryMobile: true },
    { href: '/promosi', label: 'Promosi (Tahap 3)', shortLabel: 'Promosi', icon: 'Award', primaryMobile: true },
    { href: '/laporan', label: 'Laporan PDF/Excel', shortLabel: 'Laporan', icon: 'FileSpreadsheet' },
    { href: '/audit-log', label: 'Audit Log', shortLabel: 'Audit', icon: 'History' },
  ],
  KEPALA_DIVISI: [
    { href: '/dashboard', label: 'Dashboard Divisi', shortLabel: 'Dashboard', icon: 'LayoutDashboard', primaryMobile: true },
    { href: '/karyawan', label: 'Karyawan Divisi', shortLabel: 'Karyawan', icon: 'Users', primaryMobile: true },
    { href: '/indikator', label: 'Target Divisi', shortLabel: 'Target', icon: 'SlidersHorizontal' },
    { href: '/penilaian', label: 'Input Penilaian', shortLabel: 'Input KPI', icon: 'ClipboardCheck', primaryMobile: true },
    { href: '/promosi', label: 'Banding & Promosi', shortLabel: 'Promosi', icon: 'Award', primaryMobile: true },
    { href: '/audit-log', label: 'Audit Divisi', shortLabel: 'Audit', icon: 'History' },
  ],
  PENYULUH: [
    { href: '/dashboard', label: 'Dashboard Ringkas', shortLabel: 'Dashboard', icon: 'LayoutDashboard', primaryMobile: true },
    { href: '/promosi', label: 'Verifikasi Promosi', shortLabel: 'Promosi', icon: 'Award', primaryMobile: true },
  ],
  ADMIN_KEUANGAN: [
    { href: '/dashboard', label: 'Dashboard Rekap', shortLabel: 'Dashboard', icon: 'LayoutDashboard', primaryMobile: true },
    { href: '/karyawan', label: 'Data Gaji & Karyawan', shortLabel: 'Gaji', icon: 'Wallet', primaryMobile: true },
    { href: '/laporan', label: 'Ekspor Kompensasi', shortLabel: 'Ekspor', icon: 'FileSpreadsheet', primaryMobile: true },
  ],
  KARYAWAN: [
    { href: '/kpi-saya', label: 'Skor & Tren Saya', shortLabel: 'Skor Saya', icon: 'TrendingUp', primaryMobile: true },
    { href: '/banding', label: 'Banding / Keberatan', shortLabel: 'Banding', icon: 'MessageSquareWarning', primaryMobile: true },
    { href: '/pelatihan', label: 'Rekomendasi Pelatihan', shortLabel: 'Pelatihan', icon: 'GraduationCap', primaryMobile: true },
    { href: '/profil', label: 'Profil Opsional', shortLabel: 'Profil', icon: 'UserCircle', primaryMobile: true },
  ],
};

export function getDefaultHomeForRole(role: UserRole): string {
  if (role === 'KARYAWAN') return '/kpi-saya';
  return '/dashboard';
}

export function isRouteAllowedForRole(pathname: string, role: UserRole): boolean {
  const menus = ROLE_NAV_MENUS[role];
  if (menus.some((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))) {
    return true;
  }
  if (role === 'ADMIN_HR' && pathname.startsWith('/laporan')) {
    return true;
  }
  return false;
}
