import type { Category, Priority, Status } from './types';

export type Tone = 'neutral' | 'info' | 'progress' | 'warning' | 'success' | 'danger' | 'closed';

export interface StatusMeta {
  label: string;
  short: string;
  tone: Tone;
  description: string;
}

export const STATUS_META: Record<Status, StatusMeta> = {
  submitted: {
    label: 'Submitted',
    short: 'Submitted',
    tone: 'neutral',
    description: 'Your complaint is in the warden queue.',
  },
  under_review: {
    label: 'Under review',
    short: 'Review',
    tone: 'info',
    description: 'A warden is reviewing the issue and choosing a technician.',
  },
  assigned: {
    label: 'Assigned',
    short: 'Assigned',
    tone: 'info',
    description: 'A technician owns this job and will propose a visit time.',
  },
  scheduled: {
    label: 'Visit scheduled',
    short: 'Scheduled',
    tone: 'progress',
    description: 'A visit time has been agreed and is on the technician calendar.',
  },
  in_progress: {
    label: 'In progress',
    short: 'In progress',
    tone: 'progress',
    description: 'The technician is on site working on it.',
  },
  resolved: {
    label: 'Awaiting your confirmation',
    short: 'Resolved',
    tone: 'success',
    description: 'Work is done with photo proof. Only you can close it.',
  },
  confirmed: {
    label: 'Closed',
    short: 'Closed',
    tone: 'closed',
    description: 'You confirmed the repair. This complaint is closed.',
  },
  awaiting_info: {
    label: 'Awaiting information',
    short: 'Awaiting info',
    tone: 'warning',
    description: 'The maintenance team needs something from you to continue.',
  },
  on_hold: {
    label: 'On hold',
    short: 'On hold',
    tone: 'warning',
    description: 'Work is paused. The reason is recorded in the timeline.',
  },
  reopened: {
    label: 'Reopened',
    short: 'Reopened',
    tone: 'danger',
    description: 'You reported that the problem persists. It is back in the queue.',
  },
  cancelled: {
    label: 'Cancelled',
    short: 'Cancelled',
    tone: 'neutral',
    description: 'This complaint was withdrawn or closed as a duplicate.',
  },
};

export interface CategoryMeta {
  label: string;
  hint: string;
  icon: 'zap' | 'droplet' | 'armchair' | 'door' | 'sparkles' | 'wifi' | 'help';
}

export const CATEGORY_META: Record<Category, CategoryMeta> = {
  electrical: { label: 'Electrical', hint: 'Lights, fans, sockets, geysers', icon: 'zap' },
  plumbing: { label: 'Plumbing', hint: 'Taps, drains, leaks, water supply', icon: 'droplet' },
  furniture: { label: 'Furniture', hint: 'Beds, tables, chairs, cupboards', icon: 'armchair' },
  windows_doors: { label: 'Windows & doors', hint: 'Locks, latches, glass, frames', icon: 'door' },
  cleaning: { label: 'Cleaning', hint: 'Corridors, washrooms, waste', icon: 'sparkles' },
  internet: { label: 'Internet', hint: 'Wi-Fi, LAN ports, routers', icon: 'wifi' },
  other: { label: 'Other', hint: 'Anything that does not fit above', icon: 'help' },
};

export interface PriorityMeta {
  label: string;
  tone: Tone;
  hint: string;
  sla: string;
}

export const PRIORITY_META: Record<Priority, PriorityMeta> = {
  low: { label: 'Low', tone: 'neutral', hint: 'Cosmetic or easily worked around', sla: 'Target: 4 days' },
  medium: { label: 'Medium', tone: 'info', hint: 'Uncomfortable, but the room is usable', sla: 'Target: 2 days' },
  high: { label: 'High', tone: 'warning', hint: 'Room or facility is hard to use', sla: 'Target: 1 day' },
  urgent: { label: 'Urgent', tone: 'danger', hint: 'Safety risk or complete loss of a facility', sla: 'Target: 8 hours' },
};

/**
 * Stage index on the canonical seven-step timeline.
 * Exceptional statuses map to the furthest step actually reached.
 */
export const STAGE_INDEX: Record<Status, number> = {
  submitted: 0,
  under_review: 1,
  assigned: 2,
  scheduled: 3,
  in_progress: 4,
  resolved: 5,
  confirmed: 6,
  awaiting_info: 2,
  on_hold: 3,
  reopened: 1,
  cancelled: 0,
};

export const TIMELINE_STAGES: { key: Status; label: string; caption: string }[] = [
  { key: 'submitted', label: 'Submitted', caption: 'Complaint registered' },
  { key: 'under_review', label: 'Under review', caption: 'Warden triage' },
  { key: 'assigned', label: 'Assigned', caption: 'Technician owns the job' },
  { key: 'scheduled', label: 'Scheduled', caption: 'Visit time agreed' },
  { key: 'in_progress', label: 'In progress', caption: 'Work on site' },
  { key: 'resolved', label: 'Resolved', caption: 'Proof uploaded' },
  { key: 'confirmed', label: 'Confirmed', caption: 'Closed by student' },
];

export const isTerminal = (status: Status): boolean =>
  status === 'confirmed' || status === 'cancelled';

export const isExceptional = (status: Status): boolean =>
  status === 'awaiting_info' || status === 'on_hold' || status === 'reopened';

export const statusLabel = (status: Status): string => STATUS_META[status]?.label ?? status;
