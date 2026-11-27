'use client';

import { motion, useReducedMotion } from 'motion/react';
import {
  Building2,
  Cog,
  Leaf,
  Milk,
  Package,
  Truck,
  type LucideIcon,
} from 'lucide-react';
import { Panel } from '@/components/ui/Panel';
import { fadeUp, staggerContainer } from '@/lib/motion';
import { DIVISI_DESKRIPSI, DIVISI_LIST, type Divisi } from '@/lib/types';

const DIVISI_ICONS: Record<Divisi, LucideIcon> = {
  Produksi: Milk,
  Logistik: Cog,
  SPP: Package,
  KMT: Leaf,
  Kantor: Building2,
  Kendaraan: Truck,
};

const DIVISI_INDIKATOR_COUNT: Record<Divisi, number> = {
  Produksi: 3,
  Logistik: 4,
  SPP: 3,
  KMT: 3,
  Kantor: 6,
  Kendaraan: 4,
};

export function DivisionsSection() {
  const shouldReduce = useReducedMotion();

  return (
    <section id="divisi" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wider text-brand uppercase">
            6 Divisi Operasional
          </p>
          <h2 className="font-display mt-1 text-3xl font-bold text-ink sm:text-4xl">
            Indikator sesuai realita kerja tiap unit
          </h2>
        </div>
        <p className="max-w-sm text-xs text-ink-2">
          Setiap divisi dinilai terhadap target dan bobotnya sendiri, tanpa
          perbandingan antar-divisi.
        </p>
      </div>

      <motion.div
        variants={shouldReduce ? undefined : staggerContainer(0.06)}
        initial={shouldReduce ? false : 'hidden'}
        whileInView="show"
        viewport={{ once: true, margin: '-80px' }}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {DIVISI_LIST.map((div) => {
          const Icon = DIVISI_ICONS[div];
          return (
            <motion.div
              key={div}
              variants={shouldReduce ? undefined : fadeUp}
            >
              <Panel
                interactive
                title={`Divisi ${div}`}
                description={DIVISI_DESKRIPSI[div]}
                icon={Icon}
                className="h-full"
              >
                <div className="flex items-center justify-between border-t border-line pt-3 text-xs text-ink-2">
                  <span>
                    <strong className="font-mono-tabular text-ink">
                      {DIVISI_INDIKATOR_COUNT[div]}
                    </strong>{' '}
                    indikator MBO aktif
                  </span>
                  <span className="font-mono-tabular font-semibold text-brand">
                    Total bobot 100%
                  </span>
                </div>
              </Panel>
            </motion.div>
          );
        })}
      </motion.div>
    </section>
  );
}
