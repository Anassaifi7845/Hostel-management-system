import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarClock,
  Camera,
  Mail,
  MapPin,
  Phone,
  Timer,
  UserRound,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { CATEGORY_META, PRIORITY_META } from '../../lib/catalog';
import { formatDateTime, fromNow } from '../../lib/format';
import { Avatar, Badge, Card, MetaItem } from '../../components/ui/primitives';
import { CategoryBadge, PriorityBadge, StatusBadge } from '../../components/complaint/status-pills';
import { ComplaintTimeline, EventFeed } from '../../components/complaint/Timeline';
import { ComplaintActionBar } from '../../components/complaint/actions';
import { ErrorState, Skeleton, SkeletonCards } from '../../components/ui/feedback';
import { StarRating } from '../../components/ui/form';

export default function ComplaintDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { getById, loading, error, refresh } = useData();

  const complaint = id ? getById(id) : undefined;

  const backTo =
    user?.role === 'technician' ? '/dashboard/jobs' : '/dashboard/complaints';

  if (!complaint) {
    if (loading) {
      return (
        <div className="space-y-4">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-7 w-2/3" />
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
            <SkeletonCards count={3} />
            <Card className="h-56 p-5">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="mt-3 h-3 w-full" />
              <Skeleton className="mt-2 h-3 w-2/3" />
            </Card>
          </div>
        </div>
      );
    }
    return (
      <div className="mx-auto max-w-xl">
        <ErrorState
          message={
            error ||
            `We could not find complaint ${id ?? ''} in your workspace. It may belong to another student or block.`
          }
          onRetry={() => void refresh()}
        />
        <div className="mt-4 text-center">
          <Link to={backTo} className="text-[12.5px] font-medium text-blue-deep hover:underline">
            Back to the list
          </Link>
        </div>
      </div>
    );
  }

  const showContact = user?.role === 'warden' || user?.role === 'technician';
  const proof = complaint.resolutionProof;
  const feedback = complaint.feedback;

  return (
    <div className="space-y-5">
      <Link
        to={backTo}
        className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        Back to {user?.role === 'technician' ? 'my jobs' : 'complaints'}
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11.5px] tracking-tight text-faint">{complaint.id}</span>
            <StatusBadge status={complaint.status} />
            {complaint.isOverdue ? <Badge tone="danger">Overdue</Badge> : null}
            {complaint.reopenCount > 0 ? (
              <Badge tone="warning">
                Reopened {complaint.reopenCount}×
              </Badge>
            ) : null}
          </div>
          <h1 className="mt-1.5 max-w-2xl text-[1.35rem] leading-snug font-semibold sm:text-[1.6rem]">
            {complaint.title}
          </h1>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-muted">
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5 text-faint" aria-hidden />
              {complaint.location}
            </span>
            <span className="inline-flex items-center gap-1">
              <CalendarClock className="size-3.5 text-faint" aria-hidden />
              Filed {formatDateTime(complaint.createdAt)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Timer className="size-3.5 text-faint" aria-hidden />
              Updated {fromNow(complaint.updatedAt)}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <CategoryBadge category={complaint.category} />
          <PriorityBadge priority={complaint.priority} />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="space-y-5">
          <Card className="p-5">
            <p className="text-[11px] font-semibold tracking-[0.12em] text-faint uppercase">
              Reported issue
            </p>
            <p className="mt-2 text-[13.5px] leading-relaxed whitespace-pre-line text-ink">
              {complaint.description}
            </p>

            {complaint.photos.length ? (
              <div className="mt-4">
                <p className="text-[11px] font-semibold tracking-[0.12em] text-faint uppercase">
                  Photos from the student
                </p>
                <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {complaint.photos.map((photo) => (
                    <li key={photo.id} className="overflow-hidden rounded-lg border border-line">
                      <a href={photo.url} target="_blank" rel="noreferrer" title={photo.name}>
                        <img
                          src={photo.url}
                          alt={photo.name}
                          className="h-24 w-full object-cover transition-transform hover:scale-[1.03]"
                          loading="lazy"
                        />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-line/80 pt-4 sm:grid-cols-3">
              <MetaItem label="Category" value={CATEGORY_META[complaint.category].label} />
              <MetaItem label="Priority" value={`${PRIORITY_META[complaint.priority].label} · ${PRIORITY_META[complaint.priority].sla}`} />
              <MetaItem label="Availability" value={complaint.availability} />
              {showContact ? (
                <>
                  <MetaItem
                    label="Contact"
                    value={
                      <span className="inline-flex items-center gap-1">
                        <Phone className="size-3 text-faint" aria-hidden />
                        {complaint.contactPhone}
                      </span>
                    }
                  />
                  <MetaItem
                    label="Email"
                    value={
                      <span className="inline-flex items-center gap-1 truncate">
                        <Mail className="size-3 text-faint" aria-hidden />
                        {complaint.contactEmail}
                      </span>
                    }
                  />
                  <MetaItem label="Contact name" value={complaint.contactName} />
                </>
              ) : null}
            </dl>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between gap-3 border-b border-line/80 pb-3.5">
              <div>
                <p className="text-[13px] font-semibold text-navy">Status timeline</p>
                <p className="mt-0.5 text-[11.5px] text-faint">
                  The full lifecycle, as recorded — nothing summarised away.
                </p>
              </div>
              {complaint.expectedResolutionAt ? (
                <span className="hidden shrink-0 text-right sm:block">
                  <span className="block text-[9.5px] font-semibold tracking-[0.12em] text-faint uppercase">
                    Expected completion
                  </span>
                  <span className="mt-0.5 block text-[12px] font-semibold text-navy">
                    {formatDateTime(complaint.expectedResolutionAt)}
                  </span>
                </span>
              ) : (
                <span className="hidden shrink-0 text-right sm:block">
                  <span className="block text-[9.5px] font-semibold tracking-[0.12em] text-faint uppercase">
                    Expected completion
                  </span>
                  <span className="mt-0.5 block text-[12px] font-medium text-faint">
                    Awaiting scheduling
                  </span>
                </span>
              )}
            </div>
            <div className="mt-4">
              <ComplaintTimeline complaint={complaint} />
            </div>
          </Card>

          {proof ? (
            <Card className="p-5">
              <div className="flex items-center gap-2">
                <Camera className="size-4 text-mint" aria-hidden />
                <p className="text-[13px] font-semibold text-navy">Proof of completion</p>
                <Badge tone="success" className="ml-auto">
                  {formatDateTime(proof.at)}
                </Badge>
              </div>
              <p className="mt-2 text-[13px] leading-relaxed text-ink">{proof.note}</p>
              {proof.photos.length ? (
                <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {proof.photos.map((photo) => (
                    <li key={photo.id} className="overflow-hidden rounded-lg border border-line">
                      <a href={photo.url} target="_blank" rel="noreferrer" title={photo.name}>
                        <img
                          src={photo.url}
                          alt={photo.name}
                          className="h-28 w-full object-cover"
                          loading="lazy"
                        />
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
            </Card>
          ) : null}

          {feedback ? (
            <Card className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[13px] font-semibold text-navy">Student feedback</p>
                <StarRating value={feedback.rating} disabled size="sm" />
              </div>
              {feedback.comment ? (
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted">“{feedback.comment}”</p>
              ) : (
                <p className="mt-1.5 text-[12.5px] text-faint">No written comment was left.</p>
              )}
            </Card>
          ) : null}

          <Card className="p-5">
            <p className="text-[13px] font-semibold text-navy">Activity log</p>
            <p className="mt-0.5 text-[11.5px] text-faint">
              Every entry is immutable and attributed to a role.
            </p>
            <div className="mt-4">
              <EventFeed events={complaint.events} />
            </div>
          </Card>
        </div>

        <div className="space-y-4 lg:sticky lg:top-24">
          <Card className="p-5">
            <p className="text-[11px] font-semibold tracking-[0.12em] text-faint uppercase">
              Available actions
            </p>
            <div className="mt-3">
              <ComplaintActionBar complaint={complaint} />
            </div>
          </Card>

          <Card className="p-5">
            <p className="text-[11px] font-semibold tracking-[0.12em] text-faint uppercase">
              People & timing
            </p>
            <div className="mt-3 space-y-3">
              <div className="flex items-center gap-2.5">
                <Avatar name={complaint.student?.name ?? 'Student'} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-[12.5px] font-semibold text-navy">
                    {complaint.student?.name ?? 'Student'}
                  </p>
                  <p className="text-[10.5px] text-faint">Reported by · student</p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                {complaint.technician ? (
                  <>
                    <Avatar name={complaint.technician.name} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] font-semibold text-navy">
                        {complaint.technician.name}
                      </p>
                      <p className="text-[10.5px] text-faint">
                        {complaint.technician.trade ?? 'Technician'}
                        {complaint.assignedAt ? ` · assigned ${fromNow(complaint.assignedAt)}` : ''}
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <span className="flex size-8 items-center justify-center rounded-full bg-canvas text-faint ring-1 ring-line">
                      <UserRound className="size-3.5" aria-hidden />
                    </span>
                    <div>
                      <p className="text-[12.5px] font-semibold text-muted">Not assigned</p>
                      <p className="text-[10.5px] text-faint">Waiting for the warden</p>
                    </div>
                  </>
                )}
              </div>
            </div>

            <dl className="mt-4 space-y-2.5 border-t border-line/80 pt-3.5">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-[11.5px] text-faint">Scheduled visit</dt>
                <dd className="text-[12px] font-medium text-ink">
                  {complaint.scheduledFor ? formatDateTime(complaint.scheduledFor) : 'Not scheduled'}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-[11.5px] text-faint">Expected completion</dt>
                <dd className="text-right text-[12px] font-medium text-ink">
                  {complaint.expectedResolutionAt
                    ? formatDateTime(complaint.expectedResolutionAt)
                    : 'Awaiting scheduling'}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-[11.5px] text-faint">Resolved</dt>
                <dd className="text-[12px] font-medium text-ink">
                  {complaint.resolvedAt ? formatDateTime(complaint.resolvedAt) : '—'}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-[11.5px] text-faint">Closed</dt>
                <dd className="text-[12px] font-medium text-ink">
                  {complaint.confirmedAt ? formatDateTime(complaint.confirmedAt) : '—'}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-[11.5px] text-faint">Resolution time</dt>
                <dd className="text-[12px] font-medium text-ink">
                  {complaint.resolutionHours != null
                    ? `${Math.round(complaint.resolutionHours * 10) / 10} hours`
                    : '—'}
                </dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>
    </div>
  );
}
