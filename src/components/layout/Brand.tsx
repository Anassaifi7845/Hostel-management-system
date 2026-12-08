import { Link } from 'react-router-dom';
import { cn } from '../../lib/cn';

/** Brand lockup: a closed-loop glyph — the product thesis in one mark. */
export function Brand({
  tone = 'light',
  to = '/',
  compact = false,
}: {
  tone?: 'light' | 'dark';
  to?: string;
  compact?: boolean;
}) {
  return (
    <Link
      to={to}
      className="group inline-flex items-center gap-2.5 rounded-lg"
      aria-label="LPU Hostel Care home"
    >
      <span
        className={cn(
          'relative inline-flex size-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:-rotate-6',
          tone === 'dark' ? 'bg-white/10 text-cyan ring-1 ring-white/20' : 'bg-navy text-white',
        )}
      >
        <svg
          viewBox="0 0 24 24"
          className="size-[18px]"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M4 12a8 8 0 0 1 13.7-5.6" />
          <path d="M20 12a8 8 0 0 1-13.7 5.6" />
          <path d="M17.7 3.2v3.4h-3.4" />
          <path d="M6.3 20.8v-3.4h3.4" />
        </svg>
      </span>
      {compact ? null : (
        <span className="min-w-0 leading-tight">
          <span
            className={cn(
              'block truncate text-[13.5px] font-semibold tracking-tight',
              tone === 'dark' ? 'text-white' : 'text-navy',
            )}
          >
            LPU Hostel Care
          </span>
          <span
            className={cn(
              'block text-[9.5px] font-medium tracking-[0.16em] uppercase',
              tone === 'dark' ? 'text-white/45' : 'text-faint',
            )}
          >
            Closing the loop
          </span>
        </span>
      )}
    </Link>
  );
}
