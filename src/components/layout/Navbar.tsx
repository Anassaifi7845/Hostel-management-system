import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { LayoutDashboard, LogIn, Menu, PlusCircle, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../lib/cn';
import { Avatar, buttonStyles } from '../ui/primitives';
import { SlideOver } from '../ui/overlays';
import { Brand } from './Brand';

const PUBLIC_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/how-it-works', label: 'How it works' },
  { to: '/track', label: 'Track complaint' },
];

export function Navbar() {
  const { user } = useAuth();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 6);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const links = user
    ? [...PUBLIC_LINKS, { to: '/dashboard', label: 'Dashboard' }]
    : PUBLIC_LINKS;

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-lg focus:bg-navy focus:px-3 focus:py-2 focus:text-sm focus:text-white"
      >
        Skip to content
      </a>

      <header
        className={cn(
          'sticky top-0 z-50 transition-[background-color,box-shadow,border-color] duration-300',
          scrolled
            ? 'border-b border-line/80 bg-canvas/85 shadow-[0_1px_0_rgba(255,255,255,0.7)_inset] backdrop-blur-xl'
            : 'border-b border-transparent bg-canvas/60 backdrop-blur-md',
        )}
      >
        <div className="container-page flex h-16 items-center justify-between gap-4">
          <Brand />

          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={'end' in link ? Boolean(link.end) : false}
                className={({ isActive }) =>
                  cn(
                    'rounded-lg px-3 py-2 text-[13px] font-medium transition-colors',
                    isActive ? 'bg-navy/[0.06] text-navy' : 'text-muted hover:bg-navy/[0.04] hover:text-ink',
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <>
                <Link
                  to="/report"
                  className={cn(buttonStyles({ variant: 'primary', size: 'sm' }), 'hidden sm:inline-flex')}
                >
                  <PlusCircle className="size-3.5" aria-hidden />
                  Report an issue
                </Link>
                <Link
                  to="/dashboard"
                  className="ml-1 inline-flex items-center gap-2 rounded-xl border border-line bg-white py-1 pr-3 pl-1 transition-colors hover:border-blue/60"
                  title={`Signed in as ${user.name}`}
                >
                  <Avatar name={user.name} size="sm" />
                  <span className="hidden text-left leading-tight sm:block">
                    <span className="block max-w-[110px] truncate text-[12px] font-semibold text-navy">
                      {user.name}
                    </span>
                    <span className="block text-[10px] tracking-wide text-faint capitalize">
                      {user.role}
                    </span>
                  </span>
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-[13px] font-medium text-muted transition-colors hover:bg-navy/[0.04] hover:text-ink sm:inline-flex"
                >
                  <LogIn className="size-3.5" aria-hidden />
                  Sign in
                </Link>
                <Link
                  to="/report"
                  className={cn(buttonStyles({ variant: 'primary', size: 'sm' }), 'hidden sm:inline-flex')}
                >
                  Report an issue
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="inline-flex size-9 items-center justify-center rounded-xl border border-line bg-white text-ink md:hidden"
              aria-label="Open navigation menu"
              aria-expanded={menuOpen}
            >
              <Menu className="size-4" aria-hidden />
            </button>
          </div>
        </div>
      </header>

      <SlideOver open={menuOpen} onClose={() => setMenuOpen(false)} label="Site navigation">
        <div className="flex h-16 items-center justify-between border-b border-line px-4">
          <Brand />
          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            className="inline-flex size-9 items-center justify-center rounded-lg text-muted hover:bg-canvas"
            aria-label="Close navigation menu"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>

        <nav aria-label="Mobile" className="flex-1 overflow-y-auto p-3">
          <ul className="space-y-1">
            {links.map((link) => (
              <li key={link.to}>
                <NavLink
                  to={link.to}
                  end={'end' in link ? Boolean(link.end) : false}
                  className={({ isActive }) =>
                    cn(
                      'block rounded-xl px-3 py-2.5 text-sm font-medium',
                      isActive ? 'bg-navy/[0.06] text-navy' : 'text-muted hover:bg-canvas',
                    )
                  }
                >
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>

          <div className="mt-4 space-y-2 border-t border-line pt-4">
            <Link to="/report" className={cn(buttonStyles({ size: 'md' }), 'w-full')}>
              <PlusCircle className="size-4" aria-hidden />
              Report an issue
            </Link>
            {user ? (
              <Link
                to="/dashboard"
                className={cn(buttonStyles({ variant: 'secondary', size: 'md' }), 'w-full')}
              >
                <LayoutDashboard className="size-4" aria-hidden />
                Go to dashboard
              </Link>
            ) : (
              <Link
                to="/login"
                className={cn(buttonStyles({ variant: 'secondary', size: 'md' }), 'w-full')}
              >
                <LogIn className="size-4" aria-hidden />
                Sign in
              </Link>
            )}
          </div>
        </nav>

        <div className="border-t border-line p-4">
          <p className="text-[11px] leading-relaxed text-faint">
            Demo prototype · records are stored locally and are fictional.
          </p>
        </div>
      </SlideOver>
    </>
  );
}

export function Footer() {
  return (
    <footer className="mt-20 border-t border-line bg-white/60">
      <div className="container-page py-12">
        <div className="grid gap-10 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <div>
            <Brand />
            <p className="mt-4 max-w-sm text-[13px] leading-relaxed text-muted">
              A closed-loop maintenance platform for Lovely Professional University hostels.
              Students report, technicians resolve, wardens see everything — and nothing closes
              without the student&apos;s confirmation.
            </p>
          </div>

          <nav aria-label="Product">
            <p className="eyebrow">Product</p>
            <ul className="mt-3 space-y-2 text-[13px] text-muted">
              <li><Link className="hover:text-ink" to="/how-it-works">How it works</Link></li>
              <li><Link className="hover:text-ink" to="/report">Report a complaint</Link></li>
              <li><Link className="hover:text-ink" to="/track">Track a complaint</Link></li>
              <li><Link className="hover:text-ink" to="/dashboard">Dashboard</Link></li>
            </ul>
          </nav>

          <div>
            <p className="eyebrow">About this build</p>
            <ul className="mt-3 space-y-2 text-[13px] text-muted">
              <li>Demo data — all records are fictional</li>
              <li>Local JSON storage, no external services</li>
              <li>Three roles: student, technician, warden</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-line pt-5 text-[11.5px] text-faint sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} LPU Hostel Care · Closing the Loop</p>
          <p>Prototype for academic review. Not an official LPU system.</p>
        </div>
      </div>
    </footer>
  );
}
