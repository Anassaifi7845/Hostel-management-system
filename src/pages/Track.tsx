import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  Camera,
  Clock,
  MapPin,
  Search,
  ShieldCheck,
  Timer,
  UserRound,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api, ApiError } from '../lib/api';
import { CATEGORY_META, PRIORITY_META } from '../lib/catalog';
import { formatDateTime, fromNow } from '../lib/format';
import type { TrackedComplaint } from '../lib/types';
import { Badge, Card, buttonStyles } from '../components/ui/primitives';
import { Input } from '../components/ui/form';
import { CategoryBadge, PriorityBadge, StatusBadge } from '../components/complaint/status-pills';
import { ComplaintTimeline } from '../components/complaint/Timeline';
import { Skeleton } from '../components/ui/feedback';
import { Reveal } from '../components/ui/motion';
import { StarRating } from '../components/ui/form';
import { cn } from '../lib/cn';

type LookupState = 'idle' | 'loading' | 'found' | 'notfound' | 'error';

export default function Track() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [query, setQuery] = useState(id ?? '');
  const [samples, setSamples] = useState<string[]>([]);
  const [state, setState] = useState<LookupState>(id ? 'loading' : 'idle');
  const [result, setResult] = useState<TrackedComplaint | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [inputError, setInputError] = useState('');

  useEffect(() => {
    api
      .trackSamples()
      .then((res) => setSamples(res.ids))
      .catch(() => setSamples([]));
  }, []);

  const lookup = useCallback(async (complaintId: string) => {
    setState('loading');
    setErrorMessage('');
    try {
      const res = await api.track(complaintId);
      setResult(res.complaint);
      setState('found');
    } catch (err) {
      setResult(null);
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
        setState(err.status === 404 ? 'notfound' : 'error');
      } else {
        setErrorMessage('Something went wrong while looking up that complaint.');
        setState('error');
      }
    }
  }, []);

  useEffect(() => {
    if (id) {
      setQuery(id);
      void lookup(id);
    }
  }, [id, lookup]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = query.trim().toUpperCase();
    if (!trimmed) {
      setInputError('Enter your complaint ID to continue.');
      return;
    }
    setInputError('');
    if (trimmed === id) void lookup(trimmed);
    else navigate(`/track/${encodeURIComponent(trimmed)}`);
  };

  const pickSample = (sampleId: string) => {
    setQuery(sampleId);
    setInputError('');
    navigate(`/track/${encodeURIComponent(sampleId)}`);
  };

  return (
    <div className="relative">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[340px] grid-glow" />

      <div className="container-page pt-12 pb-16 sm:pt-16">
        <div className="mx-auto max-w-3xl text-center">
          <Reveal>
            <p className="eyebrow">Track a complaint</p>
            <h1 className="mt-2.5 text-[2rem] leading-[1.1] font-semibold tracking-[-0.03em] sm:text-[2.6rem]">
              Where is my{' '}
              <span className="font-serif font-normal text-blue-deep italic">complaint</span>?
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-[14.5px] leading-relaxed text-muted">
              Enter the complaint ID you received when you filed it. You will see every recorded
              step — not just the latest status.
            </p>
          </Reveal>

          <Reveal delay={0.06}>
            <form onSubmit={handleSubmit} className="mt-7">
              <div className="surface mx-auto flex max-w-xl items-stretch gap-2 p-2">
                <Input
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setInputError('');
                  }}
                  placeholder="HC-2026-0004"
                  aria-label="Complaint ID"
                  aria-invalid={Boolean(inputError) || undefined}
                  invalid={Boolean(inputError)}
                  leading={<Search className="size-4" aria-hidden />}
                  className="h-11 border-transparent bg-transparent font-mono tracking-tight uppercase shadow-none focus:border-line focus:ring-0"
                  autoComplete="off"
                  spellCheck={false}
                />
                <button type="submit" className={cn(buttonStyles({ size: 'md' }), 'h-11 shrink-0 px-4')}>
                  Track
                  <ArrowRight className="size-4" aria-hidden />
                </button>
              </div>
              {inputError ? (
                <p className="mt-2 text-[12px] font-medium text-rose" role="alert">
                  {inputError}
                </p>
              ) : null}
            </form>
          </Reveal>

          {samples.length > 0 ? (
            <Reveal delay={0.1}>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <span className="text-[11.5px] text-faint">Try a demo ID:</span>
                {samples.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => pickSample(sample)}
                    className={cn(
                      'rounded-full border px-2.5 py-1 font-mono text-[11px] transition-colors',
                      sample === id
                        ? 'border-navy/40 bg-navy/[0.05] text-navy'
                        : 'border-line bg-white text-muted hover:border-blue/50 hover:text-ink',
                    )}
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </Reveal>
          ) : null}
        </div>

        <div className="mx-auto mt-10 max-w-4xl">
          {state === 'idle' ? (
            <Reveal>
              <Card className="p-6 sm:p-8">
                <div className="grid gap-6 sm:grid-cols-3">
                  {[
                    {
                      icon: Search,
                      title: 'Find your ID',
                      body: 'It starts with HC- and was shown when you filed the complaint.',
                    },
                    {
                      icon: Clock,
                      title: 'Read the history',
                      body: 'Every stage carries a timestamp, a role and a short message.',
                    },
                    {
                      icon: ShieldCheck,
                      title: 'Nothing hidden',
                      body: 'Delays, holds and reopenings stay on the record permanently.',
                    },
                  ].map((item) => (
                    <div key={item.title}>
                      <span className="flex size-9 items-center justify-center rounded-xl bg-navy/[0.05] text-navy">
                        <item.icon className="size-4" aria-hidden />
                      </span>
                      <p className="mt-2.5 text-[13px] font-semibold text-navy">{item.title}</p>
                      <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{item.body}</p>
                    </div>
                  ))}
                </div>
              </Card>
            </Reveal>
          ) : null}

          {state === 'loading' ? (
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]" aria-busy="true">
              <Card className="p-5">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="mt-3 h-5 w-3/4" />
                <div className="mt-6 space-y-4">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <div key={index} className="flex gap-3">
                      <Skeleton className="size-5 rounded-full" />
                      <div className="flex-1">
                        <Skeleton className="h-3.5 w-1/3" />
                        <Skeleton className="mt-1.5 h-3 w-2/3" />
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
              <Card className="h-64 p-5">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="mt-3 h-3 w-full" />
                <Skeleton className="mt-2 h-3 w-2/3" />
              </Card>
            </div>
          ) : null}

          {state === 'notfound' || state === 'error' ? (
            <Card className="p-7 text-center sm:p-9">
              <span className="inline-flex size-11 items-center justify-center rounded-xl bg-rose/10 text-rose">
                <Search className="size-5" aria-hidden />
              </span>
              <h2 className="mt-3 text-[16px] font-semibold text-navy">
                {state === 'notfound' ? 'No complaint with that ID' : 'Lookup failed'}
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-[13px] leading-relaxed text-muted">
                {state === 'notfound'
                  ? 'Double-check the ID — it looks like HC-2026-0004. If you filed recently, the warden queue may not have synced yet.'
                  : errorMessage}
              </p>
              {samples.length > 0 ? (
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {samples.slice(0, 3).map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => pickSample(sample)}
                      className="rounded-full border border-line bg-white px-3 py-1 font-mono text-[11.5px] text-muted hover:border-blue/50 hover:text-ink"
                    >
                      {sample}
                    </button>
                  ))}
                </div>
              ) : null}
            </Card>
          ) : null}

          {state === 'found' && result ? (
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
              <Card className="p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line/80 pb-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-faint">
                      <span className="font-mono tracking-tight">{result.id}</span>
                      <span aria-hidden>·</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="size-3" aria-hidden />
                        Block {result.block} · Room {result.room}
                      </span>
                    </div>
                    <h2 className="mt-1.5 text-[16px] leading-snug font-semibold text-navy">
                      {result.title}
                    </h2>
                  </div>
                  <StatusBadge status={result.status} />
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {result.category ? <CategoryBadge category={result.category} /> : null}
                  {result.priority ? <PriorityBadge priority={result.priority} /> : null}
                  <Badge tone="neutral">Filed by {result.studentName}</Badge>
                </div>

                <div className="mt-6">
                  <ComplaintTimeline complaint={result} />
                </div>

                {result.resolutionProof ? (
                  <div className="mt-6 rounded-xl border border-mint/25 bg-mint/[0.04] p-4">
                    <div className="flex items-center gap-2">
                      <Camera className="size-4 text-mint" aria-hidden />
                      <p className="text-[12.5px] font-semibold text-navy">Proof of completion</p>
                    </div>
                    <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">
                      {result.resolutionProof.note}
                    </p>
                    {result.resolutionProof.photos?.length ? (
                      <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {result.resolutionProof.photos.map((photo) => (
                          <li key={photo.id} className="overflow-hidden rounded-lg border border-line bg-white">
                            <img
                              src={photo.url}
                              alt={photo.name}
                              className="h-24 w-full object-cover"
                              loading="lazy"
                            />
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                ) : null}

                {result.feedback ? (
                  <div className="mt-4 rounded-xl border border-line bg-canvas/70 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[12.5px] font-semibold text-navy">Student feedback</p>
                      <StarRating value={result.feedback.rating} disabled size="sm" />
                    </div>
                    {result.feedback.comment ? (
                      <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">
                        “{result.feedback.comment}”
                      </p>
                    ) : null}
                  </div>
                ) : null}

                {result.reopenCount ? (
                  <p className="mt-4 text-[11.5px] text-amber">
                    Reopened {result.reopenCount} time{result.reopenCount > 1 ? 's' : ''} after a
                    reported recurrence.
                  </p>
                ) : null}
              </Card>

              <div className="space-y-4 lg:sticky lg:top-24">
                <Card className="p-5">
                  <p className="text-[11px] font-semibold tracking-[0.12em] text-faint uppercase">
                    Complaint details
                  </p>
                  <dl className="mt-3 space-y-3">
                    <div>
                      <dt className="flex items-center gap-1.5 text-[11px] text-faint">
                        <CalendarClock className="size-3" aria-hidden />
                        Submitted
                      </dt>
                      <dd className="mt-0.5 text-[12.5px] font-medium text-ink">
                        {formatDateTime(result.createdAt)}
                      </dd>
                    </div>
                    <div>
                      <dt className="flex items-center gap-1.5 text-[11px] text-faint">
                        <Timer className="size-3" aria-hidden />
                        Expected completion
                      </dt>
                      <dd className="mt-0.5 text-[12.5px] font-medium text-ink">
                        {result.expectedResolutionAt
                          ? formatDateTime(result.expectedResolutionAt)
                          : 'Awaiting scheduling'}
                      </dd>
                      {!result.expectedResolutionAt ? (
                        <p className="mt-0.5 text-[10.5px] leading-snug text-faint">
                          No visit has been scheduled yet, so no completion window exists.
                        </p>
                      ) : null}
                    </div>
                    <div>
                      <dt className="flex items-center gap-1.5 text-[11px] text-faint">
                        <UserRound className="size-3" aria-hidden />
                        Technician
                      </dt>
                      <dd className="mt-0.5 text-[12.5px] font-medium text-ink">
                        {result.technician ? (
                          <>
                            {result.technician.name}
                            {result.technician.trade ? (
                              <span className="text-faint"> · {result.technician.trade}</span>
                            ) : null}
                          </>
                        ) : (
                          'Not assigned yet'
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-faint">Last update</dt>
                      <dd className="mt-0.5 text-[12.5px] font-medium text-ink">
                        {fromNow(result.updatedAt)}
                      </dd>
                    </div>
                  </dl>
                </Card>

                <Card className="p-5">
                  <p className="text-[12.5px] font-semibold text-navy">
                    {user ? 'Manage this complaint' : 'Is this your complaint?'}
                  </p>
                  <p className="mt-1 text-[12px] leading-relaxed text-muted">
                    {user
                      ? 'Open your dashboard to confirm the repair, reopen it, or download the history.'
                      : 'Sign in with your student account to confirm a repair or reopen a complaint.'}
                  </p>
                  <Link
                    to={user ? '/dashboard' : '/login'}
                    className={cn(buttonStyles({ variant: 'secondary', size: 'sm' }), 'mt-3 w-full')}
                  >
                    {user ? 'Open dashboard' : 'Sign in'}
                    <ArrowRight className="size-3.5" aria-hidden />
                  </Link>
                  <p className="mt-2.5 text-[10.5px] leading-relaxed text-faint">
                    Public tracking never shows phone numbers or email addresses.
                  </p>
                </Card>

                <div className="rounded-xl border border-dashed border-line bg-white/60 px-3.5 py-3">
                  <p className="text-[11px] leading-relaxed text-faint">
                    Category: {result.category ? CATEGORY_META[result.category].label : '—'} ·
                    Priority: {result.priority ? PRIORITY_META[result.priority].label : '—'}
                  </p>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
