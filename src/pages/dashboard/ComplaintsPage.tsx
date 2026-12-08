import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Filter, Inbox, PlusCircle, Search, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { CATEGORY_META, PRIORITY_META } from '../../lib/catalog';
import type { Category, Complaint, Priority, Status } from '../../lib/types';
import { Badge, Card, buttonStyles } from '../../components/ui/primitives';
import { Input, Select } from '../../components/ui/form';
import { EmptyState, SkeletonCards, Tabs } from '../../components/ui/feedback';
import { ComplaintCard, ComplaintTable } from '../../components/complaint/cards';
import { cn } from '../../lib/cn';

type TabKey = 'all' | 'open' | 'progress' | 'confirm' | 'closed';

const TAB_STATUSES: Record<Exclude<TabKey, 'all'>, Status[]> = {
  open: ['submitted', 'under_review', 'assigned', 'scheduled', 'reopened', 'awaiting_info', 'on_hold'],
  progress: ['in_progress'],
  confirm: ['resolved'],
  closed: ['confirmed', 'cancelled'],
};

const BLOCKS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

export default function ComplaintsPage() {
  const { user } = useAuth();
  const { complaints, loading } = useData();

  const [tab, setTab] = useState<TabKey>('all');
  const [query, setQuery] = useState('');
  const [block, setBlock] = useState('');
  const [category, setCategory] = useState('');
  const [priority, setPriority] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const isWarden = user?.role === 'warden';
  const isTech = user?.role === 'technician';

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return complaints.filter((complaint) => {
      if (tab !== 'all' && !TAB_STATUSES[tab].includes(complaint.status)) return false;
      if (block && complaint.block !== block) return false;
      if (category && complaint.category !== category) return false;
      if (priority && complaint.priority !== priority) return false;
      if (needle) {
        const haystack = [
          complaint.id,
          complaint.title,
          complaint.location,
          complaint.student?.name ?? '',
          complaint.technician?.name ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });
  }, [complaints, tab, block, category, priority, query]);

  const counts = useMemo(
    () => ({
      all: complaints.length,
      open: complaints.filter((c) => TAB_STATUSES.open.includes(c.status)).length,
      progress: complaints.filter((c) => c.status === 'in_progress').length,
      confirm: complaints.filter((c) => c.status === 'resolved').length,
      closed: complaints.filter((c) => TAB_STATUSES.closed.includes(c.status)).length,
    }),
    [complaints],
  );

  const activeFilters = [block, category, priority].filter(Boolean).length;
  const resetFilters = () => {
    setBlock('');
    setCategory('');
    setPriority('');
    setQuery('');
  };

  const title = isWarden ? 'All complaints' : isTech ? 'My jobs' : 'My complaints';
  const subtitle = isWarden
    ? 'Every complaint across blocks, with assignment and status controls.'
    : isTech
      ? 'Everything assigned to you, ordered by urgency and visit date.'
      : 'Every complaint you have filed, with its live status.';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[1.25rem] leading-tight font-semibold text-navy">{title}</h2>
          <p className="mt-1 text-[12.5px] text-muted">{subtitle}</p>
        </div>
        {user?.role === 'student' ? (
          <Link to="/report" className={buttonStyles({ size: 'md' })}>
            <PlusCircle className="size-4" aria-hidden />
            Report an issue
          </Link>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Tabs
          ariaLabel="Filter by status group"
          value={tab}
          onChange={setTab}
          tabs={[
            { value: 'all', label: 'All', count: counts.all },
            { value: 'open', label: 'Open', count: counts.open },
            { value: 'progress', label: 'In progress', count: counts.progress },
            { value: 'confirm', label: 'Needs confirmation', count: counts.confirm },
            { value: 'closed', label: 'Closed', count: counts.closed },
          ]}
          className="max-w-full"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-[220px] flex-1">
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by ID, title, room or person"
            aria-label="Search complaints"
            leading={<Search className="size-4" aria-hidden />}
          />
        </div>
        <button
          type="button"
          onClick={() => setShowFilters((value) => !value)}
          className={cn(
            'inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-[13px] font-medium transition-colors',
            showFilters || activeFilters
              ? 'border-navy/40 bg-navy/[0.04] text-navy'
              : 'border-line bg-white text-ink hover:border-blue/60',
          )}
          aria-expanded={showFilters}
        >
          <Filter className="size-3.5" aria-hidden />
          Filters
          {activeFilters ? (
            <span className="rounded-full bg-navy px-1.5 text-[10px] leading-4 font-semibold text-white">
              {activeFilters}
            </span>
          ) : null}
        </button>
        {(activeFilters || query) ? (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex h-10 items-center gap-1 rounded-xl px-2.5 text-[12.5px] font-medium text-muted hover:bg-navy/[0.04] hover:text-ink"
          >
            <X className="size-3.5" aria-hidden />
            Clear
          </button>
        ) : null}
      </div>

      {showFilters ? (
        <Card className="grid gap-3 p-3.5 sm:grid-cols-3">
          <div>
            <label className="field-label" htmlFor="filter-block">Block</label>
            <Select id="filter-block" value={block} onChange={(event) => setBlock(event.target.value)}>
              <option value="">All blocks</option>
              {BLOCKS.map((option) => (
                <option key={option} value={option}>Block {option}</option>
              ))}
            </Select>
          </div>
          <div>
            <label className="field-label" htmlFor="filter-category">Category</label>
            <Select id="filter-category" value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="">All categories</option>
              {(Object.keys(CATEGORY_META) as Category[]).map((key) => (
                <option key={key} value={key}>{CATEGORY_META[key].label}</option>
              ))}
            </Select>
          </div>
          <div>
            <label className="field-label" htmlFor="filter-priority">Priority</label>
            <Select id="filter-priority" value={priority} onChange={(event) => setPriority(event.target.value)}>
              <option value="">All priorities</option>
              {(Object.keys(PRIORITY_META) as Priority[]).map((key) => (
                <option key={key} value={key}>{PRIORITY_META[key].label}</option>
              ))}
            </Select>
          </div>
        </Card>
      ) : null}

      <div className="flex items-center justify-between gap-3">
        <p className="text-[11.5px] text-faint">
          {filtered.length} complaint{filtered.length === 1 ? '' : 's'}
          {tab !== 'all' ? ` · ${tab}` : ''}
        </p>
        {isWarden ? <Badge tone="neutral">Warden view · all blocks</Badge> : null}
      </div>

      {loading && !complaints.length ? (
        <SkeletonCards count={4} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Inbox className="size-5" />}
          title={complaints.length ? 'No complaints match these filters' : 'Nothing here yet'}
          description={
            complaints.length
              ? 'Try a different status, or clear the filters to see everything.'
              : isTech
                ? 'Jobs assigned to you will appear here.'
                : 'File your first complaint and it will land in the warden queue.'
          }
          action={
            complaints.length ? (
              <button
                type="button"
                onClick={resetFilters}
                className={buttonStyles({ variant: 'secondary', size: 'sm' })}
              >
                Clear filters
              </button>
            ) : user?.role === 'student' ? (
              <Link to="/report" className={buttonStyles({ size: 'sm' })}>
                <PlusCircle className="size-3.5" aria-hidden />
                Report an issue
              </Link>
            ) : undefined
          }
        />
      ) : isWarden ? (
        <>
          <div className="hidden lg:block">
            <Card className="p-2">
              <ComplaintTable complaints={filtered} hrefFor={(id) => `/dashboard/complaints/${id}`} />
            </Card>
          </div>
          <div className="grid gap-3 md:grid-cols-2 lg:hidden">
            {filtered.map((complaint: Complaint) => (
              <ComplaintCard
                key={complaint.id}
                complaint={complaint}
                href={`/dashboard/complaints/${complaint.id}`}
                showStudent
              />
            ))}
          </div>
        </>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((complaint: Complaint) => (
            <ComplaintCard
              key={complaint.id}
              complaint={complaint}
              href={`/dashboard/complaints/${complaint.id}`}
              showStudent={false}
            />
          ))}
        </div>
      )}
    </div>
  );
}
