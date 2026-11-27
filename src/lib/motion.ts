export const MOTION_TOKENS = {
  // Respon mikro instan: klik tombol, toggle, fokus input (<= 200ms)
  micro: { duration: 0.16, ease: [0.16, 1, 0.3, 1] as const },
  // Transisi halaman & drawer yang halus tanpa terasa lambat
  view: { duration: 0.24, ease: [0.22, 1, 0.36, 1] as const },
  // Fisika pegas hidup untuk shared-element tab, gauge, dan stepper
  springSnappy: { type: 'spring' as const, stiffness: 420, damping: 32, mass: 0.8 },
  // Fisika pegas lembut untuk angka skor & progress bar
  springOrganic: { type: 'spring' as const, stiffness: 260, damping: 28 },
  // Fisika pegas tenang untuk panel, kartu, dan drawer
  springSoft: { type: 'spring' as const, stiffness: 180, damping: 24 },
  // Jeda ritmis antar baris/kartu (maksimal total 280ms agar konten cepat terbaca)
  staggerRow: 0.035,
};

export const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: MOTION_TOKENS.view },
};

export function staggerContainer(stagger = 0.05, delayChildren = 0) {
  return {
    hidden: {},
    show: {
      transition: {
        staggerChildren: stagger,
        delayChildren,
      },
    },
  };
}

export const scaleIn = {
  hidden: { opacity: 0, scale: 0.96 },
  show: { opacity: 1, scale: 1, transition: MOTION_TOKENS.springSnappy },
};

export function getReducedSafeTransition(
  shouldReduce: boolean | null,
  normalTransition: Record<string, unknown>
) {
  if (shouldReduce) {
    return { duration: 0.1 };
  }
  return normalTransition;
}
