import { format, formatDistanceToNowStrict, isThisYear, parseISO } from 'date-fns';

const safe = (iso?: string | null): Date | null => {
  if (!iso) return null;
  const d = typeof iso === 'string' ? parseISO(iso) : new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
};

/** "12 Oct 2026" */
export function formatDate(iso?: string | null): string {
  const d = safe(iso);
  if (!d) return '—';
  return format(d, isThisYear(d) ? 'd MMM' : 'd MMM yyyy');
}

/** "12 Oct, 10:30 AM" */
export function formatDateTime(iso?: string | null): string {
  const d = safe(iso);
  if (!d) return '—';
  return format(d, "d MMM, h:mm a");
}

/** "Sun, 12 Oct · 10:30 AM" */
export function formatVisit(iso?: string | null): string {
  const d = safe(iso);
  if (!d) return 'Not scheduled';
  return format(d, 'EEE, d MMM · h:mm a');
}

/** "2 hours ago" / "in 3 days" */
export function fromNow(iso?: string | null): string {
  const d = safe(iso);
  if (!d) return '—';
  return formatDistanceToNowStrict(d, { addSuffix: true });
}

/** "18h" / "2d 4h" */
export function formatDuration(hours?: number | null): string {
  if (hours == null || Number.isNaN(hours)) return '—';
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))}m`;
  if (hours < 24) return `${Math.round(hours * 10) / 10}h`;
  const days = Math.floor(hours / 24);
  const rest = Math.round((hours % 24) * 10) / 10;
  return rest ? `${days}d ${rest}h` : `${days}d`;
}

export const titleCase = (value: string) =>
  value
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

/** Local value for <input type="datetime-local">. */
export function toLocalInput(date: Date = new Date(Date.now() + 3600_000)): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
