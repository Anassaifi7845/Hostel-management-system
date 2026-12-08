import crypto from 'node:crypto';

/** Canonical complaint statuses used across API and UI. */
export const STATUS = {
  SUBMITTED: 'submitted',
  UNDER_REVIEW: 'under_review',
  ASSIGNED: 'assigned',
  SCHEDULED: 'scheduled',
  IN_PROGRESS: 'in_progress',
  RESOLVED: 'resolved',
  CONFIRMED: 'confirmed',
  AWAITING_INFO: 'awaiting_info',
  ON_HOLD: 'on_hold',
  REOPENED: 'reopened',
  CANCELLED: 'cancelled',
};

/** The happy path drawn as the student-facing timeline. */
export const TIMELINE = [
  STATUS.SUBMITTED,
  STATUS.UNDER_REVIEW,
  STATUS.ASSIGNED,
  STATUS.SCHEDULED,
  STATUS.IN_PROGRESS,
  STATUS.RESOLVED,
  STATUS.CONFIRMED,
];

/** Statuses that are still "live" for workload purposes. */
export const OPEN_STATUSES = [
  STATUS.SUBMITTED,
  STATUS.UNDER_REVIEW,
  STATUS.ASSIGNED,
  STATUS.SCHEDULED,
  STATUS.IN_PROGRESS,
  STATUS.REOPENED,
  STATUS.AWAITING_INFO,
  STATUS.ON_HOLD,
];

export const CLOSED_STATUSES = [STATUS.CONFIRMED, STATUS.CANCELLED];

export const CATEGORIES = [
  'electrical',
  'plumbing',
  'furniture',
  'windows_doors',
  'cleaning',
  'internet',
  'other',
];

export const PRIORITIES = ['low', 'medium', 'high', 'urgent'];

export const PRIORITY_HOURS = { low: 96, high: 24, medium: 48, urgent: 8 };
export const PRIORITY_WEIGHT = { low: 1, medium: 2, high: 3, urgent: 4 };

export const IMPACT_HINT = {
  low: 'Cosmetic or easily worked around',
  medium: 'Uncomfortable, but the room is usable',
  high: 'Room or facility is hard to use',
  urgent: 'Safety risk or complete loss of a facility',
};

export const newId = () => crypto.randomUUID();
export const nowIso = () => new Date().toISOString();
export const isoShift = (baseIso, { hours = 0, minutes = 0 } = {}) =>
  new Date(new Date(baseIso).getTime() + hours * 3600_000 + minutes * 60_000).toISOString();
export const addHours = (iso, hours) => isoShift(iso, { hours });

/** Next human-readable complaint reference, e.g. HC-2026-0014. */
export function nextComplaintId(db) {
  const year = new Date().getFullYear();
  const prefix = `HC-${year}-`;
  const highest = db.complaints
    .map((c) => (c.id.startsWith(prefix) ? Number.parseInt(c.id.slice(prefix.length), 10) : 0))
    .filter((n) => Number.isFinite(n))
    .reduce((max, n) => Math.max(max, n), 0);
  return `${prefix}${String(highest + 1).padStart(4, '0')}`;
}

export function userById(db, id) {
  return db.users.find((u) => u.id === id) || null;
}

export function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    role: user.role,
    email: user.email,
    phone: user.phone || null,
    block: user.block || null,
    room: user.room || null,
    trade: user.trade || null,
    title: user.title || null,
  };
}

/** Append an immutable audit entry to a complaint. */
export function pushEvent(complaint, { type, status, actor, message, at }) {
  const event = {
    id: newId(),
    at: at || nowIso(),
    type,
    status: status || complaint.status,
    actorRole: actor?.role || 'system',
    actorName: actor?.name || 'Hostel Care',
    message,
  };
  complaint.events.push(event);
  complaint.updatedAt = event.at;
  return event;
}

/** Create an in-app notification for one user. */
export function notify(db, { userId, complaintId, title, body, kind = 'info' }) {
  if (!userId) return;
  db.notifications.unshift({
    id: newId(),
    userId,
    complaintId: complaintId || null,
    title,
    body,
    kind,
    at: nowIso(),
    read: false,
  });
  // Keep the demo database bounded.
  if (db.notifications.length > 250) db.notifications.length = 250;
}

/** Compute a derived, display-oriented view of a complaint. */
export function decorateComplaint(db, complaint) {
  const tech = complaint.assignedTechnicianId
    ? userById(db, complaint.assignedTechnicianId)
    : null;
  const student = userById(db, complaint.studentId);
  const isOverdue =
    !!complaint.expectedResolutionAt &&
    new Date(complaint.expectedResolutionAt).getTime() < Date.now() &&
    ![STATUS.RESOLVED, STATUS.CONFIRMED, STATUS.CANCELLED].includes(complaint.status);

  const resolutionHours = complaint.resolvedAt
    ? (new Date(complaint.resolvedAt).getTime() - new Date(complaint.createdAt).getTime()) /
      3600_000
    : null;

  return {
    ...complaint,
    technician: publicUser(tech),
    student: publicUser(student),
    isOverdue,
    resolutionHours,
    latestEvent: complaint.events[complaint.events.length - 1] || null,
    open: OPEN_STATUSES.includes(complaint.status),
  };
}

/** Aggregate metrics. Everything is derived from recorded events, never invented. */
export function buildAnalytics(db) {
  const complaints = db.complaints;
  const total = complaints.length;
  const byStatus = {};
  const byCategory = {};
  const byBlock = {};

  for (const c of complaints) {
    byStatus[c.status] = (byStatus[c.status] || 0) + 1;
    byCategory[c.category] = (byCategory[c.category] || 0) + 1;
    byBlock[c.block] = (byBlock[c.block] || 0) + 1;
  }

  const resolvedLike = complaints.filter((c) =>
    [STATUS.RESOLVED, STATUS.CONFIRMED].includes(c.status),
  );
  const resolvedOnly = complaints.filter((c) => c.status === STATUS.CONFIRMED);
  const durations = resolvedLike
    .filter((c) => c.resolvedAt)
    .map((c) => (new Date(c.resolvedAt) - new Date(c.createdAt)) / 3600_000);

  const avgResolutionHours = durations.length
    ? Math.round((durations.reduce((a, b) => a + b, 0) / durations.length) * 10) / 10
    : null;

  // First-time fix: complaints closed by the student without ever being reopened.
  const confirmedCount = resolvedOnly.length;
  const firstTimeFixCount = resolvedOnly.filter((c) => (c.reopenCount || 0) === 0).length;
  const firstTimeFixRate = confirmedCount
    ? Math.round((firstTimeFixCount / confirmedCount) * 100)
    : null;

  const confirmedWithFeedback = resolvedOnly.filter((c) => c.feedback);
  const avgRating = confirmedWithFeedback.length
    ? Math.round(
        (confirmedWithFeedback.reduce((a, c) => a + c.feedback.rating, 0) /
          confirmedWithFeedback.length) *
          10,
      ) / 10
    : null;

  const now = Date.now();
  const overdue = complaints.filter(
    (c) =>
      c.expectedResolutionAt &&
      new Date(c.expectedResolutionAt).getTime() < now &&
      ![STATUS.RESOLVED, STATUS.CONFIRMED, STATUS.CANCELLED].includes(c.status),
  ).length;

  const technicians = db.users
    .filter((u) => u.role === 'technician')
    .map((u) => {
      const load = complaints.filter(
        (c) => c.assignedTechnicianId === u.id && OPEN_STATUSES.includes(c.status),
      );
      const done = complaints.filter(
        (c) => c.assignedTechnicianId === u.id && c.status === STATUS.CONFIRMED,
      );
      const busyHours = load.length * 2;
      return {
        ...publicUser(u),
        activeJobs: load.length,
        urgentJobs: load.filter((c) => c.priority === 'urgent' || c.priority === 'high').length,
        completedJobs: done.length,
        workload: busyHours > 24 ? 'high' : busyHours > 12 ? 'balanced' : 'light',
      };
    })
    .sort((a, b) => a.activeJobs - b.activeJobs);

  return {
    total,
    unassigned: complaints.filter((c) =>
      [STATUS.SUBMITTED, STATUS.UNDER_REVIEW, STATUS.REOPENED].includes(c.status),
    ).length,
    pending: complaints.filter((c) =>
      [STATUS.ASSIGNED, STATUS.SCHEDULED, STATUS.AWAITING_INFO].includes(c.status),
    ).length,
    active: complaints.filter((c) => c.status === STATUS.IN_PROGRESS).length,
    onHold: complaints.filter((c) => c.status === STATUS.ON_HOLD).length,
    resolved: complaints.filter((c) => c.status === STATUS.RESOLVED).length,
    confirmed: confirmedCount,
    overdue,
    avgResolutionHours,
    firstTimeFixRate,
    avgRating,
    byStatus,
    byCategory,
    byBlock,
    technicians,
    generatedAt: nowIso(),
  };
}
