'use client';

import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react';
import { ArrowRight, CheckCircle2, History, LogIn } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ButtonLink } from '@/components/ui/Button';
import { HillsBackdrop } from '@/components/ui/HillsBackdrop';
import { MboGauge } from '@/components/ui/MboGauge';
import { MOTION_TOKENS } from '@/lib/motion';

const SAMPLE_SCORES = [62.4, 78.9, 96.3, 114.2];
const HEADLINE_WORDS = [
  'Kinerja',
  'yang',
  'terukur,',
  'tumbuh',
  'bersama',
  'peternak',
  'Pangalengan.',
];

export function HeroSection({
  isLoggedIn,
  homeHref,
}: {
  isLoggedIn: boolean;
  homeHref: string;
}) {
  const shouldReduce = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const [sampleIdx, setSampleIdx] = useState(2);

  useEffect(() => {
    const timer = setInterval(() => {
      setSampleIdx((i) => (i + 1) % SAMPLE_SCORES.length);
    }, 2600);
    return () => clearInterval(timer);
  }, []);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const cardY = useTransform(scrollYProgress, [0, 1], [0, -60]);
  const floatY = useTransform(scrollYProgress, [0, 1], [0, -120]);

  return (
    <section
      ref={sectionRef}
      className="relative flex min-h-[88dvh] items-center overflow-hidden pt-8 pb-24 sm:pt-12 sm:pb-32"
    >
      <div className="relative z-10 mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12">
        {/* Kiri: Tipografi Editorial & CTA */}
        <div className="space-y-6 lg:col-span-7">
          <motion.div
            initial={shouldReduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={MOTION_TOKENS.view}
            className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink-2 shadow-soft"
          >
            <span className="h-2 w-2 animate-pulse rounded-full bg-honey" />
            <span>Koperasi Peternakan Bandung Selatan</span>
          </motion.div>

          <h1 className="font-display text-4xl leading-[1.12] font-bold tracking-tight text-ink sm:text-5xl xl:text-6xl">
            {HEADLINE_WORDS.map((word, idx) => {
              const isHighlight = word.startsWith('terukur');
              return (
                <motion.span
                  key={`${word}-${idx}`}
                  initial={
                    shouldReduce ? false : { opacity: 0, y: 16 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: shouldReduce ? 0 : idx * 0.045,
                    ...MOTION_TOKENS.view,
                  }}
                  className="relative mr-2.5 inline-block"
                >
                  <span className={isHighlight ? 'text-brand' : ''}>
                    {word}
                  </span>
                  {isHighlight && (
                    <svg
                      viewBox="0 0 180 14"
                      className="pointer-events-none absolute -bottom-1 left-0 w-full"
                      aria-hidden="true"
                    >
                      <motion.path
                        d="M3,9 Q90,2 177,9"
                        fill="none"
                        stroke="#D9A441"
                        strokeWidth={4}
                        strokeLinecap="round"
                        initial={shouldReduce ? false : { pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ delay: 0.4, duration: 0.6 }}
                      />
                    </svg>
                  )}
                </motion.span>
              );
            })}
          </h1>

          <motion.p
            initial={shouldReduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.28, ...MOTION_TOKENS.view }}
            className="max-w-xl text-base leading-relaxed text-ink-2 sm:text-lg"
          >
            Sistem evaluasi kinerja berbasis Management by Objectives (MBO) yang
            tenang, adil per divisi, dan terhubung penuh dari petugas lapangan
            hingga jajaran pimpinan KPBS.
          </motion.p>

          <motion.div
            initial={shouldReduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.36, ...MOTION_TOKENS.view }}
            className="flex flex-wrap items-center gap-3"
          >
            <ButtonLink
              href={isLoggedIn ? homeHref : '/login'}
              variant="primary"
              size="lg"
              icon={LogIn}
            >
              {isLoggedIn ? 'Buka Dashboard' : 'Masuk ke Sistem'}
            </ButtonLink>
            <ButtonLink
              href="#cara-kerja"
              variant="secondary"
              size="lg"
              iconRight={ArrowRight}
            >
              Lihat Cara Kerja
            </ButtonLink>
          </motion.div>
        </div>

        {/* Kanan: Kaca Komposisi Mengambang + Paralaks */}
        <div className="relative flex justify-center lg:col-span-5">
          <motion.div
            style={shouldReduce ? undefined : { y: cardY }}
            initial={shouldReduce ? false : { opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2, ...MOTION_TOKENS.springSoft }}
            className="relative w-full max-w-sm rounded-3xl border border-line bg-surface p-7 shadow-float"
          >
            <div className="mb-4 flex items-center justify-between text-xs">
              <span className="font-semibold text-ink-2">
                Simulasi Gauge MBO
              </span>
              <span className="rounded-full bg-subtle px-2.5 py-0.5 text-[11px] font-medium text-ink-3">
                4 Kategori Resmi
              </span>
            </div>

            <MboGauge
              score={SAMPLE_SCORES[sampleIdx]}
              label="Skor Contoh"
              subtitle="Contoh skala kategori, bukan data karyawan"
            />
          </motion.div>

          {/* Kartu Mengambang 1 */}
          <motion.div
            style={shouldReduce ? undefined : { y: floatY }}
            className="animate-float absolute -top-5 -left-2 hidden rounded-2xl border border-brand-line bg-surface px-3.5 py-2.5 shadow-soft sm:block lg:-left-8"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-brand">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Bobot divisi tepat 100%</span>
            </div>
            <div className="mt-1.5 flex h-1.5 w-36 overflow-hidden rounded-full bg-subtle">
              <span className="w-[45%] bg-brand" />
              <span className="w-[30%] bg-info" />
              <span className="w-[25%] bg-honey" />
            </div>
          </motion.div>

          {/* Kartu Mengambang 2 */}
          <motion.div
            style={shouldReduce ? undefined : { y: floatY, animationDelay: '2.2s' }}
            className="animate-float absolute -right-2 -bottom-6 hidden rounded-2xl border border-line bg-pine px-3.5 py-2.5 text-white shadow-float sm:block lg:-right-6"
          >
            <div className="flex items-center gap-2 text-xs font-semibold">
              <History className="h-4 w-4 text-honey" />
              <span>Audit log immutabel</span>
            </div>
            <p className="mt-0.5 text-[11px] text-white/70">
              Setiap perubahan tercatat permanen
            </p>
          </motion.div>
        </div>
      </div>

      <HillsBackdrop tone="light" />
    </section>
  );
}
