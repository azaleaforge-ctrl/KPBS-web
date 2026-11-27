'use client';

import { motion, useReducedMotion, type HTMLMotionProps } from 'motion/react';
import { Loader2, type LucideIcon } from 'lucide-react';
import Link, { type LinkProps } from 'next/link';
import type { ReactNode } from 'react';
import { MOTION_TOKENS } from '@/lib/motion';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'danger'
  | 'subtle'
  | 'honey';

export type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-brand text-white hover:bg-brand-hover shadow-soft',
  secondary:
    'bg-surface border border-line-strong text-ink hover:bg-subtle shadow-soft',
  ghost: 'text-ink-2 hover:bg-subtle hover:text-ink',
  danger: 'bg-danger text-white hover:bg-danger-hover shadow-soft',
  subtle: 'bg-brand-soft text-brand hover:bg-brand-line/70',
  honey: 'bg-honey text-pine hover:brightness-95 shadow-soft',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[38px] px-3 py-1.5 text-xs gap-1.5',
  md: 'min-h-[44px] px-4 py-2 text-sm gap-2',
  lg: 'min-h-[50px] px-5 py-2.5 text-sm gap-2',
};

interface SharedButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: LucideIcon;
  iconRight?: LucideIcon;
  loading?: boolean;
  fullWidth?: boolean;
  children: ReactNode;
  className?: string;
}

export type ButtonProps = SharedButtonProps &
  Omit<HTMLMotionProps<'button'>, 'children'>;

export function Button({
  variant = 'primary',
  size = 'md',
  icon: Icon,
  iconRight: IconRight,
  loading = false,
  fullWidth = false,
  disabled,
  children,
  className = '',
  type = 'button',
  ...rest
}: ButtonProps) {
  const shouldReduce = useReducedMotion();
  const isDisabled = Boolean(disabled || loading);

  return (
    <motion.button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      whileHover={isDisabled || shouldReduce ? undefined : { y: -1 }}
      whileTap={isDisabled || shouldReduce ? undefined : { scale: 0.97 }}
      transition={MOTION_TOKENS.micro}
      className={`inline-flex items-center justify-center rounded-xl font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
      ) : (
        Icon && <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      )}
      <span>{children}</span>
      {!loading && IconRight && (
        <IconRight className="h-4 w-4 shrink-0" aria-hidden="true" />
      )}
    </motion.button>
  );
}

const MotionLink = motion.create(Link);

export type ButtonLinkProps = SharedButtonProps &
  LinkProps & {
    target?: string;
    rel?: string;
  };

export function ButtonLink({
  variant = 'primary',
  size = 'md',
  icon: Icon,
  iconRight: IconRight,
  fullWidth = false,
  children,
  className = '',
  ...rest
}: ButtonLinkProps) {
  const shouldReduce = useReducedMotion();

  return (
    <MotionLink
      whileHover={shouldReduce ? undefined : { y: -1 }}
      whileTap={shouldReduce ? undefined : { scale: 0.97 }}
      transition={MOTION_TOKENS.micro}
      className={`inline-flex items-center justify-center rounded-xl font-semibold transition-colors ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {Icon && <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />}
      <span>{children}</span>
      {IconRight && <IconRight className="h-4 w-4 shrink-0" aria-hidden="true" />}
    </MotionLink>
  );
}
