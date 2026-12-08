export type Role = 'student' | 'technician' | 'warden';

export type Status =
  | 'submitted'
  | 'under_review'
  | 'assigned'
  | 'scheduled'
  | 'in_progress'
  | 'resolved'
  | 'confirmed'
  | 'awaiting_info'
  | 'on_hold'
  | 'reopened'
  | 'cancelled';

export type Priority = 'low' | 'medium' | 'high' | 'urgent';

export type Category =
  | 'electrical'
  | 'plumbing'
  | 'furniture'
  | 'windows_doors'
  | 'cleaning'
  | 'internet'
  | 'other';

export interface User {
  id: string;
  name: string;
  role: Role;
  email: string;
  phone?: string | null;
  block?: string | null;
  room?: string | null;
  trade?: string | null;
  title?: string | null;
}

export interface ComplaintEvent {
  id: string;
  at: string;
  type: string;
  status: Status;
  actorRole: Role | 'system';
  actorName: string;
  message: string;
}

export interface Photo {
  id: string;
  url: string;
  name: string;
  kind: 'report' | 'resolution';
  at?: string;
  size?: number;
}

export interface ResolutionProof {
  note: string;
  at: string;
  photos: Photo[];
  technicianId?: string;
}

export interface Feedback {
  rating: number;
  comment: string;
  at: string;
}

export interface Complaint {
  id: string;
  title: string;
  category: Category;
  block: string;
  room: string;
  location: string;
  description: string;
  priority: Priority;
  availability: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  studentId: string;
  assignedTechnicianId: string | null;
  assignedAt: string | null;
  status: Status;
  createdAt: string;
  updatedAt: string;
  scheduledFor: string | null;
  visitDurationHours: number | null;
  expectedResolutionAt: string | null;
  resolvedAt: string | null;
  confirmedAt: string | null;
  cancelledAt: string | null;
  reopenCount: number;
  photos: Photo[];
  resolutionProof: ResolutionProof | null;
  feedback: Feedback | null;
  holdReason?: string | null;
  isDemo: boolean;
  events: ComplaintEvent[];
  technician: User | null;
  student: User | null;
  isOverdue: boolean;
  resolutionHours: number | null;
  latestEvent: ComplaintEvent | null;
  open: boolean;
}

/** Reduced shape returned by the public /api/track endpoint. */
export type TrackedComplaint = Partial<Complaint> & {
  id: string;
  title: string;
  status: Status;
  events: ComplaintEvent[];
  technician: { name: string; trade?: string | null } | null;
  studentName: string;
};

export interface AppNotification {
  id: string;
  userId: string;
  complaintId: string | null;
  title: string;
  body: string;
  kind: 'info' | 'success' | 'warning' | 'danger';
  at: string;
  read: boolean;
}

export interface Technician extends User {
  activeJobs: number;
  urgentJobs: number;
  completedJobs: number;
  workload: 'light' | 'balanced' | 'high';
}

export interface Analytics {
  total: number;
  unassigned: number;
  pending: number;
  active: number;
  onHold: number;
  resolved: number;
  confirmed: number;
  overdue: number;
  avgResolutionHours: number | null;
  firstTimeFixRate: number | null;
  avgRating: number | null;
  byStatus: Partial<Record<Status, number>>;
  byCategory: Partial<Record<Category, number>>;
  byBlock: Record<string, number>;
  technicians: Technician[];
  generatedAt: string;
}

export interface DemoAccount {
  id: string;
  name: string;
  role: Role;
  email: string;
  title: string | null;
}

export interface ComplaintFilters {
  status?: string;
  category?: string;
  priority?: string;
  block?: string;
  q?: string;
  technicianId?: string;
  mine?: string;
}
