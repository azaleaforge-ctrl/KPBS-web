'use client';

import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Calculator, TrendingDown, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { KpiStatusBadge } from '@/components/ui/KpiStatusBadge';
import { RollingScore } from '@/components/ui/MboGauge';
import { Panel } from '@/components/ui/Panel';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import {
  calculateCapaian,
  calculateSkorIndikator,
  classifyKategori,
  formatScoreID,
} from '@/lib/mbo';
import { fadeUp } from '@/lib/motion';
import type { ArahIndikator, KpiKategori } from '@/lib/types';

const KATEGORI_SCALE: Array<{ kategori: KpiKategori; ket: string }> = [
  { kategori: 'Sangat Baik', ket: 'Melampaui target secara konsisten (> 110)' },
  { kategori: 'Baik', ket: 'Stabil sesuai target MBO (90 s.d. 110)' },
  { kategori: 'Cukup', ket: 'Perlu pembinaan ringan pada indikator lemah' },
  { kategori: 'Kurang', ket: 'Memicu rekomendasi pelatihan otomatis (< 70)' },
];

export function MboSimulator() {
  const shouldReduce = useReducedMotion();
  const [arah, setArah] = useState<ArahIndikator>('higher_is_better');
  const [target, setTarget] = useState(100);
  const [realisasi, setRealisasi] = useState(112);
  const [bobot, setBobot] = useState(40);

  const capaian = calculateCapaian(realisasi, target, arah);
  const skorIndikator = calculateSkorIndikator(capaian, bobot);
  const proyeksiTotal = Math.round(capaian * 10) / 10;
  const kategori = classifyKategori(proyeksiTotal);
  const isCapped = capaian >= 120;

  return (
    <section id="cara-kerja" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <motion.div
        variants={shouldReduce ? undefined : fadeUp}
        initial={shouldReduce ? false : 'hidden'}
        whileInView="show"
        viewport={{ once: true, margin: '-80px' }}
        className="mb-8 max-w-2xl"
      >
        <p className="text-xs font-semibold tracking-wider text-brand uppercase">
          Simulator Transparan
        </p>
        <h2 className="font-display mt-1 text-3xl font-bold text-ink sm:text-4xl">
          Cara MBO menghitung skor
        </h2>
        <p className="mt-2 text-sm text-ink-2">
          Geser angka target, realisasi, dan bobot untuk melihat perhitungan
          capaian (dibatasi maksimal 120%) secara langsung.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <Panel
            title="Simulasi Rumus Penilaian"
            description="Rumus seragam untuk indikator arah naik maupun arah turun"
            icon={Calculator}
          >
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-semibold text-ink-2">
                  Arah Indikator:
                </span>
                <SegmentedControl
                  options={[
                    {
                      value: 'higher_is_better',
                      label: 'Makin besar makin baik',
                      icon: TrendingUp,
                    },
                    {
                      value: 'lower_is_better',
                      label: 'Makin kecil makin baik',
                      icon: TrendingDown,
                    },
                  ]}
                  value={arah}
                  onChange={setArah}
                  layoutId="sim-arah"
                  size="sm"
                  scrollable
                />
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                <div className="rounded-xl border border-line bg-canvas p-4">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-ink-2">Target</span>
                    <span className="font-mono-tabular text-ink">{target}</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={140}
                    value={target}
                    onChange={(e) => setTarget(Number(e.target.value))}
                    aria-label="Slider target simulator"
                    className="mt-3 w-full accent-brand"
                  />
                </div>

                <div className="rounded-xl border border-line bg-canvas p-4">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-ink-2">Realisasi</span>
                    <span className="font-mono-tabular text-brand">{realisasi}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={160}
                    value={realisasi}
                    onChange={(e) => setRealisasi(Number(e.target.value))}
                    aria-label="Slider realisasi simulator"
                    className="mt-3 w-full accent-brand"
                  />
                </div>

                <div className="rounded-xl border border-line bg-canvas p-4">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-ink-2">Bobot (%)</span>
                    <span className="font-mono-tabular text-ink">{bobot}%</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={60}
                    step={5}
                    value={bobot}
                    onChange={(e) => setBobot(Number(e.target.value))}
                    aria-label="Slider bobot simulator"
                    className="mt-3 w-full accent-brand"
                  />
                </div>
              </div>

              {/* Alur 4 Kartu Terhubung */}
              <div className="grid grid-cols-2 items-center gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-line bg-surface p-3.5">
                  <p className="text-[11px] font-semibold text-ink-3">1. Target</p>
                  <p className="font-mono-tabular mt-1 text-xl font-bold text-ink">
                    {target}
                  </p>
                </div>

                <div className="rounded-xl border border-line bg-surface p-3.5">
                  <p className="text-[11px] font-semibold text-ink-3">
                    2. Realisasi
                  </p>
                  <p className="font-mono-tabular mt-1 text-xl font-bold text-ink">
                    {realisasi}
                  </p>
                </div>

                <div className="rounded-xl border border-brand-line bg-brand-soft p-3.5">
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-[11px] font-semibold text-brand">
                      3. Capaian
                    </p>
                    {isCapped && (
                      <span className="rounded-md bg-honey-soft px-1.5 py-0.5 text-[10px] font-bold text-warn">
                        cap 120%
                      </span>
                    )}
                  </div>
                  <p className="font-mono-tabular mt-1 text-xl font-bold text-brand">
                    <RollingScore value={capaian} />%
                  </p>
                </div>

                <div className="rounded-xl border border-pine bg-pine p-3.5 text-white">
                  <p className="text-[11px] font-semibold text-white/70">
                    4. Skor Berbobot
                  </p>
                  <p className="font-mono-tabular mt-1 text-xl font-bold text-honey">
                    <RollingScore value={skorIndikator} />
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-canvas px-4 py-3 text-xs text-ink-2">
                <span className="inline-flex items-center gap-1.5">
                  <ArrowRight className="h-3.5 w-3.5 text-brand" />
                  <span>
                    Jika seluruh indikator memiliki capaian{' '}
                    <strong className="font-mono-tabular text-ink">
                      {formatScoreID(capaian)}%
                    </strong>
                    , skor total setara{' '}
                    <strong className="font-mono-tabular text-ink">
                      {formatScoreID(proyeksiTotal)}
                    </strong>
                  </span>
                </span>
                <KpiStatusBadge kategori={kategori} compact />
              </div>
            </div>
          </Panel>
        </div>

        <div className="lg:col-span-4">
          <Panel
            title="4 Kategori Resmi KPBS"
            description="Status tidak hanya mengandalkan warna, selalu disertai teks dan ikon"
          >
            <div className="space-y-3">
              {KATEGORI_SCALE.map((item) => (
                <div
                  key={item.kategori}
                  className={`rounded-xl border p-3 transition-all ${
                    item.kategori === kategori
                      ? 'border-brand bg-brand-soft/45'
                      : 'border-line bg-canvas/50'
                  }`}
                >
                  <KpiStatusBadge kategori={item.kategori} />
                  <p className="mt-1.5 text-xs text-ink-2">{item.ket}</p>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </div>
    </section>
  );
}
