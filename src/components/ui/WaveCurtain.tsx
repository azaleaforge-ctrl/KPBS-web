'use client';

import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useRouter } from 'next/navigation';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Avatar } from './Avatar';
import { HillsBackdrop } from './HillsBackdrop';
import { MOTION_TOKENS } from '@/lib/motion';
import { ROLE_LABELS, type SessionUser } from '@/lib/types';

type CurtainPhase = 'entering' | 'holding' | 'exiting' | 'idle';
type CurtainMode = 'refresh' | 'login';

interface WaveCurtainContextValue {
  isActive: boolean;
  startLoginCurtain: (user: SessionUser, targetHref: string) => void;
}

const WaveCurtainContext = createContext<WaveCurtainContextValue | null>(null);

export function useWaveCurtain(): WaveCurtainContextValue {
  const ctx = useContext(WaveCurtainContext);
  if (!ctx) {
    throw new Error('useWaveCurtain must be used within WaveCurtainProvider');
  }
  return ctx;
}

const LOGIN_STAGES = [
  'Memverifikasi hak akses & ruang lingkup kerja...',
  'Menyiapkan indikator MBO & periode aktif KPBS...',
  'Membuka gerai ruang kerja Anda...',
];

function WaveCrestTop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -top-24 right-0 left-0 h-24 overflow-hidden"
    >
      <svg
        viewBox="0 0 1200 120"
        preserveAspectRatio="none"
        style={{ animationDuration: '18s' }}
        className="animate-drift absolute bottom-0 left-0 h-full w-[200%]"
      >
        <path
          d="M0,74 C150,26 300,104 450,62 C600,20 750,98 900,58 C1050,18 1125,70 1200,56 L1200,120 L0,120 Z"
          fill="#DCE8E1"
          fillOpacity="0.3"
        />
      </svg>
      <svg
        viewBox="0 0 1200 120"
        preserveAspectRatio="none"
        style={{ animationDuration: '14s' }}
        className="animate-drift absolute bottom-0 left-0 h-full w-[200%]"
      >
        <path
          d="M0,84 C180,38 360,112 540,72 C720,32 900,104 1080,68 C1140,56 1175,78 1200,70 L1200,120 L0,120 Z"
          fill="#1F5F4A"
          fillOpacity="0.75"
        />
      </svg>
      <svg
        viewBox="0 0 1200 120"
        preserveAspectRatio="none"
        style={{ animationDuration: '10s' }}
        className="animate-drift absolute bottom-0 left-0 h-full w-[200%]"
      >
        <path
          d="M0,96 C200,56 400,116 600,82 C800,48 1000,112 1200,82 L1200,120 L0,120 Z"
          fill="#0F2E26"
        />
      </svg>
    </div>
  );
}

function WaveEdgeBottom() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute right-0 -bottom-24 left-0 h-24 overflow-hidden"
    >
      <svg
        viewBox="0 0 1200 120"
        preserveAspectRatio="none"
        style={{ animationDuration: '20s' }}
        className="animate-drift absolute top-0 left-0 h-full w-[200%]"
      >
        <path
          d="M0,0 L1200,0 L1200,64 C1125,50 1050,102 900,62 C750,22 600,100 450,58 C300,16 150,94 0,46 Z"
          fill="#DCE8E1"
          fillOpacity="0.25"
        />
      </svg>
      <svg
        viewBox="0 0 1200 120"
        preserveAspectRatio="none"
        style={{ animationDuration: '15s' }}
        className="animate-drift absolute top-0 left-0 h-full w-[200%]"
      >
        <path
          d="M0,0 L1200,0 L1200,50 C1175,42 1140,64 1080,52 C900,16 720,88 540,48 C360,8 180,82 0,36 Z"
          fill="#1F5F4A"
          fillOpacity="0.7"
        />
      </svg>
      <svg
        viewBox="0 0 1200 120"
        preserveAspectRatio="none"
        style={{ animationDuration: '11s' }}
        className="animate-drift absolute top-0 left-0 h-full w-[200%]"
      >
        <path
          d="M0,0 L1200,0 L1200,38 C1000,8 800,72 600,38 C400,4 200,64 0,24 Z"
          fill="#0F2E26"
        />
      </svg>
    </div>
  );
}

export function WaveCurtainProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const shouldReduce = useReducedMotion();

  const [phase, setPhase] = useState<CurtainPhase>('entering');
  const [mode, setMode] = useState<CurtainMode>('refresh');
  const [loginUser, setLoginUser] = useState<SessionUser | null>(null);
  const [stageIdx, setStageIdx] = useState<0 | 1 | 2>(0);
  const [runKey, setRunKey] = useState(0);

  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => {
    clearTimers();
    if (shouldReduce) {
      timersRef.current.push(
        window.setTimeout(() => setPhase('holding'), 150),
        window.setTimeout(() => setPhase('exiting'), 600),
        window.setTimeout(() => setPhase('idle'), 850)
      );
    } else {
      timersRef.current.push(
        window.setTimeout(() => setPhase('holding'), 650),
        window.setTimeout(() => setPhase('exiting'), 1800),
        window.setTimeout(() => setPhase('idle'), 2650)
      );
    }
    return () => clearTimers();
  }, [clearTimers, shouldReduce]);

  const startLoginCurtain = useCallback(
    (user: SessionUser, targetHref: string) => {
      clearTimers();
      setMode('login');
      setLoginUser(user);
      setStageIdx(0);
      setRunKey((k) => k + 1);
      setPhase('entering');

      if (shouldReduce) {
        timersRef.current.push(
          window.setTimeout(() => {
            setPhase('holding');
            router.replace(targetHref);
          }, 150),
          window.setTimeout(() => setPhase('exiting'), 1200),
          window.setTimeout(() => {
            setPhase('idle');
            setLoginUser(null);
          }, 1450)
        );
      } else {
        timersRef.current.push(
          window.setTimeout(() => {
            setPhase('holding');
            router.replace(targetHref);
          }, 750),
          window.setTimeout(() => setStageIdx(1), 1950),
          window.setTimeout(() => setStageIdx(2), 3150),
          window.setTimeout(() => setPhase('exiting'), 4200),
          window.setTimeout(() => {
            setPhase('idle');
            setLoginUser(null);
          }, 5050)
        );
      }
    },
    [clearTimers, router, shouldReduce]
  );

  const isActive = phase !== 'idle';
  const firstName = loginUser?.nama.split(' ')[0] ?? '';

  return (
    <WaveCurtainContext.Provider value={{ isActive, startLoginCurtain }}>
      {children}

      <AnimatePresence>
        {isActive && (
          <motion.div
            key={`curtain-${runKey}`}
            role="status"
            aria-live="polite"
            aria-label={
              mode === 'login'
                ? 'Menyiapkan ruang kerja akun'
                : 'Menyegarkan sistem KPBS'
            }
            initial={
              shouldReduce ? { opacity: 0 } : { y: '115%' }
            }
            animate={
              shouldReduce
                ? { opacity: phase === 'exiting' ? 0 : 1 }
                : { y: phase === 'exiting' ? '-122%' : '0%' }
            }
            exit={shouldReduce ? { opacity: 0 } : { y: '-122%' }}
            transition={{
              duration: shouldReduce
                ? 0.2
                : phase === 'exiting'
                ? 0.85
                : 0.72,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="pointer-events-auto fixed inset-0 z-[100] flex flex-col items-center justify-center bg-pine px-6 text-center text-white"
          >
            {!shouldReduce && <WaveCrestTop />}
            {!shouldReduce && <WaveEdgeBottom />}

            <HillsBackdrop tone="dark" className="opacity-40" />

            <div className="relative z-10 flex max-w-md flex-col items-center">
              {mode === 'login' && loginUser ? (
                <>
                  <motion.div
                    initial={shouldReduce ? false : { scale: 0.85, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.15, ...MOTION_TOKENS.springSnappy }}
                    className="relative"
                  >
                    <Avatar
                      name={loginUser.nama}
                      size="lg"
                      className="ring-4 ring-honey/45"
                    />
                    <span className="absolute -right-1 -bottom-1 h-4 w-4 rounded-full border-2 border-pine bg-honey" />
                  </motion.div>

                  <motion.h2
                    initial={shouldReduce ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.25, ...MOTION_TOKENS.view }}
                    className="font-display mt-5 text-3xl font-bold text-white sm:text-4xl"
                  >
                    Halo, {firstName}
                  </motion.h2>

                  <motion.span
                    initial={shouldReduce ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.32, ...MOTION_TOKENS.view }}
                    className="mt-2.5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-semibold text-mist"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-honey" />
                    <span>
                      {ROLE_LABELS[loginUser.role]}
                      {loginUser.divisi ? ` · Divisi ${loginUser.divisi}` : ''}
                    </span>
                  </motion.span>

                  <div className="mt-5 min-h-[24px]">
                    <AnimatePresence mode="wait">
                      <motion.p
                        key={stageIdx}
                        initial={
                          shouldReduce ? { opacity: 0 } : { opacity: 0, y: 6 }
                        }
                        animate={{ opacity: 1, y: 0 }}
                        exit={
                          shouldReduce ? { opacity: 0 } : { opacity: 0, y: -6 }
                        }
                        transition={MOTION_TOKENS.view}
                        className="text-sm text-white/80"
                      >
                        {LOGIN_STAGES[stageIdx]}
                      </motion.p>
                    </AnimatePresence>
                  </div>

                  <div className="mt-5 h-1.5 w-56 overflow-hidden rounded-full bg-white/15 sm:w-64">
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{
                        delay: 0.35,
                        duration: shouldReduce ? 0.9 : 3.65,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      style={{ transformOrigin: 'left' }}
                      className="h-full w-full rounded-full bg-honey"
                    />
                  </div>
                </>
              ) : (
                <>
                  <motion.div
                    animate={shouldReduce ? undefined : { scale: [1, 1.06, 1] }}
                    transition={{
                      duration: 1.6,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    className="flex h-16 w-16 items-center justify-center rounded-2xl bg-honey font-display text-3xl font-bold text-pine shadow-float"
                  >
                    K
                  </motion.div>

                  <h2 className="font-display mt-5 text-2xl font-bold text-white sm:text-3xl">
                    KPBS Pangalengan
                  </h2>
                  <p className="mt-1.5 text-sm text-white/75">
                    Menyegarkan gerai Sistem KPI MBO...
                  </p>

                  <div className="mt-5 h-1.5 w-48 overflow-hidden rounded-full bg-white/15">
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{
                        delay: 0.15,
                        duration: shouldReduce ? 0.45 : 1.55,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      style={{ transformOrigin: 'left' }}
                      className="h-full w-full rounded-full bg-honey"
                    />
                  </div>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </WaveCurtainContext.Provider>
  );
}
