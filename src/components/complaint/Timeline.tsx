import {
  BadgeCheck,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  FileText,
  HelpCircle,
  MessageSquare,
  PauseCircle,
  RotateCcw,
  Search,
  Star,
  UserCheck,
  Wrench,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import type { Complaint, ComplaintEvent, Status } from '../../lib/types';
import { STAGE_INDEX, STATUS_META, TIMELINE_STAGES } from '../../lib/catalog';
import { formatDateTime, fromNow, titleCase } from '../../lib/format';
import { cn } from '../../lib/cn';
import { Badge } from '../ui/primitives';

const STAGE_EVENT_TYPES: Record<string, string[]> = {
  submitted: ['submitted'],
  under_review: ['review'],
  assigned: ['assignment', 'accepted'],
  scheduled: ['schedule', 'reschedule'],
  in_progress: ['start', 'resume'],
  resolved: ['resolve'],
  confirmed: ['confirm'],
};

function stageEvent(
  complaint: Pick<Complaint, 'events'>,
  stageKey: Status,
): ComplaintEvent | undefined {
  const types = STAGE_EVENT_TYPES[stageKey] ?? [stageKey];
  for (let i = complaint.events.length - 1; i >= 0; i -= 1) {
    const event = complaint.events[i];
    if (types.includes(event.type) || event.status === stageKey) return event;
  }
  return undefined;
}

const EXCEPTION_ICON: Record<string, LucideIcon> = {
  on_hold: PauseCircle,
  awaiting_info: HelpCircle,
  reopened: RotateCcw,
  cancelled: XCircle,
};

const EXCEPTION_COPY: Record<string, { title: string; hint: string }> = {
  on_hold: {
    title: 'Work is on hold',
    hint: 'The maintenance team paused this job. The reason below is part of the permanent record.',
  },
  awaiting_info: {
    title: 'The team needs something from you',
    hint: 'Reply to the technician so work can continue.',
  },
  reopened: {
    title: 'Reopened by the student',
    hint: 'The problem was reported as still present, so it is back in the queue.',
  },
  cancelled: {
    title: 'Complaint cancelled',
    hint: 'This complaint was withdrawn or closed as a duplicate.',
  },
};

/**
 * Vertical seven-stage timeline — the centrepiece of the tracking experience.
 * Reached stages show the recorded timestamp and the actual update message.
 */
export function ComplaintTimeline({
  complaint,
  className,
}: {
  complaint: Pick<Complaint, 'status' | 'events'>;
  className?: string;
}) {
  const currentIndex = STAGE_INDEX[complaint.status];
  const isClosed = complaint.status === 'confirmed';
  const isCancelled = complaint.status === 'cancelled';
  const exception = EXCEPTION_COPY[complaint.status];
  const ExceptionIcon = EXCEPTION_ICON[complaint.status];
  const latest = complaint.events[complaint.events.length - 1];

  const fillPercent = isCancelled
    ? 0
    : isClosed
      ? 100
      : (currentIndex / (TIMELINE_STAGES.length - 1)) * 100;

  return (
    <div className={cn('min-w-0', className)}>
      {exception ? (
        <div className="mb-5 flex gap-3 rounded-xl border border-amber/30 bg-amber/[0.06] p-3.5">
          <span className="mt-0.5 text-amber">
            {ExceptionIcon ? <ExceptionIcon className="size-4" aria-hidden /> : null}
          </span>
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-ink">{exception.title}</p>
            <p className="mt-0.5 text-[12.5px] leading-snug text-muted">
              {latest?.message || exception.hint}
            </p>
          </div>
        </div>
      ) : null}

      <ol className="relative">
        <span
          className="absolute top-2.5 bottom-2.5 left-[9.5px] w-px bg-line"
          aria-hidden
        />
        <span
          className={cn(
            'absolute top-2.5 left-[9.5px] w-px transition-[height] duration-700 ease-out',
            isClosed ? 'bg-mint' : 'bg-navy/45',
          )}
          style={{ height: `calc(${fillPercent}% - 0px)` }}
          aria-hidden
        />

        {TIMELINE_STAGES.map((stage, index) => {
          const done = isClosed ? true : index < currentIndex;
          const current = !isClosed && index === currentIndex && !isCancelled;
          const event = stageEvent(complaint, stage.key);
          const reached = done || current;
          const isLast = index === TIMELINE_STAGES.length - 1;

          return (
            <li
              key={stage.key}
              className={cn('relative flex gap-3.5', !isLast && 'pb-5')}
              aria-current={current ? 'step' : undefined}
            >
              <span
                className={cn(
                  'relative z-10 mt-1 flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors',
                  done && !isCancelled && 'border-mint bg-mint text-white',
                  done && isCancelled && 'border-line bg-white text-faint',
                  current && 'border-navy bg-white text-navy',
                  !reached && 'border-line bg-white text-transparent',
                )}
              >
                {current ? (
                  <>
                    <span className="absolute inset-0 animate-ping rounded-full bg-navy/15" aria-hidden />
                    <span className="relative size-2 rounded-full bg-navy" aria-hidden />
                  </>
                ) : (
                  <Check className={cn('size-3', done ? 'opacity-100' : 'opacity-0')} aria-hidden />
                )}
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <p
                    className={cn(
                      'text-[13.5px] font-semibold',
                      reached ? 'text-navy' : 'text-faint',
                    )}
                  >
                    {stage.label}
                  </p>
                  {event && reached ? (
                    <time
                      dateTime={event.at}
                      className="text-[11.5px] tabular-nums text-faint"
                      title={formatDateTime(event.at)}
                    >
                      {formatDateTime(event.at)}
                    </time>
                  ) : (
                    <span className="text-[11.5px] text-faint/70">—</span>
                  )}
                </div>
                <p
                  className={cn(
                    'mt-0.5 text-[12.5px] leading-snug',
                    reached ? 'text-muted' : 'text-faint/80',
                  )}
                >
                  {event && reached
                    ? event.message
                    : current
                      ? STATUS_META[complaint.status].description
                      : stage.caption}
                </p>
              </div>
            </li>
          );
        })}
      </ol>

      {complaint.status === 'resolved' ? (
        <div className="mt-4 rounded-xl border border-blue/25 bg-blue/[0.06] p-3.5">
          <p className="text-[13px] font-semibold text-navy">Only you can close this</p>
          <p className="mt-0.5 text-[12.5px] leading-snug text-muted">
            The technician uploaded proof of completion. Confirm the repair if it is fixed, or
            reopen it with a reason if the problem persists.
          </p>
        </div>
      ) : null}
    </div>
  );
}

/** Compact dots-and-line rail used inside dashboard cards. */
export function MiniStageRail({ status, className }: { status: Status; className?: string }) {
  const currentIndex = STAGE_INDEX[status];
  const isClosed = status === 'confirmed';
  return (
    <div className={cn('flex items-center gap-1', className)} aria-hidden>
      {TIMELINE_STAGES.map((stage, index) => {
        const done = isClosed || index < currentIndex;
        const current = !isClosed && index === currentIndex;
        return (
          <span key={stage.key} className="flex min-w-0 flex-1 items-center gap-1 last:flex-none">
            <span
              className={cn(
                'size-1.5 shrink-0 rounded-full',
                done && 'bg-mint',
                current && 'bg-navy ring-2 ring-navy/15',
                !done && !current && 'bg-line',
              )}
            />
            {index < TIMELINE_STAGES.length - 1 ? (
              <span className={cn('h-px flex-1', done ? 'bg-mint/40' : 'bg-line')} />
            ) : null}
          </span>
        );
      })}
    </div>
  );
}

const EVENT_ICON: Record<string, LucideIcon> = {
  submitted: FileText,
  review: Search,
  assignment: UserCheck,
  accepted: UserCheck,
  schedule: CalendarClock,
  reschedule: CalendarClock,
  start: Wrench,
  resume: Wrench,
  note: MessageSquare,
  hold: PauseCircle,
  delay: Clock,
  info_request: HelpCircle,
  resolve: BadgeCheck,
  confirm: CheckCircle2,
  reopen: RotateCcw,
  cancel: XCircle,
  feedback: Star,
};

const ROLE_LABEL: Record<string, string> = {
  student: 'Student',
  technician: 'Technician',
  warden: 'Warden',
  system: 'System',
};

/** Full, immutable audit trail. Newest first. */
export function EventFeed({ events, className }: { events: ComplaintEvent[]; className?: string }) {
  const ordered = [...events].reverse();
  return (
    <ol className={cn('space-y-0', className)}>
      {ordered.map((event) => {
        const Icon = EVENT_ICON[event.type] ?? MessageSquare;
        return (
          <li
            key={event.id}
            className={cn('relative flex gap-3 pb-4 last:pb-0')}
          >
            <span className="z-10 mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border border-line bg-white text-muted">
              <Icon className="size-3.5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1 pb-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <Badge tone="neutral" className="px-1.5 py-0 text-[10px] tracking-wide uppercase">
                  {ROLE_LABEL[event.actorRole] ?? titleCase(event.actorRole)}
                </Badge>
                <span className="truncate text-[12.5px] font-medium text-ink">{event.actorName}</span>
                <time
                  dateTime={event.at}
                  className="text-[11px] text-faint"
                  title={formatDateTime(event.at)}
                >
                  {fromNow(event.at)}
                </time>
              </div>
              <p className="mt-1 text-[12.5px] leading-snug text-muted">{event.message}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
