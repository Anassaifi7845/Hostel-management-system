import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { readDb, mutate, UPLOAD_DIR } from './db.js';
import {
  STATUS,
  CATEGORIES,
  PRIORITIES,
  OPEN_STATUSES,
  newId,
  nowIso,
  addHours,
  nextComplaintId,
  pushEvent,
  notify,
  publicUser,
  decorateComplaint,
  buildAnalytics,
  userById,
} from './lifecycle.js';
import { verifyPassword } from './hash.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(here, '..', 'dist');
const PORT = Number(process.env.PORT || 5174);
const BLOCKS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
const TOKEN_TTL_MS = 7 * 24 * 3600_000;

const app = express();
app.disable('x-powered-by');
app.use(cors());
app.use(express.json({ limit: '1mb' }));

fs.mkdirSync(UPLOAD_DIR, { recursive: true });
app.use(
  '/uploads',
  express.static(UPLOAD_DIR, {
    maxAge: '1h',
    setHeaders(res) {
      res.setHeader('X-Content-Type-Options', 'nosniff');
    },
  }),
);

/* ------------------------------------------------------------------ */
/* Uploads                                                             */
/* ------------------------------------------------------------------ */

const ALLOWED_IMAGE = new Map([
  ['image/png', '.png'],
  ['image/jpeg', '.jpg'],
  ['image/webp', '.webp'],
  ['image/gif', '.gif'],
]);

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
    filename: (_req, file, cb) => {
      const ext = ALLOWED_IMAGE.get(file.mimetype) || '.bin';
      cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 4 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE.has(file.mimetype)) {
      cb(Object.assign(new Error('Only PNG, JPEG, WebP or GIF images are allowed.'), { status: 400 }));
      return;
    }
    cb(null, true);
  },
});

function photoRecords(files, kind) {
  return (files || []).map((f) => ({
    id: newId(),
    url: `/uploads/${f.filename}`,
    name: f.originalname || f.filename,
    kind,
    size: f.size,
    at: nowIso(),
  }));
}

/* ------------------------------------------------------------------ */
/* Auth (demo sessions — see README)                                   */
/* ------------------------------------------------------------------ */

function issueSession(db, userId) {
  const token = crypto.randomBytes(24).toString('hex');
  const now = Date.now();
  for (const [key, session] of Object.entries(db.sessions)) {
    if (new Date(session.expiresAt).getTime() < now) delete db.sessions[key];
  }
  db.sessions[token] = {
    userId,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + TOKEN_TTL_MS).toISOString(),
  };
  return token;
}

function sessionUser(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return null;
  const db = readDb();
  const session = db.sessions[token];
  if (!session) return null;
  if (new Date(session.expiresAt).getTime() < Date.now()) return null;
  return { user: userById(db, session.userId), token };
}

function requireAuth(req, res, next) {
  const found = sessionUser(req);
  if (!found?.user) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }
  req.user = found.user;
  req.db = readDb();
  next();
}

const requireRole =
  (...roles) =>
  (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Your role does not have access to this action.' });
      return;
    }
    next();
  };

/** Students may only see their own complaints; technicians their assigned work. */
function canView(user, complaint) {
  if (user.role === 'warden') return true;
  if (user.role === 'student') return complaint.studentId === user.id;
  return complaint.assignedTechnicianId === user.id;
}

function visibleComplaints(db, user) {
  if (user.role === 'warden') return db.complaints;
  if (user.role === 'student') return db.complaints.filter((c) => c.studentId === user.id);
  return db.complaints.filter((c) => c.assignedTechnicianId === user.id);
}

/* ------------------------------------------------------------------ */
/* Validation                                                          */
/* ------------------------------------------------------------------ */

const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || '').trim());
const phoneOk = (v) => /^[+()\-\s\d]{7,20}$/.test(String(v || '').trim());

function validateComplaint(body) {
  const fields = {};
  const title = String(body.title || '').trim();
  const description = String(body.description || '').trim();
  const room = String(body.room || '').trim();
  const availability = String(body.availability || '').trim();
  const contactPhone = String(body.contactPhone || '').trim();
  const contactEmail = String(body.contactEmail || '').trim();

  if (title.length < 6) fields.title = 'Give the issue a title of at least 6 characters.';
  if (title.length > 120) fields.title = 'Keep the title under 120 characters.';
  if (description.length < 20) fields.description = 'Describe the issue in at least 20 characters.';
  if (description.length > 2000) fields.description = 'Keep the description under 2000 characters.';
  if (!CATEGORIES.includes(body.category)) fields.category = 'Choose an issue category.';
  if (!BLOCKS.includes(body.block)) fields.block = 'Choose a valid hostel block.';
  if (!room) fields.room = 'Room number is required.';
  if (room.length > 24) fields.room = 'Room number looks too long.';
  if (!PRIORITIES.includes(body.priority)) fields.priority = 'Choose a priority level.';
  if (availability.length > 160) fields.availability = 'Keep availability under 160 characters.';
  if (!phoneOk(contactPhone)) fields.contactPhone = 'Enter a contact number we can reach you on.';
  if (!emailOk(contactEmail)) fields.contactEmail = 'Enter a valid email address.';

  return { fields, clean: { title, description, room, availability, contactPhone, contactEmail } };
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function findComplaint(db, id) {
  return db.complaints.find((c) => c.id.toUpperCase() === String(id).toUpperCase());
}

const wardenIds = (db) => db.users.filter((u) => u.role === 'warden').map((u) => u.id);

/** Reject a status change that does not make sense from the current state. */
function guard(req, res, allowed) {
  const complaint = findComplaint(req.db, req.params.id);
  if (!complaint) {
    res.status(404).json({ error: 'Complaint not found.' });
    return null;
  }
  if (!canView(req.user, complaint)) {
    res.status(403).json({ error: 'You do not have access to this complaint.' });
    return null;
  }
  if (!allowed.includes(complaint.status)) {
    res.status(409).json({
      error: `This action is not available while the complaint is "${complaint.status.replace(/_/g, ' ')}".`,
    });
    return null;
  }
  return complaint;
}

/* ------------------------------------------------------------------ */
/* Routes: health + auth                                               */
/* ------------------------------------------------------------------ */

app.get('/api/health', (_req, res) => {
  const db = readDb();
  res.json({
    ok: true,
    demo: true,
    records: db.complaints.length,
    seededAt: db.meta?.seededAt || null,
    storage: 'server/data/db.json',
  });
});

app.post('/api/auth/login', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const db = readDb();
  const user = db.users.find((u) => u.email.toLowerCase() === email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    res.status(401).json({ error: 'That email and password combination did not match.' });
    return;
  }
  const token = mutate((d) => issueSession(d, user.id));
  res.json({ token, user: publicUser(user) });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

app.post('/api/auth/logout', requireAuth, (req, res) => {
  mutate((db) => {
    delete db.sessions[req.token || ''];
  });
  res.json({ ok: true });
});

/** Demo convenience: the login screen offers one-click demo accounts. */
app.get('/api/auth/demo-accounts', (_req, res) => {
  const db = readDb();
  res.json({
    demo: true,
    password: 'demo1234',
    accounts: db.users
      .filter((u) => u.role !== 'admin')
      .map((u) => ({
        id: u.id,
        name: u.name,
        role: u.role,
        email: u.email,
        title: u.title || u.trade || null,
      })),
  });
});

/* ------------------------------------------------------------------ */
/* Routes: complaints                                                  */
/* ------------------------------------------------------------------ */

app.get('/api/complaints', requireAuth, (req, res) => {
  const db = req.db;
  const { status, category, priority, block, q, technicianId, mine } = req.query;
  let list = visibleComplaints(db, req.user);

  if (mine === '1' && req.user.role === 'student') {
    list = list.filter((c) => c.studentId === req.user.id);
  }
  if (status) {
    const wanted = String(status).split(',').filter(Boolean);
    if (wanted.includes('open')) list = list.filter((c) => OPEN_STATUSES.includes(c.status));
    else list = list.filter((c) => wanted.includes(c.status));
  }
  if (category) list = list.filter((c) => c.category === category);
  if (priority) list = list.filter((c) => c.priority === priority);
  if (block) list = list.filter((c) => c.block === block);
  if (technicianId) list = list.filter((c) => c.assignedTechnicianId === technicianId);
  if (q) {
    const needle = String(q).toLowerCase();
    list = list.filter(
      (c) =>
        c.id.toLowerCase().includes(needle) ||
        c.title.toLowerCase().includes(needle) ||
        c.description.toLowerCase().includes(needle) ||
        `${c.block}${c.room}`.toLowerCase().includes(needle),
    );
  }

  const sorted = [...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ complaints: sorted.map((c) => decorateComplaint(db, c)) });
});

app.get('/api/complaints/:id', requireAuth, (req, res) => {
  const db = req.db;
  const complaint = findComplaint(db, req.params.id);
  if (!complaint) {
    res.status(404).json({ error: 'Complaint not found.' });
    return;
  }
  if (!canView(req.user, complaint)) {
    res.status(403).json({ error: 'You do not have access to this complaint.' });
    return;
  }
  res.json({ complaint: decorateComplaint(db, complaint) });
});

/** Public sample IDs so the tracking screen can offer one-click examples. */
app.get('/api/track/samples', (_req, res) => {
  const db = readDb();
  const ids = [...db.complaints]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 4)
    .map((c) => c.id);
  res.json({ ids });
});

/** Public tracking by complaint ID — deliberately minimal, no contact details. */
app.get('/api/track/:id', (req, res) => {
  const db = readDb();
  const complaint = findComplaint(db, req.params.id);
  if (!complaint) {
    res.status(404).json({ error: 'No complaint found with that ID. Check the ID and try again.' });
    return;
  }
  const d = decorateComplaint(db, complaint);
  res.json({
    complaint: {
      id: d.id,
      title: d.title,
      category: d.category,
      block: d.block,
      room: d.room,
      priority: d.priority,
      status: d.status,
      createdAt: d.createdAt,
      updatedAt: d.updatedAt,
      scheduledFor: d.scheduledFor,
      expectedResolutionAt: d.expectedResolutionAt,
      resolvedAt: d.resolvedAt,
      confirmedAt: d.confirmedAt,
      reopenCount: d.reopenCount,
      isOverdue: d.isOverdue,
      technician: d.technician ? { name: d.technician.name, trade: d.technician.trade } : null,
      studentName: d.student?.name || 'Student',
      events: d.events,
      resolutionProof: d.resolutionProof,
      feedback: d.feedback,
    },
  });
});

app.post('/api/complaints', requireAuth, upload.array('photos', 4), (req, res) => {
  const body = req.body || {};
  if (req.user.role === 'technician') {
    res.status(403).json({ error: 'Technicians cannot file complaints from this account.' });
    return;
  }
  const { fields, clean } = validateComplaint(body);
  if (Object.keys(fields).length) {
    res.status(400).json({ error: 'Please fix the highlighted fields.', fields });
    return;
  }

  const studentId =
    req.user.role === 'student' ? req.user.id : String(body.studentId || '') || req.user.id;

  const created = mutate((db) => {
    const student = userById(db, studentId) || req.user;
    const id = nextComplaintId(db);
    const createdAt = nowIso();
    const durationMatch = /^(\d{1,2})(?::\d{2})?$/.exec(String(body.visitDurationHours || ''));
    const complaint = {
      id,
      title: clean.title,
      category: body.category,
      block: body.block,
      room: clean.room,
      location: `${body.block} Block · Room ${clean.room}`,
      description: clean.description,
      priority: body.priority,
      availability: clean.availability || 'No preference given',
      contactName: String(body.contactName || student.name).trim().slice(0, 80),
      contactPhone: clean.contactPhone,
      contactEmail: clean.contactEmail,
      studentId: student.id,
      assignedTechnicianId: null,
      assignedAt: null,
      status: STATUS.SUBMITTED,
      createdAt,
      updatedAt: createdAt,
      scheduledFor: null,
      visitDurationHours: durationMatch ? Number(durationMatch[1]) : null,
      expectedResolutionAt: null,
      resolvedAt: null,
      confirmedAt: null,
      cancelledAt: null,
      reopenCount: 0,
      photos: photoRecords(req.files, 'report'),
      resolutionProof: null,
      feedback: null,
      isDemo: true,
      events: [],
    };

    pushEvent(complaint, {
      type: 'submitted',
      status: STATUS.SUBMITTED,
      actor: student,
      message: 'Complaint submitted and added to the warden queue.',
      at: createdAt,
    });

    db.complaints.push(complaint);

    for (const wardenId of wardenIds(db)) {
      notify(db, {
        userId: wardenId,
        complaintId: complaint.id,
        title: 'New complaint received',
        body: `${complaint.id} · ${complaint.title} (${complaint.priority} priority)`,
        kind: complaint.priority === 'urgent' ? 'danger' : 'info',
      });
    }
    return complaint;
  });

  res.status(201).json({ complaint: decorateComplaint(readDb(), created) });
});

app.post('/api/complaints/:id/review', requireAuth, requireRole('warden'), (req, res) => {
  const complaint = guard(req, res, [STATUS.SUBMITTED, STATUS.REOPENED]);
  if (!complaint) return;
  const message = String(req.body?.note || '').trim();
  mutate((db) => {
    complaint.status = STATUS.UNDER_REVIEW;
    pushEvent(complaint, {
      type: 'review',
      status: STATUS.UNDER_REVIEW,
      actor: req.user,
      message: message || 'Warden reviewed the complaint and is preparing an assignment.',
    });
    notify(db, {
      userId: complaint.studentId,
      complaintId: complaint.id,
      title: 'Complaint under review',
      body: `${complaint.id} is being reviewed by the warden.`,
      kind: 'info',
    });
  });
  res.json({ complaint: decorateComplaint(readDb(), complaint) });
});

app.post('/api/complaints/:id/assign', requireAuth, requireRole('warden'), (req, res) => {
  const complaint = guard(req, res, [
    STATUS.SUBMITTED,
    STATUS.UNDER_REVIEW,
    STATUS.REOPENED,
    STATUS.AWAITING_INFO,
    STATUS.ON_HOLD,
    STATUS.ASSIGNED,
    STATUS.SCHEDULED,
  ]);
  if (!complaint) return;
  const tech = userById(req.db, String(req.body?.technicianId || ''));
  if (!tech || tech.role !== 'technician') {
    res.status(400).json({ error: 'Choose a technician to assign this job to.' });
    return;
  }
  const note = String(req.body?.note || '').trim();

  mutate((db) => {
    complaint.assignedTechnicianId = tech.id;
    complaint.assignedAt = nowIso();
    complaint.status = STATUS.ASSIGNED;
    if (tech.trade && !complaint.suggestedTrade) complaint.suggestedTrade = tech.trade;
    pushEvent(complaint, {
      type: 'assignment',
      status: STATUS.ASSIGNED,
      actor: req.user,
      message: note
        ? `Assigned to ${tech.name} (${tech.trade || 'maintenance'}). ${note}`
        : `Assigned to ${tech.name} (${tech.trade || 'maintenance'}). Awaiting technician acceptance.`,
    });
    notify(db, {
      userId: complaint.studentId,
      complaintId: complaint.id,
      title: 'Technician assigned',
      body: `${tech.name} has been assigned to ${complaint.id}.`,
      kind: 'info',
    });
    notify(db, {
      userId: tech.id,
      complaintId: complaint.id,
      title: 'New job assigned to you',
      body: `${complaint.id} · ${complaint.title} — ${complaint.block} Block, Room ${complaint.room}`,
      kind: complaint.priority === 'urgent' ? 'danger' : 'info',
    });
  });

  res.json({ complaint: decorateComplaint(readDb(), complaint) });
});

app.post('/api/complaints/:id/accept', requireAuth, requireRole('technician'), (req, res) => {
  const complaint = guard(req, res, [STATUS.ASSIGNED]);
  if (!complaint) return;
  if (complaint.assignedTechnicianId !== req.user.id) {
    res.status(403).json({ error: 'This job is not assigned to you.' });
    return;
  }
  mutate((db) => {
    pushEvent(complaint, {
      type: 'accepted',
      status: STATUS.ASSIGNED,
      actor: req.user,
      message: 'Technician accepted the job and will schedule a visit.',
    });
    notify(db, {
      userId: complaint.studentId,
      complaintId: complaint.id,
      title: 'Technician accepted the job',
      body: `${req.user.name} accepted ${complaint.id} and will propose a visit time.`,
      kind: 'info',
    });
  });
  res.json({ complaint: decorateComplaint(readDb(), complaint) });
});

app.post('/api/complaints/:id/schedule', requireAuth, (req, res) => {
  if (!['technician', 'warden'].includes(req.user.role)) {
    res.status(403).json({ error: 'Only technicians or wardens can schedule visits.' });
    return;
  }
  const complaint = guard(req, res, [
    STATUS.ASSIGNED,
    STATUS.SCHEDULED,
    STATUS.IN_PROGRESS,
    STATUS.AWAITING_INFO,
  ]);
  if (!complaint) return;
  if (req.user.role === 'technician' && complaint.assignedTechnicianId !== req.user.id) {
    res.status(403).json({ error: 'This job is not assigned to you.' });
    return;
  }

  const when = new Date(String(req.body?.scheduledFor || ''));
  if (Number.isNaN(when.getTime())) {
    res.status(400).json({ error: 'Pick a valid visit date and time.' });
    return;
  }
  const hours = Number(req.body?.durationHours);
  const duration = [1, 2, 3, 4, 6, 8].includes(hours) ? hours : 2;
  const note = String(req.body?.note || '').trim();
  const rescheduled = complaint.status === STATUS.SCHEDULED;

  mutate((db) => {
    complaint.scheduledFor = when.toISOString();
    complaint.visitDurationHours = duration;
    complaint.expectedResolutionAt = addHours(when.toISOString(), duration);
    complaint.status = STATUS.SCHEDULED;
    pushEvent(complaint, {
      type: rescheduled ? 'reschedule' : 'schedule',
      status: STATUS.SCHEDULED,
      actor: req.user,
      message:
        (rescheduled ? 'Visit rescheduled for ' : 'Visit scheduled for ') +
        `${when.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })} ` +
        `(about ${duration}h on site).` +
        (note ? ` ${note}` : ''),
    });
    notify(db, {
      userId: complaint.studentId,
      complaintId: complaint.id,
      title: rescheduled ? 'Visit rescheduled' : 'Visit scheduled',
      body: `${complaint.id} — technician visit on ${when.toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })}.`,
      kind: 'info',
    });
  });

  res.json({ complaint: decorateComplaint(readDb(), complaint) });
});

app.post('/api/complaints/:id/start', requireAuth, requireRole('technician'), (req, res) => {
  const complaint = guard(req, res, [STATUS.SCHEDULED, STATUS.ASSIGNED, STATUS.REOPENED]);
  if (!complaint) return;
  if (complaint.assignedTechnicianId !== req.user.id) {
    res.status(403).json({ error: 'This job is not assigned to you.' });
    return;
  }
  const note = String(req.body?.note || '').trim();
  mutate((db) => {
    complaint.status = STATUS.IN_PROGRESS;
    pushEvent(complaint, {
      type: 'start',
      status: STATUS.IN_PROGRESS,
      actor: req.user,
      message: note ? `Work started. ${note}` : 'Work started on site.',
    });
    notify(db, {
      userId: complaint.studentId,
      complaintId: complaint.id,
      title: 'Work has started',
      body: `${req.user.name} has started work on ${complaint.id}.`,
      kind: 'info',
    });
  });
  res.json({ complaint: decorateComplaint(readDb(), complaint) });
});

app.post('/api/complaints/:id/notes', requireAuth, (req, res) => {
  if (!['technician', 'warden'].includes(req.user.role)) {
    res.status(403).json({ error: 'Only technicians or wardens can add progress notes.' });
    return;
  }
  const complaint = guard(req, res, OPEN_STATUSES);
  if (!complaint) return;
  if (req.user.role === 'technician' && complaint.assignedTechnicianId !== req.user.id) {
    res.status(403).json({ error: 'This job is not assigned to you.' });
    return;
  }
  const message = String(req.body?.message || '').trim();
  if (message.length < 3) {
    res.status(400).json({ error: 'Write a short progress note before saving.' });
    return;
  }
  mutate((db) => {
    pushEvent(complaint, {
      type: 'note',
      status: complaint.status,
      actor: req.user,
      message: message.slice(0, 500),
    });
    notify(db, {
      userId: complaint.studentId,
      complaintId: complaint.id,
      title: 'New progress update',
      body: `${complaint.id} — ${message.slice(0, 160)}`,
      kind: 'info',
    });
  });
  res.json({ complaint: decorateComplaint(readDb(), complaint) });
});

app.post('/api/complaints/:id/hold', requireAuth, (req, res) => {
  if (!['technician', 'warden'].includes(req.user.role)) {
    res.status(403).json({ error: 'Only technicians or wardens can pause work.' });
    return;
  }
  const complaint = guard(req, res, [STATUS.ASSIGNED, STATUS.SCHEDULED, STATUS.IN_PROGRESS]);
  if (!complaint) return;
  const reason = String(req.body?.reason || '').trim();
  if (reason.length < 5) {
    res.status(400).json({ error: 'Explain briefly why the work cannot continue.' });
    return;
  }
  mutate((db) => {
    complaint.status = STATUS.ON_HOLD;
    complaint.holdReason = reason;
    pushEvent(complaint, {
      type: 'hold',
      status: STATUS.ON_HOLD,
      actor: req.user,
      message: `On hold: ${reason}`,
    });
    notify(db, {
      userId: complaint.studentId,
      complaintId: complaint.id,
      title: 'Work paused on your complaint',
      body: `${complaint.id} is on hold: ${reason}`,
      kind: 'warning',
    });
    for (const id of wardenIds(db)) {
      notify(db, {
        userId: id,
        complaintId: complaint.id,
        title: 'Job placed on hold',
        body: `${complaint.id} — ${reason}`,
        kind: 'warning',
      });
    }
  });
  res.json({ complaint: decorateComplaint(readDb(), complaint) });
});

app.post('/api/complaints/:id/resume', requireAuth, (req, res) => {
  if (!['technician', 'warden'].includes(req.user.role)) {
    res.status(403).json({ error: 'Only technicians or wardens can resume work.' });
    return;
  }
  const complaint = guard(req, res, [STATUS.ON_HOLD, STATUS.AWAITING_INFO]);
  if (!complaint) return;
  const note = String(req.body?.note || '').trim();
  mutate((db) => {
    complaint.status = complaint.scheduledFor ? STATUS.SCHEDULED : STATUS.IN_PROGRESS;
    complaint.holdReason = null;
    pushEvent(complaint, {
      type: 'resume',
      status: complaint.status,
      actor: req.user,
      message: note ? `Work resumed. ${note}` : 'Work resumed.',
    });
    notify(db, {
      userId: complaint.studentId,
      complaintId: complaint.id,
      title: 'Work resumed',
      body: `${complaint.id} is active again.`,
      kind: 'info',
    });
  });
  res.json({ complaint: decorateComplaint(readDb(), complaint) });
});

app.post('/api/complaints/:id/request-info', requireAuth, (req, res) => {
  if (!['technician', 'warden'].includes(req.user.role)) {
    res.status(403).json({ error: 'Only technicians or wardens can request more information.' });
    return;
  }
  const complaint = guard(req, res, [STATUS.ASSIGNED, STATUS.SCHEDULED, STATUS.IN_PROGRESS, STATUS.UNDER_REVIEW]);
  if (!complaint) return;
  const message = String(req.body?.message || '').trim();
  if (message.length < 5) {
    res.status(400).json({ error: 'Say what information you need from the student.' });
    return;
  }
  mutate((db) => {
    complaint.status = STATUS.AWAITING_INFO;
    pushEvent(complaint, {
      type: 'info_request',
      status: STATUS.AWAITING_INFO,
      actor: req.user,
      message: `More information needed: ${message}`,
    });
    notify(db, {
      userId: complaint.studentId,
      complaintId: complaint.id,
      title: 'More information needed',
      body: `${complaint.id} — ${message}`,
      kind: 'warning',
    });
  });
  res.json({ complaint: decorateComplaint(readDb(), complaint) });
});

app.post('/api/complaints/:id/resolve', requireAuth, requireRole('technician', 'warden'), upload.array('photos', 4), (req, res) => {
  const complaint = guard(req, res, [STATUS.IN_PROGRESS, STATUS.SCHEDULED, STATUS.ON_HOLD]);
  if (!complaint) return;
  if (req.user.role === 'technician' && complaint.assignedTechnicianId !== req.user.id) {
    res.status(403).json({ error: 'This job is not assigned to you.' });
    return;
  }
  const note = String(req.body?.note || '').trim();
  if (note.length < 10) {
    res.status(400).json({ error: 'Describe what was done before marking the job resolved.' });
    return;
  }
  const photos = photoRecords(req.files, 'resolution');
  if (!photos.length) {
    res.status(400).json({ error: 'Upload at least one photo as proof of completion.' });
    return;
  }

  mutate((db) => {
    complaint.status = STATUS.RESOLVED;
    complaint.resolvedAt = nowIso();
    complaint.resolutionProof = { note, at: complaint.resolvedAt, photos, technicianId: req.user.id };
    pushEvent(complaint, {
      type: 'resolve',
      status: STATUS.RESOLVED,
      actor: req.user,
      message: `Work completed: ${note} Photo proof uploaded. Awaiting student confirmation.`,
    });
    notify(db, {
      userId: complaint.studentId,
      complaintId: complaint.id,
      title: 'Resolution ready for your confirmation',
      body: `${complaint.id} — ${req.user.name} marked the job resolved. Please confirm or reopen.`,
      kind: 'success',
    });
  });

  res.json({ complaint: decorateComplaint(readDb(), complaint) });
});

app.post('/api/complaints/:id/confirm', requireAuth, requireRole('student'), (req, res) => {
  const complaint = guard(req, res, [STATUS.RESOLVED]);
  if (!complaint) return;
  if (complaint.studentId !== req.user.id) {
    res.status(403).json({ error: 'Only the student who filed this complaint can confirm it.' });
    return;
  }
  const rating = Number(req.body?.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    res.status(400).json({ error: 'Choose a satisfaction rating from 1 to 5.' });
    return;
  }
  const comment = String(req.body?.comment || '').trim().slice(0, 500);

  mutate((db) => {
    complaint.status = STATUS.CONFIRMED;
    complaint.confirmedAt = nowIso();
    complaint.feedback = { rating, comment, at: complaint.confirmedAt };
    pushEvent(complaint, {
      type: 'confirm',
      status: STATUS.CONFIRMED,
      actor: req.user,
      message: `Student confirmed the repair and rated it ${rating}/5.${comment ? ` "${comment}"` : ''}`,
    });
    notify(db, {
      userId: complaint.assignedTechnicianId,
      complaintId: complaint.id,
      title: 'Student confirmed the repair',
      body: `${complaint.id} closed with a ${rating}/5 rating.`,
      kind: 'success',
    });
    for (const id of wardenIds(db)) {
      notify(db, {
        userId: id,
        complaintId: complaint.id,
        title: 'Complaint closed',
        body: `${complaint.id} confirmed by the student (${rating}/5).`,
        kind: 'success',
      });
    }
  });

  res.json({ complaint: decorateComplaint(readDb(), complaint) });
});

app.post('/api/complaints/:id/reopen', requireAuth, requireRole('student'), (req, res) => {
  const complaint = guard(req, res, [STATUS.RESOLVED, STATUS.CONFIRMED]);
  if (!complaint) return;
  if (complaint.studentId !== req.user.id) {
    res.status(403).json({ error: 'Only the student who filed this complaint can reopen it.' });
    return;
  }
  const reason = String(req.body?.reason || '').trim();
  if (reason.length < 10) {
    res.status(400).json({ error: 'Tell us what is still wrong (at least 10 characters).' });
    return;
  }

  mutate((db) => {
    complaint.status = STATUS.REOPENED;
    complaint.reopenCount = (complaint.reopenCount || 0) + 1;
    complaint.confirmedAt = null;
    complaint.resolvedAt = null;
    complaint.pendingReopenReason = reason;
    pushEvent(complaint, {
      type: 'reopen',
      status: STATUS.REOPENED,
      actor: req.user,
      message: `Reopened by student: ${reason}`,
    });
    notify(db, {
      userId: complaint.assignedTechnicianId,
      complaintId: complaint.id,
      title: 'Complaint reopened by student',
      body: `${complaint.id} — ${reason}`,
      kind: 'danger',
    });
    for (const id of wardenIds(db)) {
      notify(db, {
        userId: id,
        complaintId: complaint.id,
        title: 'Complaint reopened',
        body: `${complaint.id} reopened: ${reason}`,
        kind: 'danger',
      });
    }
  });

  res.json({ complaint: decorateComplaint(readDb(), complaint) });
});

app.post('/api/complaints/:id/cancel', requireAuth, (req, res) => {
  const complaint = guard(req, res, OPEN_STATUSES);
  if (!complaint) return;
  const isOwner = complaint.studentId === req.user.id;
  if (req.user.role !== 'warden' && !isOwner) {
    res.status(403).json({ error: 'You cannot cancel this complaint.' });
    return;
  }
  const reason = String(req.body?.reason || '').trim();
  if (reason.length < 5) {
    res.status(400).json({ error: 'Give a short reason for cancelling.' });
    return;
  }
  mutate((db) => {
    complaint.status = STATUS.CANCELLED;
    complaint.cancelledAt = nowIso();
    pushEvent(complaint, {
      type: 'cancel',
      status: STATUS.CANCELLED,
      actor: req.user,
      message: `Complaint cancelled: ${reason}`,
    });
    notify(db, {
      userId: complaint.assignedTechnicianId,
      complaintId: complaint.id,
      title: 'Complaint cancelled',
      body: `${complaint.id} was cancelled: ${reason}`,
      kind: 'warning',
    });
  });
  res.json({ complaint: decorateComplaint(readDb(), complaint) });
});

/* ------------------------------------------------------------------ */
/* Routes: notifications, people, analytics                            */
/* ------------------------------------------------------------------ */

app.get('/api/notifications', requireAuth, (req, res) => {
  const list = req.db.notifications
    .filter((n) => n.userId === req.user.id)
    .sort((a, b) => new Date(b.at) - new Date(a.at))
    .slice(0, 60);
  res.json({ notifications: list, unread: list.filter((n) => !n.read).length });
});

app.post('/api/notifications/read-all', requireAuth, (req, res) => {
  mutate((db) => {
    for (const n of db.notifications) if (n.userId === req.user.id) n.read = true;
  });
  res.json({ ok: true });
});

app.post('/api/notifications/:id/read', requireAuth, (req, res) => {
  const updated = mutate((db) => {
    const n = db.notifications.find((x) => x.id === req.params.id && x.userId === req.user.id);
    if (!n) return false;
    n.read = true;
    return true;
  });
  if (!updated) {
    res.status(404).json({ error: 'Notification not found.' });
    return;
  }
  res.json({ ok: true });
});

app.get('/api/technicians', requireAuth, requireRole('warden'), (req, res) => {
  res.json({ technicians: buildAnalytics(req.db).technicians });
});

app.get('/api/analytics', requireAuth, requireRole('warden'), (req, res) => {
  res.json(buildAnalytics(req.db));
});

app.get('/api/students', requireAuth, requireRole('warden'), (req, res) => {
  res.json({
    students: req.db.users
      .filter((u) => u.role === 'student')
      .map((u) => publicUser(u)),
  });
});

/* ------------------------------------------------------------------ */
/* Static app + errors                                                 */
/* ------------------------------------------------------------------ */

if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR, { maxAge: '1h', index: false }));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      next();
      return;
    }
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API route not found.' });
});

app.use((err, _req, res, _next) => {
  const status = err.status || (err.code === 'LIMIT_FILE_SIZE' ? 413 : 500);
  const message =
    err.code === 'LIMIT_FILE_SIZE'
      ? 'Each photo must be 5 MB or smaller.'
      : err.code === 'LIMIT_FILE_COUNT'
        ? 'You can attach up to 4 photos.'
        : err.message || 'Something went wrong on the server.';
  if (status >= 500) console.error('[api]', err);
  res.status(status).json({ error: message });
});

app.listen(PORT, () => {
  const db = readDb();
  console.log(
    `LPU Hostel Care API on http://localhost:${PORT} — ${db.complaints.length} demo complaints, ` +
      `${db.users.length} demo users. Data: server/data/db.json`,
  );
});
