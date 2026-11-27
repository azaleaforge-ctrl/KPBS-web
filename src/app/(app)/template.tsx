'use client';

import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
import { MOTION_TOKENS } from '@/lib/motion';

export default function ProtectedAppTemplate({
  children,
}: {
  children: ReactNode;
}) {
  const shouldReduce = useReducedMotion();

  return (
    <motion.div
      initial={shouldReduce ? { opacity: 0 } : { opacity: 0, y: 14 }}
      animate={shouldReduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
      transition={MOTION_TOKENS.view}
    >
      {children}
    </motion.div>
  );
}
