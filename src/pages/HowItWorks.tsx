import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  CheckCircle2,
  CircleSlash,
  Clock,
  FileText,
  HelpCircle,
  PauseCircle,
  RotateCcw,
  Search,
  ShieldAlert,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { Badge, Card, buttonStyles } from '../components/ui/primitives';
import { Reveal } from '../components/ui/motion';
import { cn } from '../lib/cn';

const STAGES = [
  {
    n: '01',
    icon: FileText,
    title: 'Complaint submitted',
    owner: 'Student',
    tone: 'neutral' as const,
    body: 'The student picks a category, block and room, describes the fault, sets availability and can attach photographs. Priority sets a response target, not a promised date.',
    sees: 'A complaint ID, an immediate confirmation and a first timeline entry.',
  },
  {
    n: '02',
    icon: Search,
    title: 'Warden triage',
    owner: 'Warden',
    tone: 'info' as const,
    body: 'Every new complaint lands in one queue with priority, block and category visible. The warden verifies it is not a duplicate and decides which trade should own it.',
    sees: '“Under review”, then the assigned technician’s name and trade.',
  },
  {
    n: '03',
    icon: UserCheck,
    title: 'Technician assigned',
    owner: 'Warden',
    tone: 'info' as const,
    body: 'Assignment considers workload and trade. The job appears in that technician’s queue immediately — no separate message or phone call needed.',
    sees: 'Who is coming, and that the technician has accepted the job.',
  },
  {
    n: '04',
    icon: CalendarClock,
    title: 'Visit scheduled',
    owner: 'Technician',
    tone: 'progress' as const,
    body: 'The technician proposes a date, time and on-site duration. That produces an expected completion window — the only source of an ETA in the product.',
    sees: 'The agreed visit window and an expected completion time.',
  },
  {
    n: '05',
    icon: Wrench,
    title: 'Work in progress',
    owner: 'Technician',
    tone: 'progress' as const,
    body: 'Starting the job is an explicit action, and progress notes keep the student informed while work is happening. Delays are recorded as delays, not silence.',
    sees: '“In progress”, plus every note the technician adds.',
  },
  {
    n: '06',
    icon: BadgeCheck,
    title: 'Resolved with proof',
    owner: 'Technician',
    tone: 'success' as const,
    body: 'Marking a job resolved requires a written account of the work and at least one completion photo. The complaint waits for the student, not the other way around.',
    sees: 'The completion note, the proof photos, and a prompt to confirm.',
  },
  {
    n: '07',
    icon: CheckCircle2,
    title: 'Student confirms',
    owner: 'Student',
    tone: 'closed' as const,
    body: 'The student confirms with a satisfaction rating and optional feedback. A job is only counted as a first-time fix if it was confirmed without ever being reopened.',
    sees: '“Closed”, with the full history kept for reference.',
  },
];

const EXCEPTIONS = [
  {
    icon: HelpCircle,
    title: 'Awaiting information',
    body: 'The team needs a detail or a decision from the student — access, a preference, a clarification. The complaint pauses in that state until it is answered.',
  },
  {
    icon: PauseCircle,
    title: 'On hold',
    body: 'Work cannot continue: a part is out of stock, a vendor is needed. The reason is recorded and visible, along with who paused it.',
  },
  {
    icon: RotateCcw,
    title: 'Reopened',
    body: 'The student reports the problem persists. The complaint returns to the queue with the reason attached, and the first-time-fix metric absorbs the miss.',
  },
  {
    icon: CircleSlash,
    title: 'Cancelled',
    body: 'Withdrawn by the student or closed as a duplicate by the warden. The audit trail stays, so the record is never silently deleted.',
  },
];

export default function HowItWorks() {
  return (
    <div className="relative">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[380px] grid-glow"
      />

      <section className="container-page pt-12 pb-10 sm:pt-16">
        <Reveal>
          <p className="eyebrow">How it works</p>
          <h1 className="mt-2.5 max-w-3xl text-[2.1rem] leading-[1.08] font-semibold tracking-[-0.03em] sm:text-[2.8rem]">
            From a leaking tap to a{' '}
            <span className="font-serif font-normal text-blue-deep italic">confirmed</span> fix
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">
            Seven stages, three roles, one shared record. Every stage below is a real state in the
            system with its own timestamp and owner.
          </p>
        </Reveal>
      </section>

      <section className="container-page pb-16">
        <ol className="relative">
          <span
            aria-hidden
            className="absolute top-3 bottom-8 left-[21px] hidden w-px bg-line sm:block"
          />
          {STAGES.map((stage, index) => (
            <Reveal key={stage.n} delay={Math.min(index * 0.04, 0.24)}>
              <li className="relative grid gap-3 border-b border-line/70 py-5 last:border-b-0 sm:grid-cols-[44px_minmax(0,1fr)_150px] sm:gap-6">
                <div className="flex items-center gap-3 sm:block">
                  <span className="relative z-10 flex size-11 items-center justify-center rounded-full border border-line bg-white text-navy shadow-[0_2px_8px_rgba(20,36,61,0.05)]">
                    <stage.icon className="size-4" aria-hidden />
                  </span>
                  <span className="font-mono text-[11px] text-faint sm:hidden">Step {stage.n}</span>
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-[15px] font-semibold text-navy">{stage.title}</h2>
                    <Badge tone={stage.tone}>{stage.owner}</Badge>
                  </div>
                  <p className="mt-1.5 max-w-2xl text-[13.5px] leading-relaxed text-muted">
                    {stage.body}
                  </p>
                  <p className="mt-2 flex items-start gap-1.5 text-[12.5px] text-ink/80">
                    <span className="mt-[3px] inline-block size-1.5 shrink-0 rounded-full bg-blue" aria-hidden />
                    <span>
                      <span className="font-medium text-navy">Student sees: </span>
                      {stage.sees}
                    </span>
                  </p>
                </div>

                <div className="hidden sm:block sm:pt-0.5 sm:text-right">
                  <p className="font-mono text-[11px] tracking-widest text-faint">{stage.n}</p>
                </div>
              </li>
            </Reveal>
          ))}
        </ol>
      </section>

      <section className="border-y border-line/70 bg-white/50">
        <div className="container-page py-14 sm:py-16">
          <Reveal>
            <p className="eyebrow">When things go wrong</p>
            <h2 className="mt-2 text-[1.6rem] leading-tight font-semibold sm:text-[1.95rem]">
              Exceptions are states, not dead ends
            </h2>
            <p className="mt-3 max-w-2xl text-[14px] leading-relaxed text-muted">
              Real maintenance work stalls. The platform models that instead of pretending every
              job flows smoothly — each stall is visible, attributed and actionable.
            </p>
          </Reveal>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {EXCEPTIONS.map((item, index) => (
              <Reveal key={item.title} delay={index * 0.05}>
                <Card className="h-full p-4.5">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-amber/10 text-amber">
                    <item.icon className="size-4" aria-hidden />
                  </span>
                  <h3 className="mt-3 text-[13.5px] font-semibold text-navy">{item.title}</h3>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{item.body}</p>
                </Card>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-14 sm:py-16">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-14">
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-full border border-rose/25 bg-rose/[0.06] px-3 py-1 text-[11.5px] font-medium text-rose">
              <ShieldAlert className="size-3.5" aria-hidden />
              Guardrails
            </span>
            <h2 className="mt-3 text-[1.6rem] leading-tight font-semibold sm:text-[1.95rem]">
              Things this system refuses to do
            </h2>
            <p className="mt-3 text-[14px] leading-relaxed text-muted">
              A tracking product is only trustworthy if it can say &ldquo;we don&apos;t know
              yet&rdquo;. These constraints are enforced in the API, not just the interface.
            </p>
          </Reveal>

          <div className="space-y-3">
            {[
              {
                title: 'Invent a resolution estimate',
                body: 'No expected completion date exists until a technician schedules the visit. Until then the interface says “Awaiting scheduling”.',
              },
              {
                title: 'Close a job from the technician side',
                body: 'Technicians can mark work resolved, but the confirmed state requires the student who filed the complaint.',
              },
              {
                title: 'Let a resolved job skip proof',
                body: 'The resolve endpoint rejects a request without a note and at least one uploaded image.',
              },
              {
                title: 'Hide a pause in chat history',
                body: 'On-hold and awaiting-information transitions are permanent timeline entries with the reason attached.',
              },
            ].map((item, index) => (
              <Reveal key={item.title} delay={index * 0.04}>
                <div className="flex gap-3 rounded-xl border border-line bg-white p-4">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-rose/10 text-rose">
                    <CircleSlash className="size-3.5" aria-hidden />
                  </span>
                  <div>
                    <p className="text-[13px] font-semibold text-navy">{item.title}</p>
                    <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">{item.body}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page pb-16">
        <Reveal>
          <div className="flex flex-col items-start justify-between gap-5 rounded-2xl border border-line bg-white p-6 shadow-card sm:flex-row sm:items-center sm:p-8">
            <div className="flex items-start gap-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-navy text-white">
                <Clock className="size-4" aria-hidden />
              </span>
              <div>
                <h2 className="text-[16px] font-semibold text-navy">See it with real records</h2>
                <p className="mt-1 max-w-lg text-[13px] leading-relaxed text-muted">
                  The demo database ships with complaints at every stage — including an overdue
                  visit and a reopened repair, so the edge cases are inspectable.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2.5">
              <Link to="/track" className={buttonStyles({ variant: 'secondary', size: 'md' })}>
                Track a complaint
              </Link>
              <Link to="/login" className={cn(buttonStyles({ size: 'md' }))}>
                Open a demo
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
