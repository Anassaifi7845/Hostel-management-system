import {
  useEffect,
  useId,
  useRef,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { ImagePlus, Star, X } from 'lucide-react';
import { cn } from '../../lib/cn';

/* ---------------------------------------------------------------- */
/* Field wrapper                                                     */
/* ---------------------------------------------------------------- */

export function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  children,
  className,
  optional,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  optional?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('min-w-0', className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label className="field-label" htmlFor={htmlFor}>
          {label}
          {required ? (
            <span className="ml-0.5 text-rose" aria-hidden>
              *
            </span>
          ) : null}
          {optional ? <span className="ml-1 font-normal text-faint">optional</span> : null}
        </label>
      </div>
      {children}
      {error ? (
        <p className="mt-1.5 text-[12px] font-medium text-rose" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-[12px] leading-snug text-faint">{hint}</p>
      ) : null}
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Inputs                                                            */
/* ---------------------------------------------------------------- */

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
  leading?: ReactNode;
}

export function Input({ className, invalid, leading, ...rest }: InputProps) {
  if (leading) {
    return (
      <div className="relative">
        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-faint">
          {leading}
        </span>
        <input
          className={cn('input-base pl-9', invalid && 'input-error', className)}
          aria-invalid={invalid || undefined}
          {...rest}
        />
      </div>
    );
  }
  return (
    <input
      className={cn('input-base', invalid && 'input-error', className)}
      aria-invalid={invalid || undefined}
      {...rest}
    />
  );
}

export function Textarea({
  className,
  invalid,
  ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  return (
    <textarea
      className={cn('input-base min-h-[110px] resize-y leading-relaxed', invalid && 'input-error', className)}
      aria-invalid={invalid || undefined}
      {...rest}
    />
  );
}

export function Select({
  className,
  invalid,
  children,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
  return (
    <select
      className={cn('input-base cursor-pointer appearance-none pr-9', invalid && 'input-error', className)}
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%235B6B82' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'right 0.75rem center',
      }}
      aria-invalid={invalid || undefined}
      {...rest}
    >
      {children}
    </select>
  );
}

/* ---------------------------------------------------------------- */
/* Segmented control                                                 */
/* ---------------------------------------------------------------- */

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  hint?: string;
  dotClass?: string;
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  className,
}: {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn('grid gap-2', className)}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              'group relative flex min-w-0 flex-col items-start gap-1 rounded-xl border px-3 py-2.5 text-left transition-all duration-150',
              selected
                ? 'border-navy/70 bg-navy/[0.035] shadow-[0_0_0_3px_rgba(20,36,61,0.06)]'
                : 'border-line bg-white hover:border-blue/50 hover:bg-canvas',
            )}
          >
            <span className="flex w-full items-center gap-1.5">
              {option.dotClass ? (
                <span className={cn('size-1.5 shrink-0 rounded-full', option.dotClass)} />
              ) : null}
              <span
                className={cn(
                  'truncate text-[13px] font-semibold',
                  selected ? 'text-navy' : 'text-ink',
                )}
              >
                {option.label}
              </span>
            </span>
            {option.hint ? (
              <span className="line-clamp-2 text-[11px] leading-tight text-faint">{option.hint}</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Photo uploader                                                    */
/* ---------------------------------------------------------------- */

export function PhotoUploader({
  files,
  onChange,
  max = 4,
  maxSizeMb = 5,
  error,
  disabled,
}: {
  files: File[];
  onChange: (files: File[]) => void;
  max?: number;
  maxSizeMb?: number;
  error?: string;
  disabled?: boolean;
}) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const [previews, setPreviews] = useState<{ file: File; url: string }[]>([]);

  useEffect(() => {
    const next = files.map((file) => ({ file, url: URL.createObjectURL(file) }));
    setPreviews(next);
    return () => {
      for (const preview of next) URL.revokeObjectURL(preview.url);
    };
  }, [files]);

  const addFiles = (incoming: FileList | File[]) => {
    setLocalError(null);
    const accepted: File[] = [];
    for (const file of Array.from(incoming)) {
      if (!file.type.startsWith('image/')) {
        setLocalError('Only image files can be attached.');
        continue;
      }
      if (file.size > maxSizeMb * 1024 * 1024) {
        setLocalError(`Each photo must be under ${maxSizeMb} MB.`);
        continue;
      }
      accepted.push(file);
    }
    const next = [...files, ...accepted].slice(0, max);
    if (files.length + accepted.length > max) {
      setLocalError(`You can attach up to ${max} photos.`);
    }
    onChange(next);
  };

  return (
    <div>
      <div
        onDragOver={(event) => {
          if (disabled) return;
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          if (disabled) return;
          event.preventDefault();
          setDragging(false);
          addFiles(event.dataTransfer.files);
        }}
        className={cn(
          'rounded-xl border border-dashed p-3 transition-colors',
          dragging ? 'border-blue-deep bg-blue/10' : 'border-line bg-canvas/60',
          disabled && 'pointer-events-none opacity-60',
        )}
      >
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-[13px] font-medium text-ink transition-colors hover:border-blue/60 hover:bg-canvas"
            disabled={disabled || files.length >= max}
          >
            <ImagePlus className="size-4 text-muted" aria-hidden />
            Add photos
          </button>
          <p className="text-[12px] text-faint">
            PNG, JPG or WebP · up to {max} files · {maxSizeMb} MB each
          </p>
        </div>
        <input
          id={inputId}
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          multiple
          className="sr-only"
          disabled={disabled}
          onChange={(event) => {
            if (event.target.files) addFiles(event.target.files);
            event.target.value = '';
          }}
        />

        {previews.length ? (
          <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {previews.map(({ file, url }, index) => (
              <li
                key={`${file.name}-${index}`}
                className="group relative overflow-hidden rounded-lg border border-line bg-white"
              >
                <img src={url} alt={file.name} className="h-20 w-full object-cover" />
                <button
                  type="button"
                  onClick={() => onChange(files.filter((_, i) => i !== index))}
                  className="absolute top-1 right-1 rounded-md bg-navy-deep/70 p-1 text-white opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                  aria-label={`Remove ${file.name}`}
                >
                  <X className="size-3" aria-hidden />
                </button>
                <span className="block truncate px-1.5 py-1 text-[10.5px] text-muted">{file.name}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      {localError || error ? (
        <p className="mt-1.5 text-[12px] font-medium text-rose" role="alert">
          {localError || error}
        </p>
      ) : null}
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Star rating                                                       */
/* ---------------------------------------------------------------- */

export function StarRating({
  value,
  onChange,
  disabled,
  size = 'md',
}: {
  value: number;
  onChange?: (value: number) => void;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
}) {
  const [hover, setHover] = useState(0);
  const dimensions = { sm: 'size-4', md: 'size-6', lg: 'size-7' }[size];
  const shown = hover || value;

  return (
    <div className="flex items-center gap-1" role="radiogroup" aria-label="Satisfaction rating">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={`${star} out of 5`}
          disabled={disabled}
          onClick={() => onChange?.(star)}
          onMouseEnter={() => setHover(star)}
          onMouseLeave={() => setHover(0)}
          onFocus={() => setHover(star)}
          onBlur={() => setHover(0)}
          className={cn(
            'rounded-md p-0.5 transition-transform duration-100',
            !disabled && 'hover:scale-110 active:scale-95',
            disabled && 'cursor-default',
          )}
        >
          <Star
            className={cn(
              dimensions,
              star <= shown ? 'fill-amber text-amber' : 'fill-transparent text-line',
            )}
            aria-hidden
          />
        </button>
      ))}
    </div>
  );
}
