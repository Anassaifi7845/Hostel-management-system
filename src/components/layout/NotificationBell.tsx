import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { fromNow } from '../../lib/format';
import { cn } from '../../lib/cn';

const KIND_DOT: Record<string, string> = {
  info: 'bg-blue',
  success: 'bg-mint',
  warning: 'bg-amber',
  danger: 'bg-rose',
};

export function NotificationBell({ variant = 'light' }: { variant?: 'light' | 'dark' }) {
  const { notifications, unread, markAllRead, markRead } = useData();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const recent = notifications.slice(0, 8);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
        aria-expanded={open}
        aria-haspopup="true"
        className={cn(
          'relative inline-flex size-9 items-center justify-center rounded-xl border transition-colors',
          variant === 'dark'
            ? 'border-white/15 text-white/80 hover:bg-white/10 hover:text-white'
            : 'border-line bg-white text-muted hover:border-blue/50 hover:text-ink',
        )}
      >
        <Bell className="size-4" aria-hidden />
        {unread > 0 ? (
          <span className="absolute -top-1 -right-1 inline-flex min-w-[18px] items-center justify-center rounded-full bg-rose px-1 text-[10px] leading-[18px] font-semibold text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 z-50 mt-2 w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-xl border border-line bg-white shadow-lift">
          <div className="flex items-center justify-between gap-3 border-b border-line/80 px-4 py-3">
            <p className="text-[13px] font-semibold text-navy">Notifications</p>
            {unread > 0 ? (
              <button
                type="button"
                onClick={() => void markAllRead()}
                className="inline-flex items-center gap-1 text-[11.5px] font-medium text-blue-deep hover:underline"
              >
                <CheckCheck className="size-3.5" aria-hidden />
                Mark all read
              </button>
            ) : (
              <span className="text-[11px] text-faint">You are all caught up</span>
            )}
          </div>

          <div className="max-h-[360px] overflow-y-auto">
            {recent.length === 0 ? (
              <p className="px-4 py-8 text-center text-[12.5px] text-faint">
                No updates yet. New activity on your complaints will appear here.
              </p>
            ) : (
              <ul className="divide-y divide-line/70">
                {recent.map((item) => (
                  <li key={item.id}>
                    <Link
                      to={item.complaintId ? `/dashboard/complaints/${item.complaintId}` : '/dashboard'}
                      onClick={() => {
                        setOpen(false);
                        if (!item.read) void markRead(item.id);
                      }}
                      className={cn(
                        'flex gap-2.5 px-4 py-3 transition-colors hover:bg-canvas',
                        !item.read && 'bg-blue/[0.035]',
                      )}
                    >
                      <span
                        className={cn(
                          'mt-1.5 size-1.5 shrink-0 rounded-full',
                          item.read ? 'bg-line' : (KIND_DOT[item.kind] ?? 'bg-blue'),
                        )}
                        aria-hidden
                      />
                      <span className="min-w-0">
                        <span className="flex items-baseline justify-between gap-2">
                          <span
                            className={cn(
                              'truncate text-[12.5px]',
                              item.read ? 'font-medium text-ink' : 'font-semibold text-navy',
                            )}
                          >
                            {item.title}
                          </span>
                          <span className="shrink-0 text-[10.5px] text-faint">{fromNow(item.at)}</span>
                        </span>
                        <span className="mt-0.5 line-clamp-2 block text-[11.5px] leading-snug text-muted">
                          {item.body}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <Link
            to="/dashboard/notifications"
            onClick={() => setOpen(false)}
            className="block border-t border-line/80 px-4 py-2.5 text-center text-[12px] font-medium text-blue-deep hover:bg-canvas"
          >
            View all notifications
          </Link>
        </div>
      ) : null}
    </div>
  );
}
