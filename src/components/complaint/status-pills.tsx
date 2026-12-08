import {
  Armchair,
  CircleHelp,
  DoorClosed,
  Droplets,
  Sparkles,
  Wifi,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { Category, Priority, Status } from '../../lib/types';
import { CATEGORY_META, PRIORITY_META, STATUS_META } from '../../lib/catalog';
import { Badge } from '../ui/primitives';

const ICONS: Record<string, LucideIcon> = {
  zap: Zap,
  droplet: Droplets,
  armchair: Armchair,
  door: DoorClosed,
  sparkles: Sparkles,
  wifi: Wifi,
  help: CircleHelp,
};

export function CategoryIcon({
  category,
  className,
}: {
  category: Category;
  className?: string;
}) {
  const Icon = ICONS[CATEGORY_META[category]?.icon ?? 'help'] ?? CircleHelp;
  return <Icon className={className} aria-hidden />;
}

export function StatusBadge({
  status,
  className,
  dot = true,
}: {
  status: Status;
  className?: string;
  dot?: boolean;
}) {
  const meta = STATUS_META[status] ?? {
    label: status,
    tone: 'neutral' as const,
  };
  return (
    <Badge
      tone={meta.tone}
      dot={dot}
      pulse={status === 'in_progress'}
      className={className}
    >
      {meta.label}
    </Badge>
  );
}

export function PriorityBadge({
  priority,
  className,
  withLabel = true,
}: {
  priority: Priority;
  className?: string;
  withLabel?: boolean;
}) {
  const meta = PRIORITY_META[priority];
  return (
    <Badge tone={meta.tone} className={className}>
      {withLabel ? `${meta.label} priority` : meta.label}
    </Badge>
  );
}

export function CategoryBadge({ category }: { category: Category }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-2.5 py-0.5 text-[11.5px] font-medium text-muted">
      <CategoryIcon category={category} className="size-3" />
      {CATEGORY_META[category]?.label ?? category}
    </span>
  );
}
