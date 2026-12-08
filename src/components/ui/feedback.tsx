import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { RefreshCw } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Button } from './primitives';

/* ---------------------------------------------------------------- */
/* Skeletons                                                         */
/* ---------------------------------------------------------------- */

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn('animate-pulse rounded-lg bg-navy/[0.055]', className)}
      aria-hidden
    />
  );
}

export function SkeletonCards({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-3" aria-busy="true" aria-live="polite">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="surface p-4">
          <div className="flex items-center justify-between gap-4">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
          <Skeleton className="mt-3 h-4 w-2/3" />
          <Skeleton className="mt-2 h-3 w-1/2" />
        </div>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Empty + error states                                              */
/* ---------------------------------------------------------------- */

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-white/60 px-6 py-12 text-center',
        className,
      )}
    >
      {icon ? (
        <span className="mb-3 inline-flex size-11 items-center justify-center rounded-xl bg-navy/[0.05] text-muted">
          {icon}
        </span>
      ) : null}
      <p className="text-sm font-semibold text-navy">{title}</p>
      {description ? (
        <p className="mt-1 max-w-sm text-[13px] leading-relaxed text-muted">{description}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-2xl border border-rose/25 bg-rose/[0.04] px-6 py-10 text-center"
    >
      <p className="text-sm font-semibold text-rose">We could not load this</p>
      <p className="mt-1 max-w-sm text-[13px] text-muted">{message}</p>
      {onRetry ? (
        <Button
          variant="secondary"
          size="sm"
          className="mt-4"
          onClick={onRetry}
          icon={<RefreshCw className="size-3.5" aria-hidden />}
        >
          Try again
        </Button>
      ) : null}
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Count-up number                                                   */
/* ---------------------------------------------------------------- */

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function useCountUp(target: number | null, duration = 620) {
  const [display, setDisplay] = useState(0);
  const frame = useRef<number>(0);
  const from = useRef(0);

  useEffect(() => {
    if (target == null) return;
    if (prefersReducedMotion()) {
      setDisplay(target);
      return;
    }
    const start = performance.now();
    const origin = from.current;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(origin + (target - origin) * eased));
      if (progress < 1) frame.current = requestAnimationFrame(tick);
      else from.current = target;
    };
    frame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.current);
  }, [target, duration]);

  return display;
}

/* ---------------------------------------------------------------- */
/* Stat card                                                         */
/* ---------------------------------------------------------------- */

export function StatCard({
  label,
  value,
  icon,
  hint,
  tone = 'default',
  suffix,
}: {
  label: string;
  value: number | null;
  icon?: ReactNode;
  hint?: string;
  tone?: 'default' | 'warning' | 'danger' | 'success' | 'info';
  suffix?: string;
}) {
  const animated = useCountUp(value);
  const tones = {
    default: 'text-navy',
    warning: 'text-amber',
    danger: 'text-rose',
    success: 'text-mint',
    info: 'text-blue-deep',
  } as const;

  return (
    <div className="surface p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[10.5px] font-semibold tracking-[0.14em] text-faint uppercase">{label}</p>
        {icon ? <span className="text-muted/70">{icon}</span> : null}
      </div>
      <p className={cn('mt-2 text-[26px] leading-none font-semibold tabular-nums', tones[tone])}>
        {value == null ? '—' : animated}
        {suffix && value != null ? (
          <span className="ml-0.5 text-sm font-medium text-muted">{suffix}</span>
        ) : null}
      </p>
      {hint ? <p className="mt-2 text-[11.5px] leading-snug text-faint">{hint}</p> : null}
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Tabs                                                              */
/* ---------------------------------------------------------------- */

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  className,
  ariaLabel,
}: {
  tabs: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  ariaLabel: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'no-scrollbar flex gap-1 overflow-x-auto rounded-xl border border-line bg-white/70 p-1',
        className,
      )}
    >
      {tabs.map((tab) => {
        const active = tab.value === value;
        return (
          <button
            key={tab.value}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(tab.value)}
            className={cn(
              'relative shrink-0 rounded-lg px-3 py-1.5 text-[13px] font-medium whitespace-nowrap transition-colors',
              active ? 'text-navy' : 'text-muted hover:text-ink',
            )}
          >
            {active ? (
              <motion.span
                layoutId="tab-pill"
                className="absolute inset-0 rounded-lg bg-navy/[0.06] ring-1 ring-navy/10 ring-inset"
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              />
            ) : null}
            <span className="relative flex items-center gap-1.5">
              {tab.label}
              {tab.count != null ? (
                <span className="rounded-full bg-white px-1.5 text-[10.5px] font-semibold text-muted ring-1 ring-line ring-inset">
                  {tab.count}
                </span>
              ) : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Progress bar                                                      */
/* ---------------------------------------------------------------- */

export function ProgressBar({
  value,
  total,
  className,
  tone = 'blue',
}: {
  value: number;
  total: number;
  className?: string;
  tone?: 'blue' | 'mint' | 'amber';
}) {
  const pct = total > 0 ? Math.min(100, Math.max(0, (value / total) * 100)) : 0;
  const colors = { blue: 'bg-blue-deep', mint: 'bg-mint', amber: 'bg-amber' };
  return (
    <div
      className={cn('h-1.5 w-full overflow-hidden rounded-full bg-navy/[0.07]', className)}
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={total}
    >
      <motion.div
        className={cn('h-full rounded-full', colors[tone])}
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      />
    </div>
  );
}
