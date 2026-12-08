import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock,
  Inbox,
  PlusCircle,
  Timer,
  TrendingUp,
  Users,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { CATEGORY_META, PRIORITY_META, STATUS_META } from '../../lib/catalog';
import { formatDate, formatVisit, fromNow } from '../../lib/format';
import type { Complaint, Status } from '../../lib/types';
import { Badge, Card, buttonStyles } from '../../components/ui/primitives';
import { EmptyState, ProgressBar, SkeletonCards, StatCard } from '../../components/ui/feedback';
import { BarList, MetricBlock, StatusMix } from '../../components/charts/Charts';
import { ComplaintCard, ComplaintTable } from '../../components/complaint/cards';
import { CategoryIcon, StatusBadge } from '../../components/complaint/status-pills';
import { Avatar } from '../../components/ui/primitives';
import { cn } from '../../lib/cn';

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

/* ------------------------------------------------------------------ */
/* Student                                                             */
/* ------------------------------------------------------------------ */

function StudentOverview() {
  const { user } = useAuth();
  const { complaints, loading } = useData();

  const total = complaints.length;
  const inProgress = complaints.filter((c) => c.status === 'in_progress').length;
  const closed = complaints.filter((c) => c.status === 'confirmed').length;
  const pending = complaints.filter(
    (c) => c.open && c.status !== 'in_progress',
  ).length;
  const needsConfirmation = complaints.filter((c) => c.status === 'resolved');
  const recent = complaints.slice(0, 3);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.14em] text-faint uppercase">
            Student portal
          </p>
          <h2 className="mt-1 text-[1.45rem] leading-tight font-semibold sm:text-[1.7rem]">
            {greeting()}, {user?.name.split(' ')[0]}
          </h2>
          <p className="mt-1 text-[13px] text-muted">
            {user?.block ? `Block ${user.block} · Room ${user.room}` : 'Your hostel workspace'}
            {needsConfirmation.length
              ? ` · ${needsConfirmation.length} repair${needsConfirmation.length > 1 ? 's' : ''} waiting for your confirmation`
              : ' · nothing waiting on you'}
          </p>
        </div>
        <Link to="/report" className={buttonStyles({ size: 'md' })}>
          <PlusCircle className="size-4" aria-hidden />
          Report an issue
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Total complaints" value={total} icon={<ClipboardList className="size-4" />} />
        <StatCard label="Pending" value={pending} tone="info" icon={<Clock className="size-4" />} hint="Awaiting triage, assignment or scheduling" />
        <StatCard label="In progress" value={inProgress} tone="warning" icon={<Wrench className="size-4" />} hint="Technician is working on it" />
        <StatCard label="Resolved" value={closed} tone="success" icon={<CheckCircle2 className="size-4" />} hint="Confirmed by you" />
      </div>

      {needsConfirmation.length ? (
        <Card className="border-mint/30 bg-mint/[0.045] p-5">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-mint/12 text-mint">
              <CheckCircle2 className="size-4" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-semibold text-navy">
                {needsConfirmation.length === 1
                  ? 'One repair is waiting for your confirmation'
                  : `${needsConfirmation.length} repairs are waiting for your confirmation`}
              </p>
              <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">
                The technician marked the work done and uploaded proof. Confirm it if it is fixed,
                or reopen it if the problem persists.
              </p>
              <ul className="mt-3 space-y-2">
                {needsConfirmation.map((complaint) => (
                  <li key={complaint.id}>
                    <Link
                      to={`/dashboard/complaints/${complaint.id}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-mint/25 bg-white px-3 py-2 transition-colors hover:border-mint/50"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-[12.5px] font-semibold text-navy">
                          {complaint.title}
                        </span>
                        <span className="block text-[10.5px] text-faint">
                          {complaint.id} · resolved {fromNow(complaint.resolvedAt)}
                        </span>
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 text-[11.5px] font-medium text-mint">
                        Review <ArrowRight className="size-3.5" aria-hidden />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Card>
      ) : null}

      <div>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 className="text-[13px] font-semibold tracking-[0.02em] text-navy">Recent complaints</h3>
          <Link
            to="/dashboard/complaints"
            className="text-[12px] font-medium text-blue-deep hover:underline"
          >
            View all ({total})
          </Link>
        </div>

        {loading && !complaints.length ? (
          <SkeletonCards count={3} />
        ) : recent.length ? (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {recent.map((complaint) => (
              <ComplaintCard
                key={complaint.id}
                complaint={complaint}
                href={`/dashboard/complaints/${complaint.id}`}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Inbox className="size-5" />}
            title="No complaints yet"
            description="When something in your room needs fixing, file it here. You will be able to follow every step."
            action={
              <Link to="/report" className={buttonStyles({ size: 'md' })}>
                <PlusCircle className="size-4" aria-hidden />
                Report an issue
              </Link>
            }
          />
        )}
      </div>

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[13px] font-semibold text-navy">How the loop works</p>
            <p className="mt-0.5 text-[12px] text-muted">
              You are always the last step — nothing closes without you.
            </p>
          </div>
          <Link to="/how-it-works" className="text-[12px] font-medium text-blue-deep hover:underline">
            Read the full process
          </Link>
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-4">
          {['Report', 'Assigned', 'Tracked', 'Confirmed'].map((step, index) => (
            <div key={step} className="rounded-lg border border-line bg-canvas/60 px-3 py-2">
              <span className="font-mono text-[10px] text-faint">0{index + 1}</span>
              <p className="text-[12px] font-semibold text-navy">{step}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Technician                                                          */
/* ------------------------------------------------------------------ */

function JobRow({ complaint }: { complaint: Complaint }) {
  const overdue = complaint.isOverdue;
  return (
    <Link
      to={`/dashboard/complaints/${complaint.id}`}
      className="flex items-center gap-3 rounded-xl border border-line bg-white px-3 py-2.5 transition-colors hover:border-blue/50 hover:bg-canvas"
    >
      <span
        className={cn(
          'flex size-9 shrink-0 flex-col items-center justify-center rounded-lg text-[10px] font-semibold leading-none',
          overdue ? 'bg-rose/10 text-rose' : 'bg-navy/[0.05] text-navy',
        )}
      >
        {complaint.scheduledFor ? formatDate(complaint.scheduledFor).split(' ')[0] : '—'}
        <span className="mt-0.5 text-[8.5px] font-medium uppercase">
          {complaint.scheduledFor ? formatDate(complaint.scheduledFor).split(' ')[1] : 'TBD'}
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[12.5px] font-semibold text-navy">{complaint.title}</span>
        <span className="block truncate text-[10.5px] text-faint">
          {complaint.location} · {complaint.scheduledFor ? formatVisit(complaint.scheduledFor) : 'Not scheduled'}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1">
        <StatusBadge status={complaint.status} dot={false} />
        <span className="text-[10px] text-faint">{PRIORITY_META[complaint.priority].label}</span>
      </span>
    </Link>
  );
}

function TechnicianOverview() {
  const { user } = useAuth();
  const { complaints, loading } = useData();

  const open = complaints.filter((c) => c.open);
  const inProgress = complaints.filter((c) => c.status === 'in_progress');
  const awaitingConfirm = complaints.filter((c) => c.status === 'resolved');
  const completed = complaints.filter((c) => c.status === 'confirmed');
  const todayKey = new Date().toDateString();
  const todaysVisits = complaints
    .filter((c) => c.scheduledFor && new Date(c.scheduledFor).toDateString() === todayKey)
    .filter((c) => ['scheduled', 'in_progress', 'assigned'].includes(c.status));
  const overdue = complaints.filter((c) => c.isOverdue);

  const queue = [...open].sort((a, b) => {
    const order = { urgent: 0, high: 1, medium: 2, low: 3 };
    return order[a.priority] - order[b.priority];
  });

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11px] font-semibold tracking-[0.14em] text-faint uppercase">
          Technician workspace
        </p>
        <h2 className="mt-1 text-[1.45rem] leading-tight font-semibold sm:text-[1.7rem]">
          {greeting()}, {user?.name.split(' ')[0]}
        </h2>
        <p className="mt-1 text-[13px] text-muted">
          {user?.trade} · {open.length} open job{open.length === 1 ? '' : 's'}
          {overdue.length ? ` · ${overdue.length} overdue` : ''}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Today's visits" value={todaysVisits.length} tone="info" icon={<CalendarDays className="size-4" />} />
        <StatCard label="Open jobs" value={open.length} icon={<Wrench className="size-4" />} hint="Assigned and still active" />
        <StatCard label="In progress" value={inProgress.length} tone="warning" icon={<Timer className="size-4" />} />
        <StatCard label="Completed" value={completed.length} tone="success" icon={<CheckCircle2 className="size-4" />} hint="Confirmed by students" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card className="p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[13px] font-semibold text-navy">Today's schedule</p>
              <p className="mt-0.5 text-[11.5px] text-faint">
                {formatDate(new Date().toISOString())} · {todaysVisits.length} visit
                {todaysVisits.length === 1 ? '' : 's'}
              </p>
            </div>
            <CalendarDays className="size-4 text-faint" aria-hidden />
          </div>
          <div className="mt-3 space-y-2">
            {todaysVisits.length ? (
              todaysVisits.map((complaint) => <JobRow key={complaint.id} complaint={complaint} />)
            ) : (
              <EmptyState
                className="py-8"
                title="No visits booked today"
                description="Use the queue to schedule the next visit."
              />
            )}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[13px] font-semibold text-navy">Priority queue</p>
              <p className="mt-0.5 text-[11.5px] text-faint">Urgent and high-priority jobs first</p>
            </div>
            <AlertTriangle className="size-4 text-amber" aria-hidden />
          </div>
          <div className="mt-3 space-y-2">
            {loading && !complaints.length ? (
              <SkeletonCards count={2} />
            ) : queue.length ? (
              queue.slice(0, 4).map((complaint) => <JobRow key={complaint.id} complaint={complaint} />)
            ) : (
              <EmptyState className="py-8" title="Queue is clear" description="No open jobs are assigned to you right now." />
            )}
          </div>
          <Link
            to="/dashboard/jobs"
            className="mt-3 inline-flex items-center gap-1 text-[12px] font-medium text-blue-deep hover:underline"
          >
            Open all jobs <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </Card>
      </div>

      <Card className="p-5">
        <p className="text-[13px] font-semibold text-navy">Waiting on the student</p>
        <p className="mt-0.5 text-[11.5px] text-faint">
          These jobs are resolved but not yet confirmed — no action needed from you.
        </p>
        <div className="mt-3 space-y-2">
          {awaitingConfirm.length ? (
            awaitingConfirm.map((complaint) => <JobRow key={complaint.id} complaint={complaint} />)
          ) : (
            <p className="rounded-lg border border-dashed border-line px-3 py-4 text-center text-[12px] text-faint">
              Nothing pending confirmation.
            </p>
          )}
        </div>
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Warden                                                              */
/* ------------------------------------------------------------------ */

function WardenOverview() {
  const { user } = useAuth();
  const { complaints, analytics, technicians, loading } = useData();

  const byCategory = (Object.keys(CATEGORY_META) as (keyof typeof CATEGORY_META)[])
    .map((key) => ({ label: CATEGORY_META[key].label, value: analytics?.byCategory?.[key] ?? 0 }))
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value);

  const unassigned = complaints.filter((c) =>
    ['submitted', 'under_review', 'reopened'].includes(c.status),
  );
  const recent = complaints.slice(0, 6);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.14em] text-faint uppercase">
            Warden console
          </p>
          <h2 className="mt-1 text-[1.45rem] leading-tight font-semibold sm:text-[1.7rem]">
            {greeting()}, {user?.name.split(' ')[0]}
          </h2>
          <p className="mt-1 text-[13px] text-muted">
            {user?.title} · {unassigned.length} complaint{unassigned.length === 1 ? '' : 's'} waiting for triage
          </p>
        </div>
        <Link to="/dashboard/complaints" className={buttonStyles({ variant: 'secondary', size: 'md' })}>
          Open the queue
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Total" value={analytics?.total ?? complaints.length} icon={<ClipboardList className="size-4" />} />
        <StatCard label="Unassigned" value={analytics?.unassigned ?? unassigned.length} tone="warning" icon={<Inbox className="size-4" />} />
        <StatCard label="Pending" value={analytics?.pending ?? 0} tone="info" icon={<Clock className="size-4" />} />
        <StatCard label="Active jobs" value={analytics?.active ?? 0} icon={<Wrench className="size-4" />} />
        <StatCard label="Resolved" value={analytics?.confirmed ?? 0} tone="success" icon={<CheckCircle2 className="size-4" />} />
        <StatCard label="Overdue" value={analytics?.overdue ?? 0} tone="danger" icon={<AlertTriangle className="size-4" />} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px] font-semibold text-navy">Complaints by category</p>
            <TrendingUp className="size-4 text-faint" aria-hidden />
          </div>
          <BarList items={byCategory} className="mt-3.5" />
        </Card>

        <Card className="p-5">
          <p className="text-[13px] font-semibold text-navy">Status mix</p>
          <StatusMix byStatus={analytics?.byStatus ?? {}} className="mt-3.5" />
        </Card>

        <Card className="p-5">
          <p className="text-[13px] font-semibold text-navy">Performance</p>
          <p className="mt-0.5 text-[11px] text-faint">Derived from confirmed outcomes only</p>
          <div className="mt-3 space-y-2">
            <MetricBlock
              label="Avg. resolution time"
              value={analytics?.avgResolutionHours ?? null}
              suffix={analytics?.avgResolutionHours ? 'hrs' : undefined}
              hint="From submission to technician resolution"
            />
            <MetricBlock
              label="First-time fix rate"
              value={analytics?.firstTimeFixRate ?? null}
              suffix={analytics?.firstTimeFixRate != null ? '%' : undefined}
              hint="Closed without ever being reopened"
            />
            <MetricBlock
              label="Average rating"
              value={analytics?.avgRating ?? null}
              suffix={analytics?.avgRating != null ? '/ 5' : undefined}
              hint={`${analytics?.confirmed ?? 0} confirmed complaints`}
            />
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card className="p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[13px] font-semibold text-navy">Needs triage</p>
            <Link to="/dashboard/complaints" className="text-[11.5px] font-medium text-blue-deep hover:underline">
              View all
            </Link>
          </div>
          <div className="mt-3 space-y-2">
            {loading && !complaints.length ? (
              <SkeletonCards count={3} />
            ) : unassigned.length ? (
              unassigned.slice(0, 4).map((complaint) => (
                <Link
                  key={complaint.id}
                  to={`/dashboard/complaints/${complaint.id}`}
                  className="flex items-center gap-3 rounded-xl border border-line bg-white px-3 py-2.5 transition-colors hover:border-blue/50 hover:bg-canvas"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-canvas text-muted">
                    <CategoryIcon category={complaint.category} className="size-3.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] font-semibold text-navy">
                      {complaint.title}
                    </span>
                    <span className="block truncate text-[10.5px] text-faint">
                      {complaint.id} · {complaint.location} · {fromNow(complaint.createdAt)}
                    </span>
                  </span>
                  <Badge tone={PRIORITY_META[complaint.priority].tone}>
                    {PRIORITY_META[complaint.priority].label}
                  </Badge>
                  <ArrowRight className="size-3.5 shrink-0 text-faint" aria-hidden />
                </Link>
              ))
            ) : (
              <EmptyState className="py-8" title="Queue is clear" description="Every complaint has an owner." />
            )}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px] font-semibold text-navy">Technician workload</p>
            <Users className="size-4 text-faint" aria-hidden />
          </div>
          <ul className="mt-3 space-y-3">
            {technicians.length ? (
              technicians.map((tech) => (
                <li key={tech.id} className="flex items-center gap-2.5">
                  <Avatar name={tech.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate text-[12px] font-semibold text-navy">{tech.name}</p>
                      <p className="shrink-0 text-[10.5px] text-faint">{tech.activeJobs} open</p>
                    </div>
                    <ProgressBar
                      value={tech.activeJobs}
                      total={Math.max(4, ...technicians.map((t) => t.activeJobs))}
                      tone={tech.workload === 'high' ? 'amber' : 'blue'}
                      className="mt-1.5"
                    />
                    <p className="mt-1 text-[10px] text-faint">
                      {tech.trade} · {tech.completedJobs} completed
                    </p>
                  </div>
                </li>
              ))
            ) : (
              <li className="py-4 text-center text-[12px] text-faint">Loading technicians…</li>
            )}
          </ul>
          <Link
            to="/dashboard/technicians"
            className="mt-3 inline-flex items-center gap-1 text-[12px] font-medium text-blue-deep hover:underline"
          >
            Manage team <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </Card>
      </div>

      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="text-[13px] font-semibold text-navy">Latest complaints</p>
          <Link to="/dashboard/complaints" className="text-[11.5px] font-medium text-blue-deep hover:underline">
            Open the full table
          </Link>
        </div>
        {recent.length ? (
          <ComplaintTable complaints={recent} hrefFor={(id) => `/dashboard/complaints/${id}`} />
        ) : (
          <EmptyState className="py-8" title="No complaints yet" description="New complaints will appear here." />
        )}
      </Card>

      <p className="text-[11px] text-faint">
        Metrics computed {analytics?.generatedAt ? fromNow(analytics.generatedAt) : '—'} ·{' '}
        {Object.entries(analytics?.byStatus ?? {})
          .map(([status, count]) => `${STATUS_META[status as Status]?.short ?? status} ${count}`)
          .join(' · ')}
      </p>
    </div>
  );
}

export default function Overview() {
  const { user } = useAuth();
  if (!user) return null;
  if (user.role === 'warden') return <WardenOverview />;
  if (user.role === 'technician') return <TechnicianOverview />;
  return <StudentOverview />;
}
