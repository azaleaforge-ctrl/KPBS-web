'use client';

import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react';
import { Award, Check, Pencil, Send, ShieldCheck, UserCheck } from 'lucide-react';
import { useRef } from 'react';
import { Panel } from '@/components/ui/Panel';
import { fadeUp } from '@/lib/motion';

const ASSESSMENT_STEPS = [
  {
    title: '1. Draft Kepala Divisi',
    desc: 'Realisasi harian/mingguan/bulanan dicatat fleksibel dan dihitung otomatis.',
    Icon: Pencil,
  },
  {
    title: '2. Dikirim (Submitted)',
    desc: 'Dikunci sementara setelah seluruh bobot indikator divisi sah 100%.',
    Icon: Send,
  },
  {
    title: '3. Disetujui Manajer',
    desc: 'Skor resmi terbit dan memicu rekomendasi pelatihan bila di bawah target.',
    Icon: ShieldCheck,
  },
];

const PROMO_STEPS = [
  {
    title: 'Tahap 1: Pengajuan Kepala Divisi',
    desc: 'Mengusulkan kandidat beserta lampiran histori KPI 3 s.d. 6 bulan terakhir.',
    Icon: Award,
  },
  {
    title: 'Tahap 2: Verifikasi Lapangan Penyuluh',
    desc: 'Memastikan kelayakan teknis dan aktivitas pendampingan peternak di pos.',
    Icon: UserCheck,
  },
  {
    title: 'Tahap 3: Keputusan Final Manajer',
    desc: 'Persetujuan otomatis memperbarui jabatan dan riwayat kepegawaian.',
    Icon: Check,
  },
];

export function WorkflowSection() {
  const shouldReduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 0.8', 'center 0.45'],
  });
  const lineScale = useTransform(scrollYProgress, [0, 1], [0.15, 1]);

  return (
    <section ref={ref} className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <motion.div
        variants={shouldReduce ? undefined : fadeUp}
        initial={shouldReduce ? false : 'hidden'}
        whileInView="show"
        viewport={{ once: true, margin: '-80px' }}
        className="mb-8 max-w-2xl"
      >
        <p className="text-xs font-semibold tracking-wider text-brand uppercase">
          Alur Kerja Terstruktur
        </p>
        <h2 className="font-display mt-1 text-3xl font-bold text-ink sm:text-4xl">
          Dari input lapangan hingga keputusan pimpinan
        </h2>
      </motion.div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {[
          {
            title: 'Siklus Penilaian KPI',
            subtitle: 'Draft → Menunggu Manajer → Disetujui Resmi',
            steps: ASSESSMENT_STEPS,
          },
          {
            title: 'Alur Promosi 3 Tahap',
            subtitle: 'Kepala Divisi → Penyuluh → Manajer',
            steps: PROMO_STEPS,
          },
        ].map((group) => (
          <Panel
            key={group.title}
            title={group.title}
            description={group.subtitle}
          >
            <div className="relative space-y-5 pl-6">
              <div
                aria-hidden="true"
                className="absolute top-3 bottom-3 left-3 w-0.5 bg-line"
              />
              <motion.div
                aria-hidden="true"
                style={
                  shouldReduce
                    ? undefined
                    : { scaleY: lineScale, transformOrigin: 'top' }
                }
                className="absolute top-3 bottom-3 left-3 w-0.5 bg-brand"
              />

              {group.steps.map((step) => {
                const Icon = step.Icon;
                return (
                  <div key={step.title} className="relative flex gap-3.5">
                    <span className="relative z-10 -ml-6 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-brand bg-brand-soft text-brand">
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-ink">{step.title}</h3>
                      <p className="mt-0.5 text-xs leading-relaxed text-ink-2">
                        {step.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </Panel>
        ))}
      </div>
    </section>
  );
}
