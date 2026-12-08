import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Info,
  LogIn,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { api, ApiError } from '../lib/api';
import { CATEGORY_META, PRIORITY_META } from '../lib/catalog';
import { cn } from '../lib/cn';
import type { Category, Complaint, DemoAccount, Priority } from '../lib/types';
import { Badge, Button, Card, buttonStyles } from '../components/ui/primitives';
import { Field, Input, PhotoUploader, Segmented, Select, Textarea } from '../components/ui/form';
import { CategoryIcon, PriorityBadge } from '../components/complaint/status-pills';
import { Spinner } from '../components/ui/primitives';
import { Reveal } from '../components/ui/motion';

const CATEGORIES = Object.entries(CATEGORY_META) as [Category, (typeof CATEGORY_META)[Category]][];
const PRIORITIES = Object.entries(PRIORITY_META) as [Priority, (typeof PRIORITY_META)[Priority]][];
const BLOCKS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
const AVAILABILITY_PRESETS = [
  'Weekdays, 4:00–8:00 PM',
  'Weekend mornings',
  'Any time — I am usually in the room',
  'Before 9:00 AM',
];

interface FormState {
  title: string;
  category: Category;
  block: string;
  room: string;
  description: string;
  priority: Priority;
  availability: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
}

const STEPS = [
  { title: 'The issue', hint: 'What is wrong' },
  { title: 'Location & timing', hint: 'Where and when' },
  { title: 'Your details', hint: 'How to reach you' },
];

function validateStep(step: number, form: FormState): Record<string, string> {
  const errors: Record<string, string> = {};
  if (step === 0) {
    if (form.title.trim().length < 6) errors.title = 'Give the issue a title of at least 6 characters.';
    if (form.title.trim().length > 120) errors.title = 'Keep the title under 120 characters.';
    if (form.description.trim().length < 20)
      errors.description = 'Add a little more detail — at least 20 characters.';
  }
  if (step === 1) {
    if (!form.block) errors.block = 'Choose your hostel block.';
    if (!form.room.trim()) errors.room = 'Room number is required.';
    if (form.room.length > 24) errors.room = 'That room number looks too long.';
  }
  if (step === 2) {
    if (!/^[+()\-\s\d]{7,20}$/.test(form.contactPhone.trim()))
      errors.contactPhone = 'Enter a phone number the technician can reach you on.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contactEmail.trim()))
      errors.contactEmail = 'Enter a valid email address.';
  }
  return errors;
}

/* ------------------------------------------------------------------ */
/* Sign-in gate                                                        */
/* ------------------------------------------------------------------ */

function StudentGate() {
  const { loginAsDemo } = useAuth();
  const [accounts, setAccounts] = useState<DemoAccount[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    api
      .demoAccounts()
      .then((res) => setAccounts(res.accounts.filter((a) => a.role === 'student')))
      .catch(() => setAccounts([]));
  }, []);

  const handleSignIn = async (email: string) => {
    setBusy(email);
    try {
      await loginAsDemo(email);
      toast({ title: 'Signed in to the demo', tone: 'success' });
    } catch {
      toast({ title: 'Could not start the demo session', tone: 'error' });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="container-page py-14 sm:py-20">
      <div className="mx-auto max-w-2xl">
        <Reveal>
          <Card className="p-6 sm:p-8">
            <span className="inline-flex size-10 items-center justify-center rounded-xl bg-navy text-white">
              <LogIn className="size-4" aria-hidden />
            </span>
            <h1 className="mt-4 text-[1.5rem] leading-tight font-semibold">
              Sign in to file a complaint
            </h1>
            <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
              Complaints are tied to a real student record so the warden and technician know who to
              update. Pick a demo student below — no password needed.
            </p>

            <div className="mt-5 space-y-2">
              {accounts.length === 0 ? (
                <p className="rounded-xl border border-line bg-canvas px-4 py-3 text-[13px] text-muted">
                  Connecting to the demo database…
                </p>
              ) : (
                accounts.map((account) => (
                  <button
                    key={account.id}
                    type="button"
                    onClick={() => void handleSignIn(account.email)}
                    disabled={busy !== null}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3 text-left transition-colors hover:border-blue/60 hover:bg-canvas disabled:opacity-60"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-[13.5px] font-semibold text-navy">
                        {account.name}
                      </span>
                      <span className="block truncate text-[11.5px] text-faint">
                        {account.email} · Block C demo student
                      </span>
                    </span>
                    {busy === account.email ? (
                      <Spinner className="size-4 text-muted" />
                    ) : (
                      <ArrowRight className="size-4 shrink-0 text-faint" aria-hidden />
                    )}
                  </button>
                ))
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-line pt-4">
              <Link to="/login" className={buttonStyles({ variant: 'secondary', size: 'sm' })}>
                Use the sign-in page
              </Link>
              <p className="text-[11.5px] text-faint">
                Demo password for every account: <span className="font-mono">demo1234</span>
              </p>
            </div>
          </Card>
        </Reveal>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function Report() {
  const { user } = useAuth();
  const { refresh } = useData();
  const { toast } = useToast();
  const formRef = useRef<HTMLDivElement>(null);

  const [step, setStep] = useState(0);
  const [photos, setPhotos] = useState<File[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<Complaint | null>(null);
  const [copied, setCopied] = useState(false);

  const [form, setForm] = useState<FormState>({
    title: '',
    category: 'plumbing',
    block: '',
    room: '',
    description: '',
    priority: 'medium',
    availability: '',
    contactName: '',
    contactPhone: '',
    contactEmail: '',
  });

  useEffect(() => {
    if (!user) return;
    setForm((prev) => ({
      ...prev,
      block: prev.block || user.block || 'C',
      room: prev.room || user.room || '',
      contactName: user.name,
      contactPhone: user.phone || '',
      contactEmail: user.email,
    }));
  }, [user]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key as string];
      return next;
    });
  };


  if (!user) return <StudentGate />;

  if (user.role !== 'student') {
    return (
      <div className="container-page py-14 sm:py-20">
        <div className="mx-auto max-w-xl">
          <Card className="p-6 text-center sm:p-8">
            <span className="inline-flex size-10 items-center justify-center rounded-xl bg-amber/10 text-amber">
              <Info className="size-4" aria-hidden />
            </span>
            <h1 className="mt-4 text-[1.35rem] font-semibold">This form is for students</h1>
            <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
              You are signed in as a {user.role}. Complaints are filed by the student who
              experiences the issue, so this account cannot submit one.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <Link to="/dashboard" className={buttonStyles({ size: 'md' })}>
                Go to my workspace
              </Link>
              <Link to="/login" className={buttonStyles({ variant: 'secondary', size: 'md' })}>
                Switch account
              </Link>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  const goNext = () => {
    const nextErrors = validateStep(step, form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    setStep((value) => Math.min(STEPS.length - 1, value + 1));
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const goBack = () => {
    setStep((value) => Math.max(0, value - 1));
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmit = async () => {
    const nextErrors = validateStep(2, form);
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }
    setSubmitting(true);
    try {
      const payload = new FormData();
      payload.append('title', form.title.trim());
      payload.append('category', form.category);
      payload.append('block', form.block);
      payload.append('room', form.room.trim());
      payload.append('description', form.description.trim());
      payload.append('priority', form.priority);
      payload.append('availability', form.availability.trim());
      payload.append('contactName', form.contactName.trim());
      payload.append('contactPhone', form.contactPhone.trim());
      payload.append('contactEmail', form.contactEmail.trim());
      for (const photo of photos) payload.append('photos', photo);

      const res = await api.createComplaint(payload);
      setCreated(res.complaint);
      await refresh();
      toast({ title: 'Complaint filed', description: `${res.complaint.id} is in the warden queue.`, tone: 'success' });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fields) setErrors(err.fields);
        toast({ title: err.message, tone: 'error' });
      } else {
        toast({ title: 'Could not submit the complaint', tone: 'error' });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const copyId = async () => {
    if (!created) return;
    try {
      await navigator.clipboard.writeText(created.id);
      setCopied(true);
      toast({ title: 'Complaint ID copied', tone: 'success' });
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      toast({ title: 'Copy failed — select the ID manually', tone: 'error' });
    }
  };

  /* ------------------------------------------------------ Confirmation */
  if (created) {
    return (
      <div className="container-page py-12 sm:py-16">
        <div className="mx-auto max-w-2xl">
          <Reveal>
            <Card className="overflow-hidden p-0">
              <div className="border-b border-line/80 bg-gradient-to-br from-mint/[0.09] to-transparent px-6 py-8 text-center sm:px-8">
                <span className="inline-flex size-12 items-center justify-center rounded-full bg-mint/12 text-mint">
                  <CheckCircle2 className="size-6" aria-hidden />
                </span>
                <h1 className="mt-3 text-[1.5rem] leading-tight font-semibold">
                  Your complaint is filed
                </h1>
                <p className="mx-auto mt-1.5 max-w-md text-[13.5px] leading-relaxed text-muted">
                  It is now in the warden queue for Block {created.block}. Every change from here is
                  recorded on the timeline.
                </p>

                <div className="mx-auto mt-5 flex max-w-sm items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3">
                  <div className="text-left">
                    <p className="text-[9.5px] font-semibold tracking-[0.14em] text-faint uppercase">
                      Complaint ID
                    </p>
                    <p className="mt-0.5 font-mono text-[16px] font-semibold tracking-tight text-navy">
                      {created.id}
                    </p>
                  </div>
                  <Button variant="secondary" size="sm" onClick={() => void copyId()} icon={copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}>
                    {copied ? 'Copied' : 'Copy'}
                  </Button>
                </div>
              </div>

              <div className="space-y-4 px-6 py-6 sm:px-8">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="neutral">{created.id}</Badge>
                  <PriorityBadge priority={created.priority} />
                  <Badge tone="info">{CATEGORY_META[created.category].label}</Badge>
                </div>
                <h2 className="text-[15px] font-semibold text-navy">{created.title}</h2>

                <ol className="space-y-2.5 border-t border-line pt-4">
                  {[
                    'A warden reviews it and assigns the right technician.',
                    'The technician schedules a visit — you will see the window.',
                    'Work happens, with notes and a completion photo.',
                    'You confirm the fix, or reopen it if the problem persists.',
                  ].map((item, index) => (
                    <li key={item} className="flex items-start gap-2.5 text-[12.5px] text-muted">
                      <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-navy/[0.06] text-[9px] font-semibold text-navy">
                        {index + 1}
                      </span>
                      <span className="leading-snug">{item}</span>
                    </li>
                  ))}
                </ol>

                <div className="flex flex-wrap gap-2.5 pt-2">
                  <Link to={`/track/${created.id}`} className={buttonStyles({ size: 'md' })}>
                    Track this complaint
                    <ArrowRight className="size-4" aria-hidden />
                  </Link>
                  <Link
                    to="/dashboard"
                    className={buttonStyles({ variant: 'secondary', size: 'md' })}
                  >
                    Go to my dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setCreated(null);
                      setStep(0);
                      setPhotos([]);
                      setErrors({});
                      setForm((prev) => ({ ...prev, title: '', description: '', availability: '' }));
                      window.scrollTo({ top: 0 });
                    }}
                    className="px-2 text-[13px] font-medium text-blue-deep hover:underline"
                  >
                    File another
                  </button>
                </div>
              </div>
            </Card>
          </Reveal>
        </div>
      </div>
    );
  }

  /* ------------------------------------------------------------ Form */
  return (
    <div className="relative">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[300px] grid-glow" />

      <div className="container-page pt-10 pb-16">
        <div className="mb-7 max-w-2xl">
          <p className="eyebrow">Report an issue</p>
          <h1 className="mt-2 text-[1.9rem] leading-tight font-semibold tracking-[-0.03em] sm:text-[2.3rem]">
            Tell us what is wrong
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed text-muted">
            Three short steps. You will get a complaint ID you can track at any time.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-8">
          <div ref={formRef} className="scroll-mt-24">
            {/* Stepper */}
            <ol className="mb-5 flex items-center gap-2" aria-label="Form progress">
              {STEPS.map((item, index) => {
                const done = index < step;
                const active = index === step;
                return (
                  <li key={item.title} className="flex min-w-0 flex-1 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (index < step) setStep(index);
                      }}
                      disabled={index > step}
                      aria-current={active ? 'step' : undefined}
                      className={cn(
                        'flex min-w-0 items-center gap-2 rounded-lg px-1 py-1 text-left',
                        index > step && 'cursor-default',
                      )}
                    >
                      <span
                        className={cn(
                          'flex size-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold transition-colors',
                          done && 'border-mint bg-mint text-white',
                          active && 'border-navy bg-navy text-white',
                          !done && !active && 'border-line bg-white text-faint',
                        )}
                      >
                        {done ? <Check className="size-3" aria-hidden /> : index + 1}
                      </span>
                      <span className="min-w-0">
                        <span
                          className={cn(
                            'block truncate text-[12.5px] font-semibold',
                            active || done ? 'text-navy' : 'text-faint',
                          )}
                        >
                          {item.title}
                        </span>
                        <span className="hidden truncate text-[10.5px] text-faint sm:block">
                          {item.hint}
                        </span>
                      </span>
                    </button>
                    {index < STEPS.length - 1 ? (
                      <span
                        className={cn(
                          'h-px flex-1',
                          index < step ? 'bg-mint/40' : 'bg-line',
                        )}
                        aria-hidden
                      />
                    ) : null}
                  </li>
                );
              })}
            </ol>

            <Card className="p-5 sm:p-6">
              {step === 0 ? (
                <div className="space-y-5">
                  <Field
                    label="Complaint title"
                    htmlFor="title"
                    required
                    error={errors.title}
                    hint="A short, specific summary — for example “Bathroom tap dripping non-stop”."
                  >
                    <Input
                      id="title"
                      value={form.title}
                      onChange={(e) => set('title', e.target.value)}
                      placeholder="What is the problem, in one line?"
                      maxLength={120}
                      invalid={Boolean(errors.title)}
                    />
                  </Field>

                  <Field label="Issue category" required>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {CATEGORIES.map(([key, meta]) => {
                        const selected = form.category === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => set('category', key)}
                            aria-pressed={selected}
                            className={cn(
                              'flex items-start gap-2 rounded-xl border p-2.5 text-left transition-colors',
                              selected
                                ? 'border-navy/60 bg-navy/[0.04] shadow-[0_0_0_3px_rgba(20,36,61,0.05)]'
                                : 'border-line bg-white hover:border-blue/50 hover:bg-canvas',
                            )}
                          >
                            <span
                              className={cn(
                                'mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-lg',
                                selected ? 'bg-navy text-white' : 'bg-canvas text-muted',
                              )}
                            >
                              <CategoryIcon category={key} className="size-3.5" />
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate text-[12.5px] font-semibold text-navy">
                                {meta.label}
                              </span>
                              <span className="line-clamp-2 text-[10.5px] leading-tight text-faint">
                                {meta.hint}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </Field>

                  <Field
                    label="Detailed description"
                    htmlFor="description"
                    required
                    error={errors.description}
                    hint={`${form.description.trim().length}/2000 characters · mention when it started and whether it is getting worse.`}
                  >
                    <Textarea
                      id="description"
                      value={form.description}
                      onChange={(e) => set('description', e.target.value)}
                      placeholder="Describe what is happening, how long it has been going on, and anything the technician should know before arriving."
                      maxLength={2000}
                      invalid={Boolean(errors.description)}
                    />
                  </Field>
                </div>
              ) : null}

              {step === 1 ? (
                <div className="space-y-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Hostel block" htmlFor="block" required error={errors.block}>
                      <Select
                        id="block"
                        value={form.block}
                        onChange={(e) => set('block', e.target.value)}
                        invalid={Boolean(errors.block)}
                      >
                        <option value="">Select block</option>
                        {BLOCKS.map((block) => (
                          <option key={block} value={block}>
                            Block {block}
                          </option>
                        ))}
                      </Select>
                    </Field>

                    <Field label="Room number" htmlFor="room" required error={errors.room}>
                      <Input
                        id="room"
                        value={form.room}
                        onChange={(e) => set('room', e.target.value)}
                        placeholder="e.g. 214"
                        invalid={Boolean(errors.room)}
                      />
                    </Field>
                  </div>

                  <Field
                    label="Priority"
                    required
                    hint="Priority sets a response target for the warden — it is not a promised repair time."
                  >
                    <Segmented
                      ariaLabel="Priority level"
                      value={form.priority}
                      onChange={(value) => set('priority', value)}
                      options={PRIORITIES.map(([key, meta]) => ({
                        value: key,
                        label: meta.label,
                        hint: meta.sla,
                        dotClass:
                          key === 'urgent'
                            ? 'bg-rose'
                            : key === 'high'
                              ? 'bg-amber'
                              : key === 'medium'
                                ? 'bg-blue'
                                : 'bg-faint',
                      }))}
                      className="grid-cols-2 sm:grid-cols-4"
                    />
                  </Field>

                  <Field
                    label="Preferred availability"
                    htmlFor="availability"
                    optional
                    error={errors.availability}
                    hint="When is someone usually in the room? This helps the technician plan the visit."
                  >
                    <Input
                      id="availability"
                      value={form.availability}
                      onChange={(e) => set('availability', e.target.value)}
                      placeholder="e.g. Weekdays after 4 PM"
                      maxLength={160}
                    />
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {AVAILABILITY_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => set('availability', preset)}
                          className="rounded-full border border-line bg-white px-2.5 py-1 text-[11px] text-muted transition-colors hover:border-blue/50 hover:text-ink"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </Field>

                  <Field
                    label="Supporting photos"
                    optional
                    hint="A photo of the fault saves a diagnostic visit. You can attach up to four images."
                  >
                    <PhotoUploader files={photos} onChange={setPhotos} />
                  </Field>
                </div>
              ) : null}

              {step === 2 ? (
                <div className="space-y-5">
                  <Field label="Your name" htmlFor="contactName" required error={errors.contactName}>
                    <Input
                      id="contactName"
                      value={form.contactName}
                      onChange={(e) => set('contactName', e.target.value)}
                      maxLength={80}
                    />
                  </Field>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      label="Contact number"
                      htmlFor="contactPhone"
                      required
                      error={errors.contactPhone}
                    >
                      <Input
                        id="contactPhone"
                        value={form.contactPhone}
                        onChange={(e) => set('contactPhone', e.target.value)}
                        placeholder="+91 …"
                        invalid={Boolean(errors.contactPhone)}
                      />
                    </Field>
                    <Field
                      label="Email"
                      htmlFor="contactEmail"
                      required
                      error={errors.contactEmail}
                    >
                      <Input
                        id="contactEmail"
                        type="email"
                        value={form.contactEmail}
                        onChange={(e) => set('contactEmail', e.target.value)}
                        invalid={Boolean(errors.contactEmail)}
                      />
                    </Field>
                  </div>

                  <div className="rounded-xl border border-line bg-canvas/70 p-4">
                    <p className="text-[11px] font-semibold tracking-[0.12em] text-faint uppercase">
                      Review
                    </p>
                    <dl className="mt-2.5 grid gap-2.5 text-[12.5px] sm:grid-cols-2">
                      <div className="min-w-0">
                        <dt className="text-faint">Issue</dt>
                        <dd className="truncate font-medium text-navy">{form.title || '—'}</dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-faint">Category</dt>
                        <dd className="font-medium text-navy">{CATEGORY_META[form.category].label}</dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-faint">Location</dt>
                        <dd className="font-medium text-navy">
                          Block {form.block || '—'} · Room {form.room || '—'}
                        </dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-faint">Priority</dt>
                        <dd className="font-medium text-navy">{PRIORITY_META[form.priority].label}</dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-faint">Availability</dt>
                        <dd className="truncate font-medium text-navy">
                          {form.availability || 'No preference given'}
                        </dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-faint">Photos</dt>
                        <dd className="font-medium text-navy">
                          {photos.length ? `${photos.length} attached` : 'None'}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>
              ) : null}

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
                {step > 0 ? (
                  <Button
                    variant="ghost"
                    size="md"
                    onClick={goBack}
                    icon={<ArrowLeft className="size-4" aria-hidden />}
                  >
                    Back
                  </Button>
                ) : (
                  <span className="text-[11.5px] text-faint">
                    Step {step + 1} of {STEPS.length}
                  </span>
                )}

                {step < STEPS.length - 1 ? (
                  <Button
                    size="md"
                    onClick={goNext}
                    icon={<ArrowRight className="size-4" aria-hidden />}
                  >
                    Continue
                  </Button>
                ) : (
                  <Button size="md" onClick={() => void handleSubmit()} loading={submitting}>
                    {submitting ? 'Filing complaint…' : 'Submit complaint'}
                  </Button>
                )}
              </div>
            </Card>
          </div>

          {/* Sidebar */}
          <aside className="space-y-4 lg:sticky lg:top-24">
            <Card className="p-4.5">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="size-4 text-blue-deep" aria-hidden />
                <p className="text-[12.5px] font-semibold text-navy">What happens next</p>
              </div>
              <ol className="mt-3 space-y-2.5">
                {[
                  'Your complaint enters the warden queue with a unique ID.',
                  'A technician is assigned by trade and workload.',
                  'The visit is scheduled — you see the exact window.',
                  'You confirm closure once the repair is done.',
                ].map((item, index) => (
                  <li key={item} className="flex items-start gap-2 text-[12px] text-muted">
                    <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-navy/[0.06] text-[9px] font-semibold text-navy">
                      {index + 1}
                    </span>
                    <span className="leading-snug">{item}</span>
                  </li>
                ))}
              </ol>
            </Card>

            <Card className="p-4.5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-mint" aria-hidden />
                <p className="text-[12.5px] font-semibold text-navy">Our commitments</p>
              </div>
              <ul className="mt-2.5 space-y-2 text-[12px] text-muted">
                <li className="flex gap-2">
                  <Check className="mt-0.5 size-3 shrink-0 text-mint" aria-hidden />
                  <span>No complaint is closed without your confirmation.</span>
                </li>
                <li className="flex gap-2">
                  <Check className="mt-0.5 size-3 shrink-0 text-mint" aria-hidden />
                  <span>Every status change is timestamped and attributed.</span>
                </li>
                <li className="flex gap-2">
                  <Check className="mt-0.5 size-3 shrink-0 text-mint" aria-hidden />
                  <span>We never show an invented resolution date.</span>
                </li>
              </ul>
            </Card>

            <div className="flex items-start gap-2 rounded-xl border border-dashed border-line bg-white/60 px-3.5 py-3">
              <Sparkles className="mt-0.5 size-3.5 shrink-0 text-blue-deep" aria-hidden />
              <p className="text-[11px] leading-relaxed text-faint">
                Demo build. The complaint is stored in <span className="font-mono">server/data/db.json</span>{' '}
                on this machine — nothing leaves your workspace.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
