'use client';

import { AlertCircle } from 'lucide-react';
import {
  forwardRef,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';

export function Field({
  label,
  hint,
  error,
  htmlFor,
  children,
}: {
  label: string;
  hint?: string;
  error?: string | null;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="block text-xs font-semibold text-ink">
        {label}
      </label>
      <div className="mt-1.5">{children}</div>
      {hint && !error && <p className="mt-1 text-xs text-ink-3">{hint}</p>}
      {error && (
        <p className="mt-1 flex items-center gap-1 text-xs font-medium text-danger">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

const INPUT_BASE =
  'min-h-[44px] w-full rounded-xl border border-line-strong bg-surface px-3.5 text-sm text-ink placeholder:text-ink-3 transition focus:border-brand focus:ring-4 focus:ring-brand/10 focus:outline-none disabled:bg-subtle disabled:text-ink-2';

export const TextInput = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & { hasError?: boolean }
>(function TextInput({ className = '', hasError = false, ...props }, ref) {
  return (
    <input
      ref={ref}
      className={`${INPUT_BASE} ${
        hasError ? 'border-danger focus:border-danger focus:ring-danger/10' : ''
      } ${className}`}
      {...props}
    />
  );
});

export const SelectInput = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement> & { hasError?: boolean }
>(function SelectInput({ className = '', hasError = false, children, ...props }, ref) {
  return (
    <select
      ref={ref}
      className={`${INPUT_BASE} ${
        hasError ? 'border-danger focus:border-danger focus:ring-danger/10' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </select>
  );
});

export const TextArea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement> & { hasError?: boolean }
>(function TextArea({ className = '', hasError = false, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      className={`w-full rounded-xl border border-line-strong bg-surface p-3.5 text-sm text-ink placeholder:text-ink-3 transition focus:border-brand focus:ring-4 focus:ring-brand/10 focus:outline-none disabled:bg-subtle disabled:text-ink-2 ${
        hasError ? 'border-danger focus:border-danger focus:ring-danger/10' : ''
      } ${className}`}
      {...props}
    />
  );
});
