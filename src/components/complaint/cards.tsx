import { Link } from 'react-router-dom';
import { ArrowUpRight, MapPin, Timer, UserRound } from 'lucide-react';
import type { Complaint } from '../../lib/types';
import { formatDateTime, fromNow } from '../../lib/format';
import { cn } from '../../lib/cn';
import { Avatar, Badge, Card } from '../ui/primitives';
import { CategoryIcon, PriorityBadge, StatusBadge } from './status-pills';
import { MiniStageRail } from './Timeline';
import { PRIORITY_META } from '../../lib/catalog';

export function ComplaintCard({
  complaint,
  href,
  className,
  showStudent = false,
}: {
  complaint: Complaint;
  href: string;
  className?: string;
  showStudent?: boolean;
}) {
  const overdue = complaint.isOverdue;

  return (
    <Card interactive className={cn('relative flex h-full flex-col p-4 sm:p-5', className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-faint">
            <span className="font-mono tracking-tight">{complaint.id}</span>
            <span aria-hidden>·</span>
            <span className="inline-flex items-center gap-1">
              <CategoryIcon category={complaint.category} className="size-3" />
              {complaint.location}
            </span>
          </div>
          <h3 className="mt-1.5 text-[14.5px] leading-snug font-semibold text-navy">
            <Link
              to={href}
              className="after:absolute after:inset-0 after:content-[''] hover:text-blue-deep"
            >
              {complaint.title}
            </Link>
          </h3>
        </div>
        <StatusBadge status={complaint.status} />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-muted">
        <PriorityBadge priority={complaint.priority} withLabel={false} />
        {complaint.technician ? (
          <span className="inline-flex items-center gap-1.5">
            <UserRound className="size-3.5 text-faint" aria-hidden />
            {complaint.technician.name}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-faint">
            <UserRound className="size-3.5" aria-hidden />
            Not assigned yet
          </span>
        )}
        {complaint.expectedResolutionAt ? (
          <span className="inline-flex items-center gap-1.5">
            <Timer className="size-3.5 text-faint" aria-hidden />
            {overdue ? (
              <span className="font-medium text-rose">
                Overdue · was due {formatDateTime(complaint.expectedResolutionAt)}
              </span>
            ) : (
              <>Due {formatDateTime(complaint.expectedResolutionAt)}</>
            )}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-faint">
            <Timer className="size-3.5" aria-hidden />
            Awaiting scheduling
          </span>
        )}
      </div>

      <MiniStageRail status={complaint.status} className="mt-3.5" />

      <div className="mt-3 flex items-center justify-between gap-3 border-t border-line/70 pt-3">
        <div className="flex min-w-0 items-center gap-2 text-[11.5px] text-faint">
          {showStudent && complaint.student ? (
            <>
              <Avatar name={complaint.student.name} size="xs" />
              <span className="truncate">{complaint.student.name}</span>
            </>
          ) : (
            <span className="truncate">Updated {fromNow(complaint.updatedAt)}</span>
          )}
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 text-[12px] font-medium text-navy">
          Open <ArrowUpRight className="size-3.5" aria-hidden />
        </span>
      </div>
    </Card>
  );
}

/** Dense table used by the warden console. Horizontally scrollable, never clipped. */
export function ComplaintTable({ complaints, hrefFor }: { complaints: Complaint[]; hrefFor: (id: string) => string }) {
  return (
    <div className="-mx-1 overflow-x-auto px-1 pb-1">
      <table className="w-full min-w-[820px] border-separate border-spacing-0 text-left">
        <thead>
          <tr className="text-[10.5px] tracking-[0.12em] text-faint uppercase">
            <th scope="col" className="border-b border-line px-3 py-2 font-semibold">Complaint</th>
            <th scope="col" className="border-b border-line px-3 py-2 font-semibold">Location</th>
            <th scope="col" className="border-b border-line px-3 py-2 font-semibold">Priority</th>
            <th scope="col" className="border-b border-line px-3 py-2 font-semibold">Status</th>
            <th scope="col" className="border-b border-line px-3 py-2 font-semibold">Technician</th>
            <th scope="col" className="border-b border-line px-3 py-2 font-semibold">Due</th>
            <th scope="col" className="border-b border-line px-3 py-2 text-right font-semibold">Action</th>
          </tr>
        </thead>
        <tbody>
          {complaints.map((complaint) => (
            <tr key={complaint.id} className="group align-middle">
              <td className="border-b border-line/70 px-3 py-3">
                <Link to={hrefFor(complaint.id)} className="block max-w-[280px]">
                  <span className="block truncate text-[13px] font-semibold text-navy group-hover:text-blue-deep">
                    {complaint.title}
                  </span>
                  <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-faint">
                    <span className="font-mono">{complaint.id}</span>
                    <span aria-hidden>·</span>
                    <CategoryIcon category={complaint.category} className="size-3" />
                    <span className="truncate">{complaint.student?.name ?? 'Student'}</span>
                  </span>
                </Link>
              </td>
              <td className="border-b border-line/70 px-3 py-3 text-[12.5px] whitespace-nowrap text-muted">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3 text-faint" aria-hidden />
                  Block {complaint.block} · {complaint.room}
                </span>
              </td>
              <td className="border-b border-line/70 px-3 py-3">
                <Badge tone={PRIORITY_META[complaint.priority].tone}>
                  {PRIORITY_META[complaint.priority].label}
                </Badge>
              </td>
              <td className="border-b border-line/70 px-3 py-3">
                <StatusBadge status={complaint.status} dot={false} />
              </td>
              <td className="border-b border-line/70 px-3 py-3 text-[12.5px] whitespace-nowrap text-muted">
                {complaint.technician ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Avatar name={complaint.technician.name} size="xs" />
                    {complaint.technician.name}
                  </span>
                ) : (
                  <span className="text-faint">Unassigned</span>
                )}
              </td>
              <td className="border-b border-line/70 px-3 py-3 text-[12px] whitespace-nowrap">
                {complaint.expectedResolutionAt ? (
                  complaint.isOverdue ? (
                    <span className="font-medium text-rose">Overdue</span>
                  ) : (
                    <span className="text-muted">{formatDateTime(complaint.expectedResolutionAt)}</span>
                  )
                ) : (
                  <span className="text-faint">Awaiting scheduling</span>
                )}
              </td>
              <td className="border-b border-line/70 px-3 py-3 text-right">
                <Link
                  to={hrefFor(complaint.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-2.5 py-1 text-[12px] font-medium text-ink transition-colors hover:border-blue/60 hover:bg-canvas"
                >
                  Manage
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
