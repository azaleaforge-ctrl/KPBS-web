'use client';

import { animate, useInView, useMotionValue, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

function CountUpNumber({ target }: { target: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const shouldReduce = useReducedMotion();
  const motionVal = useMotionValue(0);
  const [val, setVal] = useState(target);

  useEffect(() => {
    if (!inView || shouldReduce) return;
    const controls = animate(motionVal, target, {
      duration: 0.75,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setVal(Math.round(v)),
    });
    return () => controls.stop();
  }, [inView, shouldReduce, motionVal, target]);

  return (
    <span ref={ref} className="font-mono-tabular font-display text-3xl font-bold text-ink sm:text-4xl">
      {shouldReduce || !inView ? target : val}
    </span>
  );
}

export function StatsStrip({
  totalDivisi,
  totalIndikator,
  totalKaryawan,
  totalLokasi,
}: {
  totalDivisi: number;
  totalIndikator: number;
  totalKaryawan: number;
  totalLokasi: number;
}) {
  const items = [
    { value: totalDivisi, label: 'Divisi Operasional', sub: 'Dinilai mandiri' },
    { value: totalIndikator, label: 'Baris Indikator KPI', sub: 'Total bobot 100%' },
    { value: totalKaryawan, label: 'Karyawan Terdata', sub: 'Data aktif sistem' },
    { value: totalLokasi, label: 'Pos Penimbangan', sub: 'Kuota harian dinamis' },
  ];

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="grid grid-cols-2 divide-y divide-line rounded-3xl border border-line bg-surface shadow-soft sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        {items.map((item) => (
          <div key={item.label} className="p-6 text-center sm:text-left">
            <CountUpNumber target={item.value} />
            <p className="mt-1 text-sm font-semibold text-ink">{item.label}</p>
            <p className="text-xs text-ink-3">{item.sub}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
