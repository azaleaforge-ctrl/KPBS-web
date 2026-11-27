'use client';

import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { NavIcon } from '@/components/layout/AppFrame';
import { Panel } from '@/components/ui/Panel';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { MOTION_TOKENS } from '@/lib/motion';
import { ROLE_NAV_MENUS } from '@/lib/navigation';
import { ROLE_LABELS, type UserRole } from '@/lib/types';

const ROLE_ORDER: UserRole[] = [
  'ADMIN_HR',
  'MANAJER',
  'KEPALA_DIVISI',
  'PENYULUH',
  'ADMIN_KEUANGAN',
  'KARYAWAN',
];

const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  ADMIN_HR:
    'Mengelola master 32+ karyawan, komposisi bobot 100%, audit log, backup/restore, serta transisi dari Mode Demo ke Data Asli.',
  MANAJER:
    'Meninjau antrean persetujuan penilaian, melakukan koreksi manual beralasan wajib, memutus promosi Tahap 3, dan mengekspor laporan resmi.',
  KEPALA_DIVISI:
    'Fokus penuh pada divisinya sendiri: menetapkan target awal periode, menginput realisasi MBO, menanggapi banding, dan mengajukan promosi.',
  PENYULUH:
    'Antarmuka ringkas khusus lapangan untuk memverifikasi kelayakan pengajuan promosi Tahap 2 sebelum diteruskan ke Manajer.',
  ADMIN_KEUANGAN:
    'Memantau rekap hasil kinerja bersama data gaji pokok yang terproteksi serta mengekspor laporan kompensasi Excel/PDF.',
  KARYAWAN:
    'Melihat skor dan grafik tren pribadinya saja (prinsip kerahasiaan IPK), memantau pelatihan otomatis, dan mengajukan keberatan tertulis.',
};

export function RolesSection() {
  const shouldReduce = useReducedMotion();
  const [selectedRole, setSelectedRole] = useState<UserRole>('ADMIN_HR');
  const menus = ROLE_NAV_MENUS[selectedRole];

  return (
    <section id="peran" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="mb-6 max-w-2xl">
        <p className="text-xs font-semibold tracking-wider text-brand uppercase">
          Navigasi Adaptif 6 Role
        </p>
        <h2 className="font-display mt-1 text-3xl font-bold text-ink sm:text-4xl">
          Setiap peran hanya melihat yang perlu
        </h2>
        <p className="mt-2 text-sm text-ink-2">
          Tidak ada menu terkunci yang membingungkan. Pilih peran di bawah untuk
          melihat ruang kerja yang tampil setelah masuk.
        </p>
      </div>

      <div className="mb-5">
        <SegmentedControl
          options={ROLE_ORDER.map((role) => ({
            value: role,
            label: ROLE_LABELS[role],
            count: ROLE_NAV_MENUS[role].length,
          }))}
          value={selectedRole}
          onChange={setSelectedRole}
          layoutId="landing-role"
          scrollable
          ariaLabel="Pilih peran pengguna KPBS"
        />
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={selectedRole}
          initial={shouldReduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
          animate={shouldReduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
          exit={shouldReduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
          transition={MOTION_TOKENS.view}
        >
          <Panel
            title={`Ruang Kerja ${ROLE_LABELS[selectedRole]}`}
            description={ROLE_DESCRIPTIONS[selectedRole]}
          >
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {menus.map((item) => (
                <div
                  key={item.href + item.label}
                  className="flex items-center gap-3 rounded-xl border border-line bg-canvas px-3.5 py-3 text-sm font-semibold text-ink"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                    <NavIcon name={item.icon} className="h-4 w-4" />
                  </span>
                  <span className="truncate">{item.label}</span>
                </div>
              ))}
            </div>
          </Panel>
        </motion.div>
      </AnimatePresence>
    </section>
  );
}
