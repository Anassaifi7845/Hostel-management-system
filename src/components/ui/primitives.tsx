import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '../../lib/cn';
import type { Tone } from '../../lib/catalog';
import { initials } from '../../lib/format';

/* ---------------------------------------------------------------- */
/* Buttons                                                           */
/* ---------------------------------------------------------------- */

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'soft' | 'danger' | 'inverted';
export type ButtonSize = 'sm' | 'md' | 'lg';

const BASE =
  'inline-flex select-none items-center justify-center gap-2 rounded-xl font-medium transition-[background-color,border-color,color,box-shadow,transform] duration-150 disabled:pointer-events-none disabled:opacity-55 active:translate-y-[0.5px]';

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-navy text-white shadow-[0_1px_0_rgba(255,255,255,0.12)_inset,0_8px_18px_-12px_rgba(20,36,61,0.7)] hover:bg-navy-deep',
  secondary: 'border border-line bg-white text-ink hover:border-blue/60 hover:bg-canvas',
  ghost: 'text-ink hover:bg-navy/5',
  soft: 'bg-blue/12 text-blue-deep hover:bg-blue/20',
  danger: 'bg-rose text-white hover:bg-rose/90',
  inverted: 'bg-white/12 text-white ring-1 ring-inset ring-white/20 hover:bg-white/20',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-[13px]',
  md: 'h-10 px-4 text-sm',
  lg: 'h-11 px-5 text-[15px]',
};

export function buttonStyles({
  variant = 'primary',
  size = 'md',
  className,
}: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}) {
  return cn(BASE, VARIANTS[variant], SIZES[size], className);
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  className,
  children,
  disabled,
  ...rest
}: ButtonProps) {
  return (
    <button
      type="button"
      className={buttonStyles({ variant, size, className })}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Spinner className="size-4" /> : icon}
      {children}
    </button>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-block animate-spin rounded-full border-2 border-current border-t-transparent',
        className ?? 'size-4',
      )}
      aria-hidden
    />
  );
}

/* ---------------------------------------------------------------- */
/* Surfaces                                                          */
/* ---------------------------------------------------------------- */

export function Card({
  children,
  className,
  as: Tag = 'div',
  interactive = false,
}: {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'article' | 'section' | 'li';
  interactive?: boolean;
}) {
  return (
    <Tag
      className={cn(
        'surface',
        interactive &&
          'transition-[box-shadow,transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-blue/40 hover:shadow-lift motion-reduce:hover:translate-y-0',
        className,
      )}
    >
      {children}
    </Tag>
  );
}

/* ---------------------------------------------------------------- */
/* Badges                                                            */
/* ---------------------------------------------------------------- */

const TONE_STYLES: Record<Tone, string> = {
  neutral: 'border-line bg-canvas text-muted',
  info: 'border-blue/25 bg-blue/10 text-blue-deep',
  progress: 'border-blue-deep/25 bg-blue-deep/10 text-blue-deep',
  warning: 'border-amber/30 bg-amber/10 text-amber',
  success: 'border-mint/30 bg-mint/10 text-mint',
  danger: 'border-rose/30 bg-rose/10 text-rose',
  closed: 'border-navy/15 bg-navy/[0.06] text-navy',
};

const TONE_DOT: Record<Tone, string> = {
  neutral: 'bg-faint',
  info: 'bg-blue',
  progress: 'bg-blue-deep',
  warning: 'bg-amber',
  success: 'bg-mint',
  danger: 'bg-rose',
  closed: 'bg-navy',
};

export function Badge({
  tone = 'neutral',
  children,
  dot = false,
  pulse = false,
  className,
}: {
  tone?: Tone;
  children: ReactNode;
  dot?: boolean;
  pulse?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11.5px] font-medium whitespace-nowrap',
        TONE_STYLES[tone],
        className,
      )}
    >
      {dot ? (
        <span className="relative flex size-1.5">
          {pulse ? (
            <span
              className={cn('absolute inline-flex size-full animate-ping rounded-full opacity-60', TONE_DOT[tone])}
            />
          ) : null}
          <span className={cn('relative inline-flex size-1.5 rounded-full', TONE_DOT[tone])} />
        </span>
      ) : null}
      {children}
    </span>
  );
}

/* ---------------------------------------------------------------- */
/* Avatar                                                            */
/* ---------------------------------------------------------------- */

export function Avatar({
  name,
  size = 'md',
  className,
}: {
  name: string;
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}) {
  const sizes = {
    xs: 'size-6 text-[10px]',
    sm: 'size-8 text-[11px]',
    md: 'size-10 text-xs',
  };
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-navy/8 font-semibold tracking-wide text-navy ring-1 ring-navy/10 ring-inset',
        sizes[size],
        className,
      )}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

/* ---------------------------------------------------------------- */
/* Meta rows                                                         */
/* ---------------------------------------------------------------- */

export function MetaItem({
  label,
  value,
  hint,
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  className?: string;
}) {
  return (
    <div className={cn('min-w-0', className)}>
      <dt className="text-[11px] font-medium tracking-[0.12em] text-faint uppercase">{label}</dt>
      <dd className="mt-1 truncate text-[13.5px] font-medium text-ink">{value}</dd>
      {hint ? <p className="mt-0.5 text-[11.5px] text-faint">{hint}</p> : null}
    </div>
  );
}
