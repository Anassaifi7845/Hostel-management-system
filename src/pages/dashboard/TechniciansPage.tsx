import { Link } from 'react-router-dom';
import { ArrowRight, Mail, Phone, UserCog, Wrench } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { fromNow } from '../../lib/format';
import { Avatar, Badge, Card, buttonStyles } from '../../components/ui/primitives';
import { EmptyState, ProgressBar, SkeletonCards } from '../../components/ui/feedback';
import { StatusBadge } from '../../components/complaint/status-pills';

export default function TechniciansPage() {
  const { technicians, complaints, loading } = useData();
  const maxLoad = Math.max(4, ...technicians.map((tech) => tech.activeJobs));

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-[1.25rem] leading-tight font-semibold text-navy">Maintenance team</h2>
        <p className="mt-1 text-[12.5px] text-muted">
          Workload is derived from open jobs. Assignment happens from any complaint.
        </p>
      </div>

      {loading && !technicians.length ? (
        <SkeletonCards count={3} />
      ) : technicians.length === 0 ? (
        <EmptyState
          icon={<UserCog className="size-5" />}
          title="No technicians on record"
          description="Technician accounts are seeded with the demo database."
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {technicians.map((tech) => {
            const jobs = complaints
              .filter((c) => c.assignedTechnicianId === tech.id && c.open)
              .slice(0, 3);
            return (
              <Card key={tech.id} className="flex h-full flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={tech.name} />
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-semibold text-navy">{tech.name}</p>
                      <p className="truncate text-[11px] text-faint">{tech.trade}</p>
                    </div>
                  </div>
                  <Badge
                    tone={
                      tech.workload === 'high'
                        ? 'danger'
                        : tech.workload === 'balanced'
                          ? 'warning'
                          : 'success'
                    }
                  >
                    {tech.workload} load
                  </Badge>
                </div>

                <div className="mt-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-[11px] font-medium text-muted">
                      {tech.activeJobs} open job{tech.activeJobs === 1 ? '' : 's'}
                    </p>
                    <p className="text-[10.5px] text-faint">{tech.completedJobs} completed</p>
                  </div>
                  <ProgressBar
                    value={tech.activeJobs}
                    total={maxLoad}
                    tone={tech.workload === 'high' ? 'amber' : 'blue'}
                    className="mt-1.5"
                  />
                  {tech.urgentJobs > 0 ? (
                    <p className="mt-1.5 text-[10.5px] text-amber">
                      {tech.urgentJobs} high or urgent job{tech.urgentJobs === 1 ? '' : 's'}
                    </p>
                  ) : null}
                </div>

                <div className="mt-3.5 space-y-1.5 border-t border-line pt-3.5">
                  <p className="text-[10px] font-semibold tracking-[0.12em] text-faint uppercase">
                    Current jobs
                  </p>
                  {jobs.length ? (
                    jobs.map((job) => (
                      <Link
                        key={job.id}
                        to={`/dashboard/complaints/${job.id}`}
                        className="flex items-center justify-between gap-2 rounded-lg px-1 py-1 transition-colors hover:bg-canvas"
                      >
                        <span className="min-w-0 flex-1 truncate text-[11.5px] text-ink">
                          {job.title}
                        </span>
                        <StatusBadge status={job.status} dot={false} />
                      </Link>
                    ))
                  ) : (
                    <p className="text-[11.5px] text-faint">No active jobs assigned.</p>
                  )}
                </div>

                <div className="mt-auto pt-3.5">
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10.5px] text-faint">
                    <span className="inline-flex items-center gap-1">
                      <Phone className="size-3" aria-hidden />
                      {tech.phone ?? '—'}
                    </span>
                    <span className="inline-flex items-center gap-1 truncate">
                      <Mail className="size-3" aria-hidden />
                      {tech.email}
                    </span>
                  </div>
                  <Link
                    to="/dashboard/complaints"
                    className="mt-2.5 inline-flex items-center gap-1 text-[11.5px] font-medium text-blue-deep hover:underline"
                  >
                    Assign from the queue <ArrowRight className="size-3" aria-hidden />
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-navy/[0.05] text-navy">
            <Wrench className="size-4" aria-hidden />
          </span>
          <div>
            <p className="text-[12.5px] font-semibold text-navy">Assignment guidance</p>
            <p className="text-[11.5px] text-muted">
              Prefer the technician with the lightest load in the right trade. Every assignment is
              logged.
            </p>
          </div>
        </div>
        <Link to="/dashboard/complaints" className={buttonStyles({ variant: 'secondary', size: 'sm' })}>
          Go to complaints
        </Link>
      </Card>

      {technicians.length ? (
        <p className="text-[11px] text-faint">
          Last synced {fromNow(new Date().toISOString())} · demo roster
        </p>
      ) : null}
    </div>
  );
}
