import type { Complaint, ComplaintEvent } from './types';

const now = Date.now();
const hoursAgo = (hours: number) => new Date(now - hours * 3600_000).toISOString();

const event = (
  id: string,
  hours: number,
  type: string,
  status: ComplaintEvent['status'],
  actorRole: ComplaintEvent['actorRole'],
  actorName: string,
  message: string,
): ComplaintEvent => ({
  id,
  at: hoursAgo(hours),
  type,
  status,
  actorRole,
  actorName,
  message,
});

/**
 * Purely illustrative record used by the marketing pages to show the real
 * timeline component. It is never written to the database.
 */
export const demoComplaint: Complaint = {
  id: 'HC-2026-0004',
  title: 'Wi-Fi keeps dropping every evening in Block C corridor',
  category: 'internet',
  block: 'C',
  room: '210',
  location: 'C Block · Room 210',
  description:
    'Wi-Fi disappears for 10–15 minutes most evenings around 8 PM. Watched a lecture drop three times yesterday.',
  priority: 'medium',
  availability: 'Evenings, 7:00–9:00 PM',
  contactName: 'Aisha Verma',
  contactPhone: '+91 98765 12001',
  contactEmail: 'aisha.verma@lpu.in',
  studentId: 'usr_aisha',
  assignedTechnicianId: 'usr_sunita',
  assignedAt: hoursAgo(26),
  status: 'in_progress',
  createdAt: hoursAgo(30),
  updatedAt: hoursAgo(2),
  scheduledFor: hoursAgo(2),
  visitDurationHours: 2,
  expectedResolutionAt: new Date(now + 3600_000).toISOString(),
  resolvedAt: null,
  confirmedAt: null,
  cancelledAt: null,
  reopenCount: 0,
  photos: [],
  resolutionProof: null,
  feedback: null,
  isDemo: true,
  events: [
    event('e1', 30, 'submitted', 'submitted', 'student', 'Aisha Verma', 'Complaint submitted by student.'),
    event('e2', 29, 'review', 'under_review', 'warden', 'Meera Nair', 'Reviewed and routed to the network maintenance queue.'),
    event('e3', 26, 'assignment', 'assigned', 'warden', 'Meera Nair', 'Assigned to Sunita Devi (electrical / network points).'),
    event('e4', 24, 'accepted', 'assigned', 'technician', 'Sunita Devi', 'Technician accepted the job and will schedule a visit.'),
    event('e5', 20, 'schedule', 'scheduled', 'technician', 'Sunita Devi', 'Visit scheduled for today between 11:00 AM and 1:00 PM.'),
    event('e6', 2, 'start', 'in_progress', 'technician', 'Sunita Devi', 'Work started. Access point being tested on the third floor.'),
  ],
  technician: {
    id: 'usr_sunita',
    name: 'Sunita Devi',
    role: 'technician',
    email: 'sunita.devi@lpu.in',
    trade: 'Electrical',
    title: 'Electrician',
  },
  student: {
    id: 'usr_aisha',
    name: 'Aisha Verma',
    role: 'student',
    email: 'aisha.verma@lpu.in',
    block: 'C',
    room: '214',
  },
  isOverdue: false,
  resolutionHours: null,
  latestEvent: event('e6', 2, 'start', 'in_progress', 'technician', 'Sunita Devi', 'Work started. Access point being tested on the third floor.'),
  open: true,
};
