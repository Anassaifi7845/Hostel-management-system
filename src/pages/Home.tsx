import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  Camera,
  Check,
  ClipboardCheck,
  Gauge,
  Lock,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Timer,
  UserCheck,
  Users,
  Wrench,
} from 'lucide-react';
import { Badge, Card } from '../components/ui/primitives';
import { buttonStyles } from '../components/ui/primitives';
import { StatusBadge } from '../components/complaint/status-pills';
import { ComplaintTimeline } from '../components/complaint/Timeline';
import { Reveal } from '../components/ui/motion';
import { demoComplaint } from '../lib/demo';
import { cn } from '../lib/cn';

const STEPS = [
  {
    icon: ClipboardCheck,
    title: 'Report',
    lead: 'Submit the issue in under two minutes',
    body: 'Choose a category, describe the fault, attach a photo and set when you are available. A complaint ID is issued immediately.',
  },
  {
    icon: UserCheck,
    title: 'Assignment',
    lead: 'The warden routes it to the right trade',
    body: 'Priority, block and technician workload are visible in one queue, so the right person owns the job instead of it sitting unread.',
  },
  {
    icon: MessageSquare,
    title: 'Progress',
    lead: 'Every change is timestamped',
    body: 'Visit scheduled, work started, delayed, on hold — each update carries a name, a role and a reason.',
  },
  {
    icon: BadgeCheck,
    title: 'Resolution',
    lead: 'Proof, then your confirmation',
    body: 'The technician uploads completion photos. Only the student can confirm closure — or reopen it if the problem persists.',
  },
];

const PREVIEW_STAGES = [
  { label: 'Submitted', time: 'Oct 10, 10:30 AM', state: 'done' as const },
  { label: 'Assigned', time: 'Oct 12, 11:32 AM', state: 'done' as const },
  { label: 'Scheduled', time: 'Oct 13, 09:15 AM', state: 'done' as const },
  { label: 'In progress', time: 'Oct 14, 09:00 AM', state: 'current' as const },
  { label: 'Resolved', time: '—', state: 'todo' as const },
  { label: 'Confirmed', time: '—', state: 'todo' as const },
];

function HeroPreview() {
  return (
    <div className="relative">
      <div className="surface p-5 shadow-lift sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <span className="font-mono text-[11px] tracking-tight text-faint">HC-2026-0004</span>
          <StatusBadge status="in_progress" />
        </div>

        <h2 className="mt-2.5 text-[15px] leading-snug font-semibold text-navy">
          Wi-Fi keeps dropping every evening in Block C corridor
        </h2>
        <p className="mt-1.5 flex items-center gap-1.5 text-[11.5px] text-muted">
          <MapPin className="size-3 text-faint" aria-hidden />
          C Block · Room 210
          <span aria-hidden className="text-line">|</span>
          Internet
        </p>

        <ol className="mt-4 space-y-3.5">
          {PREVIEW_STAGES.map((stage, index) => (
            <li key={stage.label} className="relative flex gap-3">
              {index < PREVIEW_STAGES.length - 1 ? (
                <span
                  className={cn(
                    'absolute top-4 left-[7px] h-[calc(100%+2px)] w-px',
                    stage.state === 'done' ? 'bg-mint/50' : 'bg-line',
                  )}
                  aria-hidden
                />
              ) : null}
              <span
                className={cn(
                  'relative z-10 mt-0.5 flex size-3.5 shrink-0 items-center justify-center rounded-full border',
                  stage.state === 'done' && 'border-mint bg-mint text-white',
                  stage.state === 'current' && 'border-navy bg-white',
                  stage.state === 'todo' && 'border-line bg-white',
                )}
              >
                {stage.state === 'done' ? <Check className="size-2" aria-hidden /> : null}
                {stage.state === 'current' ? (
                  <span className="size-1.5 rounded-full bg-navy" aria-hidden />
                ) : null}
              </span>
              <div className="flex min-w-0 flex-1 items-baseline justify-between gap-2">
                <span
                  className={cn(
                    'text-[12px] font-medium',
                    stage.state === 'todo' ? 'text-faint' : 'text-ink',
                  )}
                >
                  {stage.label}
                </span>
                <span className="text-[10.5px] tabular-nums text-faint">{stage.time}</span>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-line bg-canvas/80 px-3 py-2.5">
          <div>
            <p className="text-[9.5px] font-semibold tracking-[0.12em] text-faint uppercase">
              Expected completion
            </p>
            <p className="mt-0.5 text-[12px] font-semibold text-navy">Today, 4:00 PM</p>
          </div>
          <div className="text-right">
            <p className="text-[9.5px] font-semibold tracking-[0.12em] text-faint uppercase">
              Technician
            </p>
            <p className="mt-0.5 text-[12px] font-semibold text-navy">Sunita Devi</p>
          </div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="flex items-center gap-2.5 rounded-xl border border-line bg-white/80 px-3 py-2.5 backdrop-blur">
          <span className="flex size-7 items-center justify-center rounded-lg bg-blue/12 text-blue-deep">
            <Camera className="size-3.5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[11.5px] font-semibold text-navy">Photo proof</p>
            <p className="truncate text-[10px] text-faint">Required to resolve</p>
          </div>
        </div>
        <div className="flex items-center gap-2.5 rounded-xl border border-line bg-white/80 px-3 py-2.5 backdrop-blur">
          <span className="flex size-7 items-center justify-center rounded-lg bg-mint/12 text-mint">
            <Lock className="size-3.5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[11.5px] font-semibold text-navy">You close it</p>
            <p className="truncate text-[10px] text-faint">Not the technician</p>
          </div>
        </div>
      </div>

      <p className="mt-2.5 text-center text-[10px] text-faint">
        Illustrative view of a live complaint
      </p>
    </div>
  );
}

export default function Home() {
  return (
    <div className="relative">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[560px] grid-glow"
      />

      {/* ---------------------------------------------------------- Hero */}
      <section className="relative">
        <div className="container-page grid items-center gap-12 pt-12 pb-16 sm:pt-16 lg:grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)] lg:gap-16 lg:pt-20 lg:pb-24">
          <div>
            <Reveal y={10}>
              <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white/70 py-1 pr-3 pl-1 text-[11.5px] font-medium text-muted backdrop-blur">
                <span className="rounded-full bg-navy px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white uppercase">
                  P02
                </span>
                Closing the loop on hostel maintenance
              </span>
            </Reveal>

            <Reveal y={14} delay={0.05}>
              <h1 className="mt-5 text-[2.4rem] leading-[1.04] font-semibold tracking-[-0.035em] text-navy sm:text-[3.2rem] lg:text-[3.5rem]">
                Your hostel. Your voice.{' '}
                <span className="font-serif font-normal text-blue-deep italic">
                  Your resolution.
                </span>
              </h1>
            </Reveal>

            <Reveal y={14} delay={0.1}>
              <p className="mt-5 max-w-[34rem] text-[15px] leading-relaxed text-muted sm:text-[16px]">
                Report maintenance issues, track every update, and stay informed until your
                complaint is resolved. No more filing a complaint and hearing nothing back.
              </p>
            </Reveal>

            <Reveal y={14} delay={0.15}>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link to="/report" className={buttonStyles({ size: 'lg' })}>
                  Report an issue
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
                <Link
                  to="/track"
                  className={buttonStyles({ variant: 'secondary', size: 'lg' })}
                >
                  Track a complaint
                </Link>
              </div>
            </Reveal>

            <Reveal y={12} delay={0.2}>
              <ul className="mt-8 grid gap-2.5 text-[12.5px] text-muted sm:grid-cols-3 sm:gap-4">
                {[
                  'Every update timestamped',
                  'Photo proof before closure',
                  'You confirm the fix',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-mint/12 text-mint">
                      <Check className="size-2.5" aria-hidden />
                    </span>
                    <span className="leading-snug">{item}</span>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>

          <Reveal y={20} delay={0.12} className="lg:justify-self-end lg:pl-4">
            <HeroPreview />
          </Reveal>
        </div>
      </section>

      {/* ---------------------------------------------------- How it works */}
      <section id="how-it-works" className="border-y border-line/70 bg-white/50">
        <div className="container-page py-16 sm:py-20 lg:py-24">
          <Reveal>
            <div className="max-w-2xl">
              <p className="eyebrow">The loop</p>
              <h2 className="mt-2 text-[1.8rem] leading-tight font-semibold sm:text-[2.15rem]">
                Four steps, one visible thread
              </h2>
              <p className="mt-3 text-[14.5px] leading-relaxed text-muted">
                Most hostel complaint systems stop at &ldquo;submitted&rdquo;. This one follows the
                work until a student signs it off.
              </p>
            </div>
          </Reveal>

          <div className="relative mt-10">
            <div
              aria-hidden
              className="absolute top-[22px] right-6 left-6 hidden h-px bg-gradient-to-r from-line via-blue/45 to-line lg:block"
            />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
              {STEPS.map((step, index) => (
                <Reveal key={step.title} delay={index * 0.06}>
                  <div className="relative pt-14">
                    <span className="absolute top-0 left-0 flex size-11 items-center justify-center rounded-full border border-line bg-white text-[13px] font-semibold text-navy shadow-[0_2px_8px_rgba(20,36,61,0.06)]">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <Card className="h-full p-4.5">
                      <step.icon className="size-4 text-blue-deep" aria-hidden />
                      <h3 className="mt-2 text-[13.5px] font-semibold text-navy">{step.title}</h3>
                      <p className="mt-1 text-[12.5px] leading-snug font-medium text-ink">
                        {step.lead}
                      </p>
                      <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{step.body}</p>
                    </Card>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------- Timeline */}
      <section className="container-page py-16 sm:py-20 lg:py-24">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:items-start lg:gap-16">
          <Reveal>
            <p className="eyebrow">The timeline</p>
            <h2 className="mt-2 text-[1.8rem] leading-tight font-semibold sm:text-[2.15rem]">
              The timeline is the product
            </h2>
            <p className="mt-3 text-[14.5px] leading-relaxed text-muted">
              A student should understand the exact state of a repair within seconds — without
              calling the warden office or asking a friend to check.
            </p>

            <ul className="mt-7 space-y-4">
              {[
                {
                  icon: Timer,
                  title: 'Seven stages, always visible',
                  body: 'Submitted → Under review → Assigned → Scheduled → In progress → Resolved → Confirmed.',
                },
                {
                  icon: Gauge,
                  title: 'Exceptions shown in place',
                  body: 'Awaiting information, on hold, reopened and cancelled appear with the reason, not hidden in a chat.',
                },
                {
                  icon: ShieldCheck,
                  title: 'No invented deadlines',
                  body: 'If a visit has not been scheduled, the screen says “Awaiting scheduling”. We never fabricate an ETA.',
                },
              ].map((item) => (
                <li key={item.title} className="flex gap-3">
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-line bg-white text-blue-deep">
                    <item.icon className="size-4" aria-hidden />
                  </span>
                  <div>
                    <p className="text-[13px] font-semibold text-navy">{item.title}</p>
                    <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">{item.body}</p>
                  </div>
                </li>
              ))}
            </ul>

            <Link
              to="/track"
              className={cn(buttonStyles({ variant: 'secondary', size: 'md' }), 'mt-7')}
            >
              Open the live tracker
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="surface p-5 shadow-lift sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-line/80 pb-3.5">
                <div className="min-w-0">
                  <p className="font-mono text-[11px] text-faint">{demoComplaint.id}</p>
                  <p className="mt-0.5 truncate text-[13px] font-semibold text-navy">
                    {demoComplaint.title}
                  </p>
                </div>
                <StatusBadge status={demoComplaint.status} />
              </div>
              <ComplaintTimeline complaint={demoComplaint} />
            </div>
          </Reveal>
        </div>
      </section>

      {/* ----------------------------------------------------------- Roles */}
      <section className="border-y border-line/70 bg-white/50">
        <div className="container-page py-16 sm:py-20 lg:py-24">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <p className="eyebrow">Three roles</p>
                <h2 className="mt-2 text-[1.8rem] leading-tight font-semibold sm:text-[2.15rem]">
                  One platform, three working views
                </h2>
                <p className="mt-3 text-[14.5px] leading-relaxed text-muted">
                  Students, technicians and wardens each get an interface built for the decisions
                  they actually make.
                </p>
              </div>
              <Link
                to="/login"
                className="text-[13px] font-medium text-blue-deep underline decoration-blue/40 underline-offset-4 hover:decoration-blue-deep"
              >
                Explore the demo accounts
              </Link>
            </div>
          </Reveal>

          <div className="mt-9 grid gap-4 md:grid-cols-3 lg:gap-5">
            {[
              {
                icon: Users,
                role: 'Student',
                title: 'Know exactly where it stands',
                points: [
                  'File a complaint with photos',
                  'Watch the live status timeline',
                  'Confirm closure or reopen',
                ],
                href: '/login',
              },
              {
                icon: Wrench,
                role: 'Technician',
                title: 'A job list that fits the day',
                points: [
                  "Today's visits and priorities",
                  'Accept, schedule, reschedule',
                  'Upload proof and mark resolved',
                ],
                href: '/login',
              },
              {
                icon: ClipboardCheck,
                role: 'Warden',
                title: 'See the whole maintenance picture',
                points: [
                  'Triage and assign by trade',
                  'Workload and overdue visibility',
                  'Resolution and fix-rate metrics',
                ],
                href: '/login',
              },
            ].map((card, index) => (
              <Reveal key={card.role} delay={index * 0.06}>
                <Card interactive className="flex h-full flex-col p-5">
                  <div className="flex items-center justify-between">
                    <span className="flex size-9 items-center justify-center rounded-xl bg-navy/[0.055] text-navy">
                      <card.icon className="size-4" aria-hidden />
                    </span>
                    <Badge tone="neutral">{card.role}</Badge>
                  </div>
                  <h3 className="mt-3.5 text-[14.5px] font-semibold text-navy">{card.title}</h3>
                  <ul className="mt-3 flex-1 space-y-2">
                    {card.points.map((point) => (
                      <li key={point} className="flex items-start gap-2 text-[12.5px] text-muted">
                        <Check className="mt-0.5 size-3 shrink-0 text-mint" aria-hidden />
                        <span className="leading-snug">{point}</span>
                      </li>
                    ))}
                  </ul>
                  <Link
                    to={card.href}
                    className="mt-4 inline-flex items-center gap-1 text-[12.5px] font-medium text-blue-deep hover:gap-2"
                  >
                    Sign in as {card.role.toLowerCase()}
                    <ArrowRight className="size-3.5" aria-hidden />
                  </Link>
                </Card>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------ Principles */}
      <section className="bg-navy text-white">
        <div className="container-page py-16 sm:py-20 lg:py-24">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16">
            <Reveal>
              <p className="text-[11px] font-semibold tracking-[0.18em] text-cyan/80 uppercase">
                Why it works
              </p>
              <h2 className="mt-2 text-[1.8rem] leading-tight font-semibold text-white sm:text-[2.15rem]">
                Transparency, by construction
              </h2>
              <p className="mt-3 max-w-md text-[14.5px] leading-relaxed text-white/65">
                The rules of the loop are enforced by the product, not by goodwill. That is what
                turns &ldquo;we will look into it&rdquo; into something a student can verify.
              </p>
            </Reveal>

            <div className="grid gap-4 sm:grid-cols-2">
              {[
                {
                  icon: Lock,
                  title: 'Students close the loop',
                  body: 'A job can be marked resolved by a technician, but only the student can confirm it. Reopening is one tap with a reason.',
                },
                {
                  icon: CalendarClock,
                  title: 'Every update is attributable',
                  body: 'Each timeline entry records who did it, in what role, when — technicians, wardens and students alike.',
                },
                {
                  icon: Camera,
                  title: 'Proof precedes closure',
                  body: 'Resolving a job requires at least one completion photo and a note describing the work.',
                },
                {
                  icon: Gauge,
                  title: 'Metrics from real records',
                  body: 'Average resolution time and first-time-fix rate are computed from confirmed outcomes, not estimates.',
                },
              ].map((item, index) => (
                <Reveal key={item.title} delay={index * 0.05}>
                  <div className="h-full rounded-2xl border border-white/12 bg-white/[0.045] p-4.5">
                    <item.icon className="size-4 text-cyan" aria-hidden />
                    <h3 className="mt-2.5 text-[13.5px] font-semibold text-white">{item.title}</h3>
                    <p className="mt-1.5 text-[12.5px] leading-relaxed text-white/60">{item.body}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- CTA */}
      <section className="container-page py-16 sm:py-20">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl border border-line bg-white px-6 py-10 shadow-card sm:px-10 sm:py-12">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_120%_at_100%_0%,rgba(141,221,235,0.22),transparent_60%),radial-gradient(60%_100%_at_0%_100%,rgba(108,159,234,0.16),transparent_60%)]"
            />
            <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-xl">
                <h2 className="text-[1.55rem] leading-tight font-semibold sm:text-[1.9rem]">
                  A leaking tap should not need three follow-ups.
                </h2>
                <p className="mt-2.5 text-[14px] leading-relaxed text-muted">
                  File it once. Watch it move. Confirm it is fixed. That is the whole idea.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link to="/report" className={buttonStyles({ size: 'lg' })}>
                  Report an issue
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
                <Link to="/login" className={buttonStyles({ variant: 'secondary', size: 'lg' })}>
                  Try the demo
                </Link>
              </div>
            </div>
            <p className="relative mt-7 text-[11px] text-faint">
              Demo prototype · all records are fictional and stored locally in your workspace.
            </p>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
