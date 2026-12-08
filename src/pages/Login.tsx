import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Eye, EyeOff, KeyRound, Mail, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, ApiError } from '../lib/api';
import type { DemoAccount, Role } from '../lib/types';
import { Card, buttonStyles } from '../components/ui/primitives';
import { Button, Spinner } from '../components/ui/primitives';
import { Field, Input } from '../components/ui/form';
import { cn } from '../lib/cn';

const ROLE_LABEL: Record<Role, string> = {
  student: 'Students',
  technician: 'Technicians',
  warden: 'Wardens',
};

export default function Login() {
  const { login, loginAsDemo, user, loading } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [accounts, setAccounts] = useState<DemoAccount[]>([]);
  const [demoPassword, setDemoPassword] = useState('demo1234');
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && user) navigate(from, { replace: true });
  }, [loading, user, navigate, from]);

  useEffect(() => {
    api
      .demoAccounts()
      .then((res) => {
        setAccounts(res.accounts);
        setDemoPassword(res.password);
      })
      .catch(() => setAccounts([]));
  }, []);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    setSubmitting(true);
    try {
      const signedIn = await login(email.trim(), password);
      toast({ title: `Welcome back, ${signedIn.name.split(' ')[0]}`, tone: 'success' });
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Sign-in failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async (account: DemoAccount) => {
    setBusy(account.id);
    setError('');
    try {
      const signedIn = await loginAsDemo(account.email);
      toast({ title: `Signed in as ${signedIn.name}`, tone: 'success' });
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not start the demo session.');
    } finally {
      setBusy(null);
    }
  };

  const grouped = (['student', 'technician', 'warden'] as Role[]).map((role) => ({
    role,
    items: accounts.filter((account) => account.role === role),
  }));

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-8">
        {/* Left: context */}
        <div className="relative overflow-hidden rounded-2xl bg-navy p-6 text-white sm:p-8">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_60%_at_100%_0%,rgba(141,221,235,0.22),transparent_65%),radial-gradient(60%_50%_at_0%_100%,rgba(108,159,234,0.2),transparent_65%)]"
          />
          <div className="relative">
            <p className="text-[11px] font-semibold tracking-[0.18em] text-cyan/80 uppercase">
              Demo workspace
            </p>
            <h1 className="mt-2.5 text-[1.7rem] leading-tight font-semibold text-white">
              Three roles, one complaint record
            </h1>
            <p className="mt-2.5 text-[13.5px] leading-relaxed text-white/65">
              Every demo account sees the same underlying data from a different angle. Sign in as
              each one to watch a complaint move between them.
            </p>

            <ul className="mt-6 space-y-3">
              {[
                {
                  icon: BadgeCheck,
                  title: 'As a student',
                  body: 'File a complaint, track the timeline, confirm a repair or reopen it.',
                },
                {
                  icon: KeyRound,
                  title: 'As a technician',
                  body: 'Accept jobs, schedule visits, add notes and upload proof of completion.',
                },
                {
                  icon: ShieldCheck,
                  title: 'As a warden',
                  body: 'Triage the queue, assign by workload and read the resolution metrics.',
                },
              ].map((item) => (
                <li key={item.title} className="flex gap-3">
                  <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-white/10 text-cyan">
                    <item.icon className="size-3.5" aria-hidden />
                  </span>
                  <div>
                    <p className="text-[12.5px] font-semibold text-white">{item.title}</p>
                    <p className="mt-0.5 text-[11.5px] leading-relaxed text-white/55">{item.body}</p>
                  </div>
                </li>
              ))}
            </ul>

            <p className="mt-7 border-t border-white/10 pt-4 text-[10.5px] leading-relaxed text-white/40">
              Demo authentication only. Passwords are stored hashed in a local file and sessions are
              in-memory — this is not production auth.
            </p>
          </div>
        </div>

        {/* Right: form */}
        <Card className="p-5 sm:p-7">
          <h2 className="text-[1.15rem] font-semibold text-navy">Sign in</h2>
          <p className="mt-1 text-[12.5px] text-muted">
            Use email and password, or jump straight into a demo account below.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
            <Field label="Email" htmlFor="email" required>
              <Input
                id="email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@lpu.in"
                leading={<Mail className="size-4" aria-hidden />}
                invalid={Boolean(error)}
              />
            </Field>

            <Field label="Password" htmlFor="password" required>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="••••••••"
                  className="pr-10"
                  invalid={Boolean(error)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1.5 text-faint transition-colors hover:bg-canvas hover:text-ink"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
                </button>
              </div>
            </Field>

            {error ? (
              <p role="alert" className="rounded-lg border border-rose/25 bg-rose/[0.05] px-3 py-2 text-[12.5px] text-rose">
                {error}
              </p>
            ) : null}

            <Button type="submit" size="md" className="w-full" loading={submitting}>
              {submitting ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-line" aria-hidden />
            <span className="text-[10.5px] font-medium tracking-[0.14em] text-faint uppercase">
              or use a demo account
            </span>
            <span className="h-px flex-1 bg-line" aria-hidden />
          </div>

          <div className="space-y-4">
            {grouped.map((group) =>
              group.items.length ? (
                <div key={group.role}>
                  <p className="text-[10.5px] font-semibold tracking-[0.12em] text-faint uppercase">
                    {ROLE_LABEL[group.role]}
                  </p>
                  <div className="mt-1.5 space-y-1.5">
                    {group.items.map((account) => (
                      <button
                        key={account.id}
                        type="button"
                        onClick={() => void handleDemo(account)}
                        disabled={busy !== null}
                        className="flex w-full items-center justify-between gap-3 rounded-xl border border-line bg-white px-3 py-2 text-left transition-colors hover:border-blue/60 hover:bg-canvas disabled:opacity-60"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-[12.5px] font-semibold text-navy">
                            {account.name}
                          </span>
                          <span className="block truncate text-[10.5px] text-faint">
                            {account.title || account.email}
                          </span>
                        </span>
                        {busy === account.id ? (
                          <Spinner className="size-3.5 text-muted" />
                        ) : (
                          <ArrowRight className="size-3.5 shrink-0 text-faint" aria-hidden />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null,
            )}
            {accounts.length === 0 ? (
              <p className="rounded-lg border border-line bg-canvas px-3 py-2.5 text-[12px] text-muted">
                Demo accounts will appear here once the API is running (`npm run dev`).
              </p>
            ) : (
              <p className="text-[11px] text-faint">
                Password for every demo account:{' '}
                <span className="font-mono text-ink">{demoPassword}</span>
              </p>
            )}
          </div>

          <p className="mt-5 border-t border-line pt-4 text-[11.5px] text-faint">
            Filing a complaint for the first time?{' '}
            <Link to="/report" className={cn(buttonStyles({ variant: 'ghost', size: 'sm' }), 'px-1')}>
              Start here
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
