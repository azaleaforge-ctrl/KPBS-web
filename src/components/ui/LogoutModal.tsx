'use client';

import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CheckCircle2, LogOut, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { apiFetch } from '@/lib/apiClient';
import { MOTION_TOKENS } from '@/lib/motion';
import { ROLE_LABELS, type SessionUser } from '@/lib/types';
import { Avatar } from './Avatar';
import { Button } from './Button';
import { HillsBackdrop } from './HillsBackdrop';

type LogoutStage = 'confirm' | 'processing' | 'farewell';

export function LogoutModal({
  open,
  user,
  onClose,
  onCompleteLogout,
}: {
  open: boolean;
  user: SessionUser;
  onClose: () => void;
  onCompleteLogout: () => void;
}) {
  const shouldReduce = useReducedMotion();
  const [stage, setStage] = useState<LogoutStage>('confirm');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && stage === 'confirm') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, stage, onClose]);

  const handleClose = () => {
    if (stage !== 'confirm') return;
    onClose();
  };

  const handleConfirm = async () => {
    setStage('processing');
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // tetap lanjutkan penutupan sesi lokal
    }
    setStage('farewell');
    timerRef.current = window.setTimeout(() => {
      onCompleteLogout();
    }, shouldReduce ? 550 : 1450);
  };

  const firstName = user.nama.split(' ')[0] ?? user.nama;

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Konfirmasi keluar akun"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={MOTION_TOKENS.micro}
            onClick={handleClose}
            className="fixed inset-0 bg-pine/45 backdrop-blur-sm"
          />

          {/* Kartu Popup */}
          <motion.div
            initial={
              shouldReduce
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.9, y: 18 }
            }
            animate={
              shouldReduce
                ? { opacity: 1 }
                : { opacity: 1, scale: 1, y: 0 }
            }
            exit={
              shouldReduce
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.94, y: 10 }
            }
            transition={
              shouldReduce ? { duration: 0.12 } : MOTION_TOKENS.springSnappy
            }
            className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-line bg-surface shadow-float"
          >
            {/* Header Dekoratif Pinus + Bukit */}
            <div className="relative h-24 overflow-hidden bg-pine px-5 pt-4 text-white">
              <div className="relative z-10 flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-mist">
                  <span className="h-2 w-2 rounded-full bg-honey" />
                  <span>KPBS Pangalengan</span>
                </span>
                {stage === 'confirm' && (
                  <button
                    type="button"
                    onClick={handleClose}
                    aria-label="Tutup popup keluar"
                    className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 text-white/80 transition-colors hover:bg-white/20 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              <HillsBackdrop tone="dark" className="opacity-55" />
            </div>

            {/* Konten 2 Tahap */}
            <div className="px-6 pt-2 pb-6 text-center">
              <AnimatePresence mode="wait">
                {stage !== 'farewell' ? (
                  <motion.div
                    key="confirm-stage"
                    initial={shouldReduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={
                      shouldReduce
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 0.96, y: -8 }
                    }
                    transition={MOTION_TOKENS.view}
                  >
                    <div className="relative -mt-10 inline-flex items-center justify-center">
                      <Avatar
                        name={user.nama}
                        size="lg"
                        className="ring-4 ring-surface shadow-soft"
                      />
                      <motion.span
                        initial={shouldReduce ? false : { scale: 0, rotate: -20 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{
                          delay: 0.12,
                          ...MOTION_TOKENS.springSnappy,
                        }}
                        className="absolute -right-1 -bottom-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-surface bg-danger text-white shadow-soft"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                      </motion.span>
                    </div>

                    <h2 className="font-display mt-4 text-xl font-bold text-ink">
                      Keluar dari ruang kerja?
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-ink-2">
                      Sesi akun{' '}
                      <strong className="text-ink">{user.nama}</strong> (
                      {ROLE_LABELS[user.role]}) akan diakhiri dengan aman. Anda
                      dapat masuk kembali kapan saja.
                    </p>

                    <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <Button
                        variant="secondary"
                        onClick={handleClose}
                        disabled={stage === 'processing'}
                        fullWidth
                      >
                        Tetap di Sini
                      </Button>
                      <Button
                        variant="danger"
                        icon={LogOut}
                        loading={stage === 'processing'}
                        onClick={handleConfirm}
                        fullWidth
                      >
                        {stage === 'processing' ? 'Menutup Sesi...' : 'Ya, Keluar'}
                      </Button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="farewell-stage"
                    initial={
                      shouldReduce
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 0.92, y: 10 }
                    }
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={MOTION_TOKENS.springSnappy}
                    className="py-3"
                  >
                    <div className="relative -mt-12 inline-flex items-center justify-center">
                      {!shouldReduce && (
                        <motion.span
                          initial={{ scale: 0.8, opacity: 0.65 }}
                          animate={{ scale: 1.75, opacity: 0 }}
                          transition={{
                            duration: 1.1,
                            repeat: Infinity,
                            ease: 'easeOut',
                          }}
                          className="absolute inset-0 rounded-full bg-brand/30"
                        />
                      )}
                      <motion.div
                        initial={shouldReduce ? false : { scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={MOTION_TOKENS.springSnappy}
                        className="relative z-10 flex h-14 w-14 items-center justify-center rounded-full border-4 border-surface bg-brand text-white shadow-soft"
                      >
                        <CheckCircle2 className="h-7 w-7" />
                      </motion.div>
                    </div>

                    <h2 className="font-display mt-4 text-2xl font-bold text-ink">
                      Sampai jumpa, {firstName}!
                    </h2>
                    <p className="mt-1.5 text-sm text-ink-2">
                      Sesi Anda telah ditutup dengan aman. Mengarahkan ke
                      halaman masuk...
                    </p>

                    <div className="mx-auto mt-5 h-1.5 w-48 overflow-hidden rounded-full bg-subtle">
                      <motion.div
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{
                          duration: shouldReduce ? 0.45 : 1.35,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        style={{ transformOrigin: 'left' }}
                        className="h-full w-full rounded-full bg-honey"
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
