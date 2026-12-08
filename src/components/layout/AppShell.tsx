import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Users,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { cn } from '../../lib/cn';
import { Avatar, buttonStyles } from '../ui/primitives';
import { SlideOver } from '../ui/overlays';
import { Brand } from './Brand';
import { NotificationBell } from './NotificationBell';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  badge?: number;
}

export function DashboardLayout() {
  const { user, logout, loading } = useAuth();
  const { unread, complaints, loading: dataLoading } = useData();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!loading && !user) navigate('/login', { replace: true, state: { from: location.pathname } });
  }, [loading, user, navigate, location.pathname]);

  if (loading || !user) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas">
        <div className="flex items-center gap-3 text-sm text-muted">
          <span className="size-4 animate-spin rounded-full border-2 border-navy/20 border-t-navy" />
          Preparing your workspace…
        </div>
      </div>
    );
  }

  const openCount = complaints.filter((c) => c.open).length;

  const items: NavItem[] =
    user.role === 'warden'
      ? [
          { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
          { to: '/dashboard/complaints', label: 'All complaints', icon: ClipboardList, badge: openCount },
          { to: '/dashboard/technicians', label: 'Technicians', icon: Users },
          { to: '/dashboard/notifications', label: 'Notifications', icon: Bell, badge: unread },
        ]
      : user.role === 'technician'
        ? [
            { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
            { to: '/dashboard/jobs', label: 'My jobs', icon: Wrench, badge: openCount },
            { to: '/dashboard/notifications', label: 'Notifications', icon: Bell, badge: unread },
          ]
        : [
            { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
            { to: '/dashboard/complaints', label: 'My complaints', icon: ClipboardList, badge: openCount },
            { to: '/dashboard/notifications', label: 'Notifications', icon: Bell, badge: unread },
          ];

  const roleLabel =
    user.role === 'warden' ? 'Warden console' : user.role === 'technician' ? 'Technician workspace' : 'Student portal';

  const sectionTitle =
    items.find((item) =>
      item.end ? location.pathname === item.to : location.pathname.startsWith(item.to),
    )?.label ?? 'Workspace';

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navList = (onNavigate?: () => void) => (
    <ul className="space-y-1">
      {items.map((item) => (
        <li key={item.to}>
          <NavLink
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'group flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-colors',
                isActive
                  ? 'bg-navy text-white shadow-[0_1px_0_rgba(255,255,255,0.12)_inset]'
                  : 'text-muted hover:bg-navy/[0.05] hover:text-ink',
              )
            }
          >
            {({ isActive }) => (
              <>
                <item.icon className="size-4 shrink-0" aria-hidden />
                <span className="flex-1 truncate">{item.label}</span>
                {item.badge ? (
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums',
                      isActive ? 'bg-white/20 text-white' : 'bg-navy/[0.07] text-muted',
                    )}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </>
            )}
          </NavLink>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="min-h-dvh bg-canvas">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-lg focus:bg-navy focus:px-3 focus:py-2 focus:text-sm focus:text-white"
      >
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-white/85 backdrop-blur-xl lg:flex">
        <div className="flex h-16 items-center border-b border-line/80 px-5">
          <Brand />
        </div>

        <div className="px-3 py-4">
          <p className="px-1 text-[10px] font-semibold tracking-[0.16em] text-faint uppercase">
            {roleLabel}
          </p>
          <div className="mt-2 rounded-xl border border-line bg-canvas/70 px-3 py-2.5">
            <p className="truncate text-[12.5px] font-semibold text-navy">{user.name}</p>
            <p className="truncate text-[11px] text-faint">
              {user.title || (user.block ? `Block ${user.block} · Room ${user.room}` : user.email)}
            </p>
          </div>
        </div>

        <nav aria-label="Workspace" className="flex-1 overflow-y-auto px-3">
          {navList()}
          {user.role === 'student' ? (
            <Link
              to="/report"
              className={cn(buttonStyles({ variant: 'secondary', size: 'sm' }), 'mt-3 w-full')}
            >
              <PlusCircle className="size-3.5" aria-hidden />
              New complaint
            </Link>
          ) : null}
        </nav>

        <div className="border-t border-line p-3">
          <div className="flex items-center gap-2.5 rounded-xl px-2 py-1.5">
            <Avatar name={user.name} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-semibold text-navy">{user.name}</p>
              <p className="truncate text-[10.5px] text-faint capitalize">{user.role}</p>
            </div>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="rounded-lg p-1.5 text-faint transition-colors hover:bg-rose/10 hover:text-rose"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut className="size-4" aria-hidden />
            </button>
          </div>
          <p className="mt-2 px-2 text-[10px] leading-relaxed text-faint">
            Demo data · stored locally in <span className="font-mono">server/data</span>
          </p>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-40 border-b border-line/80 bg-canvas/85 backdrop-blur-xl">
          <div className="mx-auto flex h-16 w-full max-w-[1240px] items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="inline-flex size-9 items-center justify-center rounded-xl border border-line bg-white text-ink lg:hidden"
              aria-label="Open workspace navigation"
            >
              <Menu className="size-4" aria-hidden />
            </button>

            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold tracking-[0.16em] text-faint uppercase">
                {roleLabel}
              </p>
              <h1 className="truncate text-[15px] leading-tight font-semibold text-navy">
                {sectionTitle}
              </h1>
            </div>

            {dataLoading ? (
              <span className="hidden items-center gap-2 text-[11px] text-faint sm:flex">
                <span className="size-3 animate-spin rounded-full border-2 border-navy/15 border-t-navy" />
                Syncing
              </span>
            ) : null}

            <NotificationBell />
            <Link to="/dashboard" className="lg:hidden" aria-label="Your account">
              <Avatar name={user.name} size="sm" />
            </Link>
          </div>
        </header>

        <main id="main" className="mx-auto w-full max-w-[1240px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>

      <SlideOver open={menuOpen} onClose={() => setMenuOpen(false)} label="Workspace navigation">
        <div className="flex h-16 items-center justify-between border-b border-line px-4">
          <Brand />
          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            className="inline-flex size-9 items-center justify-center rounded-lg text-muted hover:bg-canvas"
            aria-label="Close navigation"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>

        <div className="border-b border-line px-4 py-3">
          <p className="text-[10px] font-semibold tracking-[0.16em] text-faint uppercase">{roleLabel}</p>
          <div className="mt-2 flex items-center gap-2.5">
            <Avatar name={user.name} size="sm" />
            <div className="min-w-0">
              <p className="truncate text-[12.5px] font-semibold text-navy">{user.name}</p>
              <p className="truncate text-[11px] text-faint">{user.email}</p>
            </div>
          </div>
        </div>

        <nav aria-label="Workspace mobile" className="flex-1 overflow-y-auto p-3">
          {navList(() => setMenuOpen(false))}
          {user.role === 'student' ? (
            <Link
              to="/report"
              onClick={() => setMenuOpen(false)}
              className={cn(buttonStyles({ size: 'sm' }), 'mt-3 w-full')}
            >
              <PlusCircle className="size-3.5" aria-hidden />
              New complaint
            </Link>
          ) : null}
        </nav>

        <div className="border-t border-line p-3">
          <button
            type="button"
            onClick={() => void handleLogout()}
            className={cn(buttonStyles({ variant: 'secondary', size: 'sm' }), 'w-full justify-start')}
          >
            <LogOut className="size-3.5" aria-hidden />
            Sign out
          </button>
        </div>
      </SlideOver>
    </div>
  );
}
