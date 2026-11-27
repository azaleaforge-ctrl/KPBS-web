'use client';

import { motion, useReducedMotion } from 'motion/react';
import { History, Lock, ShieldCheck, Wallet } from 'lucide-react';
import { Panel } from '@/components/ui/Panel';
import { fadeUp, staggerContainer } from '@/lib/motion';

const TRUST_ITEMS = [
  {
    title: 'Kerahasiaan Skor (Prinsip IPK)',
    desc: 'Karyawan hanya melihat skor dan grafik tren miliknya sendiri, tanpa papan peringkat atau akses skor rekan kerja.',
    Icon: Lock,
  },
  {
    title: 'Isolasi Ketat per Divisi',
    desc: 'Kepala Divisi otomatis dibatasi hanya pada karyawan dan audit log divisinya sendiri di sisi server.',
    Icon: ShieldCheck,
  },
  {
    title: 'Proteksi Data Gaji Pokok',
    desc: 'Kolom gaji dihapus di server sebelum dikirim ke jaringan untuk seluruh role selain Manajer dan Admin Keuangan.',
    Icon: Wallet,
  },
  {
    title: 'Audit Log Immutabel',
    desc: 'Setiap koreksi manual wajib alasan minimal 10 karakter dan tercatat permanen dengan diff nilai sebelum-sesudah.',
    Icon: History,
  },
];

export function TrustSection() {
  const shouldReduce = useReducedMotion();

  return (
    <section id="keamanan" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="mb-8 max-w-2xl">
        <p className="text-xs font-semibold tracking-wider text-brand uppercase">
          Privasi & Tata Kelola
        </p>
        <h2 className="font-display mt-1 text-3xl font-bold text-ink sm:text-4xl">
          Aman di server, tenang di lapangan
        </h2>
      </div>

      <motion.div
        variants={shouldReduce ? undefined : staggerContainer(0.06)}
        initial={shouldReduce ? false : 'hidden'}
        whileInView="show"
        viewport={{ once: true, margin: '-80px' }}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2"
      >
        {TRUST_ITEMS.map((item) => (
          <motion.div
            key={item.title}
            variants={shouldReduce ? undefined : fadeUp}
          >
            <Panel
              title={item.title}
              description={item.desc}
              icon={item.Icon}
              className="h-full"
            >
              <div />
            </Panel>
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}
