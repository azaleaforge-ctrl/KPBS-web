'use client';

import { AlertCircle, RefreshCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from './Button';

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-soft">
      <div className="h-11 border-b border-line bg-canvas px-4 py-3">
        <div className="skeleton-shimmer h-4 w-48 rounded-lg" />
      </div>
      <div className="divide-y divide-line">
        {Array.from({ length: rows }).map((_, idx) => (
          <div
            key={idx}
            className="flex h-[44px] items-center justify-between gap-4 px-4"
          >
            <div className="skeleton-shimmer h-3.5 w-20 rounded-lg" />
            <div className="skeleton-shimmer h-3.5 w-44 rounded-lg" />
            <div className="skeleton-shimmer hidden h-3.5 w-28 rounded-lg sm:block" />
            <div className="skeleton-shimmer h-3.5 w-16 rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function CardGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="h-[114px] rounded-2xl border border-line bg-surface p-4 shadow-soft"
        >
          <div className="skeleton-shimmer h-3.5 w-28 rounded-lg" />
          <div className="skeleton-shimmer mt-3 h-7 w-20 rounded-lg" />
          <div className="skeleton-shimmer mt-2 h-3 w-36 rounded-lg" />
        </div>
      ))}
    </div>
  );
}

export function GuidedEmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-line bg-surface px-6 py-12 text-center shadow-soft">
      <div className="relative flex h-20 w-28 items-center justify-center overflow-hidden rounded-2xl bg-brand-soft">
        <svg
          viewBox="0 0 120 80"
          className="h-full w-full"
          aria-hidden="true"
        >
          <circle
            cx="84"
            cy="24"
            r="10"
            fill="#D9A441"
            className="animate-float"
          />
          <path
            d="M0,62 C25,38 50,66 78,44 C95,30 108,48 120,42 L120,80 L0,80 Z"
            fill="#1F5F4A"
            fillOpacity="0.22"
          />
          <path
            d="M0,70 C32,52 64,74 96,56 C106,50 114,56 120,54 L120,80 L0,80 Z"
            fill="#1F5F4A"
            fillOpacity="0.38"
          />
        </svg>
      </div>
      <h3 className="font-display mt-4 text-lg font-semibold text-ink">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-sm text-ink-2">{description}</p>
      {action && (
        <div className="mt-5 flex flex-wrap justify-center gap-3">{action}</div>
      )}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-2xl border border-danger-line bg-danger-soft px-6 py-8 text-center"
    >
      <AlertCircle className="h-7 w-7 text-danger" aria-hidden="true" />
      <p className="mt-3 text-sm font-semibold text-danger">{message}</p>
      {onRetry && (
        <div className="mt-4">
          <Button variant="secondary" icon={RefreshCw} onClick={onRetry}>
            Coba Lagi
          </Button>
        </div>
      )}
    </div>
  );
}
