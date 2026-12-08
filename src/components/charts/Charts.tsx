import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '../../lib/cn';
import type { Status } from '../../lib/types';
import { STATUS_META } from '../../lib/catalog';

export const STATUS_FILL: Record<Status, string> = {
  submitted: 'bg-[#C6D2E1]',
  under_review: 'bg-[#93B4E8]',
  assigned: 'bg-[#6C9FEA]',
  scheduled: 'bg-[#8DDDEB]',
  in_progress: 'bg-[#3F72C4]',
  resolved: 'bg-[#2F9E6E]',
  confirmed: 'bg-[#14243D]',
  awaiting_info: 'bg-[#C98A16]',
  on_hold: 'bg-[#D7B879]',
  reopened: 'bg-[#C2544F]',
  cancelled: 'bg-[#94A3B8]',
};

/** Horizontal bar chart for complaints by category. */
export function BarList({
  items,
  className,
  emptyLabel = 'No data yet',
}: {
  items: { label: string; value: number }[];
  className?: string;
  emptyLabel?: string;
}) {
  const reduce = useReducedMotion();
  const max = Math.max(1, ...items.map((item) => item.value));
  const total = items.reduce((sum, item) => sum + item.value, 0);

  if (!total) {
    return <p className={cn('py-6 text-center text-[12.5px] text-faint', className)}>{emptyLabel}</p>;
  }

  return (
    <ul className={cn('space-y-2.5', className)}>
      {items.map((item, index) => (
        <li key={item.label}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="truncate text-[12px] font-medium text-ink">{item.label}</span>
            <span className="shrink-0 text-[11.5px] tabular-nums text-muted">{item.value}</span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-navy/[0.06]">
            <motion.div
              className="h-full rounded-full bg-blue-deep/75"
              initial={reduce ? false : { width: 0 }}
              animate={{ width: `${(item.value / max) * 100}%` }}
              transition={{ duration: 0.55, delay: index * 0.04, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Segmented horizontal bar for the status mix, with a compact legend. */
export function StatusMix({
  byStatus,
  className,
}: {
  byStatus: Partial<Record<Status, number>>;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const entries = (Object.entries(byStatus) as [Status, number][])
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((sum, [, count]) => sum + count, 0);

  if (!total) {
    return <p className="py-6 text-center text-[12.5px] text-faint">No complaints yet</p>;
  }

  return (
    <div className={className}>
      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-navy/[0.05]">
        {entries.map(([status, count]) => (
          <motion.span
            key={status}
            className={cn('h-full', STATUS_FILL[status])}
            initial={reduce ? false : { width: 0 }}
            animate={{ width: `${(count / total) * 100}%` }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            title={`${STATUS_META[status].label}: ${count}`}
          />
        ))}
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5">
        {entries.map(([status, count]) => (
          <li key={status} className="flex items-center gap-1.5 text-[11.5px] text-muted">
            <span className={cn('size-1.5 shrink-0 rounded-full', STATUS_FILL[status])} aria-hidden />
            <span className="min-w-0 flex-1 truncate">{STATUS_META[status].label}</span>
            <span className="tabular-nums text-ink">{count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Compact KPI used inside analytics cards. */
export function MetricBlock({
  label,
  value,
  suffix,
  hint,
}: {
  label: string;
  value: string | number | null;
  suffix?: string;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-line bg-canvas/60 p-3">
      <p className="text-[9.5px] font-semibold tracking-[0.12em] text-faint uppercase">{label}</p>
      <p className="mt-1 text-[19px] leading-none font-semibold tabular-nums text-navy">
        {value == null ? '—' : value}
        {suffix && value != null ? (
          <span className="ml-0.5 text-[11px] font-medium text-muted">{suffix}</span>
        ) : null}
      </p>
      {hint ? <p className="mt-1 text-[10.5px] leading-snug text-faint">{hint}</p> : null}
    </div>
  );
}
