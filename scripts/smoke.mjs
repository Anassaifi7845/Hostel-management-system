#!/usr/bin/env node
/**
 * End-to-end smoke test for the LPU Hostel Care API.
 * Exercises the full feedback loop against a running server (default :5174).
 *
 *   npm run smoke
 */
const BASE = process.env.SMOKE_BASE || 'http://localhost:5174';
const PASSWORD = 'demo1234';

let passed = 0;
const failures = [];

function check(label, condition, detail = '') {
  if (condition) {
    passed += 1;
    console.log(`  \u2713 ${label}`);
  } else {
    failures.push(`${label}${detail ? ` — ${detail}` : ''}`);
    console.log(`  \u2717 ${label}${detail ? ` — ${detail}` : ''}`);
  }
}

async function call(path, { token, method = 'GET', body, form } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: form ?? (body ? JSON.stringify(body) : undefined),
  });
  const text = await res.text();
  let json = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { raw: text };
  }
  return { status: res.status, json };
}

const login = async (email) => {
  const res = await call('/api/auth/login', {
    method: 'POST',
    body: { email, password: PASSWORD },
  });
  if (res.status !== 200) throw new Error(`login failed for ${email}: ${res.status}`);
  return res.json;
};

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

function photoForm(fields, filename = 'proof.png') {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.append(key, String(value));
  form.append('photos', new Blob([png], { type: 'image/png' }), filename);
  return form;
}

async function main() {
  console.log(`\nLPU Hostel Care — API smoke test against ${BASE}\n`);

  /* ---------------------------------------------------------------- */
  console.log('Health');
  const health = await call('/api/health');
  check('GET /api/health returns ok', health.status === 200 && health.json.ok === true);
  check('demo database is flagged', health.json.demo === true);

  /* ---------------------------------------------------------------- */
  console.log('\nAuthentication');
  const bad = await call('/api/auth/login', {
    method: 'POST',
    body: { email: 'aisha.verma@lpu.in', password: 'wrong-password' },
  });
  check('wrong password is rejected with 401', bad.status === 401);

  const student = await login('aisha.verma@lpu.in');
  const warden = await login('meera.nair@lpu.in');
  const tech = await login('rajesh.kumar@lpu.in');
  check('student can sign in', Boolean(student.token));
  check('warden can sign in', Boolean(warden.token));
  check('technician can sign in', Boolean(tech.token));

  const me = await call('/api/auth/me', { token: student.token });
  check('GET /api/auth/me returns the session user', me.json.user?.role === 'student');
  check('password hash is never exposed', me.json.user?.passwordHash === undefined);

  const anonymous = await call('/api/complaints');
  check('complaints require authentication', anonymous.status === 401);

  /* ---------------------------------------------------------------- */
  console.log('\nComplaint submission');
  const create = await call('/api/complaints', {
    token: student.token,
    method: 'POST',
    form: photoForm(
      {
        title: 'Smoke test: corridor light flickering',
        category: 'electrical',
        block: 'C',
        room: '214',
        description:
          'The corridor light outside room 214 flickers constantly and buzzes loudly at night.',
        priority: 'high',
        availability: 'Weekdays after 5 PM',
        contactName: 'Aisha Verma',
        contactPhone: '+91 98765 12001',
        contactEmail: 'aisha.verma@lpu.in',
      },
      'report.png',
    ),
  });
  check('POST /api/complaints creates a complaint', create.status === 201, `got ${create.status}`);
  const complaint = create.json.complaint;
  check('complaint gets a generated ID', /^HC-\d{4}-\d{4}$/.test(complaint?.id ?? ''), complaint?.id);
  check('starts in submitted state', complaint?.status === 'submitted');
  check('report photo is stored', complaint?.photos?.length === 1);
  check('an initial event is recorded', complaint?.events?.length === 1);

  const invalid = await call('/api/complaints', {
    token: student.token,
    method: 'POST',
    body: {
      title: 'x',
      category: 'nope',
      block: 'Z',
      room: '',
      description: 'short',
      priority: 'extreme',
      contactPhone: '1',
      contactEmail: 'bad',
    },
  });
  check('invalid submission returns 400 with field errors', invalid.status === 400);
  check('field-level errors are returned', Boolean(invalid.json.fields?.title));

  const id = complaint.id;

  /* ---------------------------------------------------------------- */
  console.log('\nWarden triage + assignment');
  const review = await call(`/api/complaints/${id}/review`, {
    token: warden.token,
    method: 'POST',
    body: { note: 'Confirmed on site walk.' },
  });
  check('warden can move it to under review', review.json.complaint?.status === 'under_review');

  const techs = await call('/api/technicians', { token: warden.token });
  const targetTech = techs.json.technicians?.find((t) => t.name === 'Rajesh Kumar');
  check('warden can list technicians with workload', Boolean(targetTech));

  const assign = await call(`/api/complaints/${id}/assign`, {
    token: warden.token,
    method: 'POST',
    body: { technicianId: targetTech?.id, note: 'Please check the ballast.' },
  });
  check('warden can assign a technician', assign.json.complaint?.status === 'assigned');
  check('technician is attached to the complaint', assign.json.complaint?.technician?.name === 'Rajesh Kumar');

  const studentAssign = await call(`/api/complaints/${id}/assign`, {
    token: student.token,
    method: 'POST',
    body: { technicianId: targetTech?.id },
  });
  check('students cannot assign (403)', studentAssign.status === 403);

  const studentView = await call(`/api/complaints/${id}`, { token: student.token });
  check('student sees the assignment update', studentView.json.complaint?.status === 'assigned');

  /* ---------------------------------------------------------------- */
  console.log('\nTechnician workflow');
  const accept = await call(`/api/complaints/${id}/accept`, {
    token: tech.token,
    method: 'POST',
  });
  check('technician can accept the job', accept.status === 200);

  const visitAt = new Date(Date.now() + 3 * 3600_000).toISOString();
  const schedule = await call(`/api/complaints/${id}/schedule`, {
    token: tech.token,
    method: 'POST',
    body: { scheduledFor: visitAt, durationHours: 2, note: 'Coming after lunch.' },
  });
  check('technician can schedule a visit', schedule.json.complaint?.status === 'scheduled');
  check(
    'expected completion is derived from the visit',
    Boolean(schedule.json.complaint?.expectedResolutionAt),
  );

  const start = await call(`/api/complaints/${id}/start`, {
    token: tech.token,
    method: 'POST',
    body: { note: 'On site, testing the fitting.' },
  });
  check('technician can start work', start.json.complaint?.status === 'in_progress');

  const note = await call(`/api/complaints/${id}/notes`, {
    token: tech.token,
    method: 'POST',
    body: { message: 'Replaced the starter; monitoring for ten minutes.' },
  });
  check('progress notes are appended', note.status === 200 && note.json.complaint?.events.length > start.json.complaint?.events.length);

  const resolveNoPhoto = await call(`/api/complaints/${id}/resolve`, {
    token: tech.token,
    method: 'POST',
    body: { note: 'Replaced the starter and tested the light for ten minutes.' },
  });
  check('resolving without proof is rejected', resolveNoPhoto.status === 400);

  const resolve = await call(`/api/complaints/${id}/resolve`, {
    token: tech.token,
    method: 'POST',
    form: photoForm({ note: 'Replaced the starter and tested the light for ten minutes.' }),
  });
  check('technician resolves with a photo', resolve.json.complaint?.status === 'resolved');
  check('resolution proof is stored', resolve.json.complaint?.resolutionProof?.photos?.length === 1);

  const techConfirm = await call(`/api/complaints/${id}/confirm`, {
    token: tech.token,
    method: 'POST',
    body: { rating: 5 },
  });
  check('technicians cannot confirm closure', techConfirm.status === 403);

  /* ---------------------------------------------------------------- */
  console.log('\nStudent confirmation');
  const confirmNoRating = await call(`/api/complaints/${id}/confirm`, {
    token: student.token,
    method: 'POST',
    body: {},
  });
  check('confirmation requires a rating', confirmNoRating.status === 400);

  const confirm = await call(`/api/complaints/${id}/confirm`, {
    token: student.token,
    method: 'POST',
    body: { rating: 5, comment: 'Fixed quickly, thank you.' },
  });
  check('student can confirm the repair', confirm.json.complaint?.status === 'confirmed');
  check('feedback is recorded', confirm.json.complaint?.feedback?.rating === 5);
  check(
    'resolution timestamp is preserved',
    Boolean(confirm.json.complaint?.resolvedAt && confirm.json.complaint?.confirmedAt),
  );

  /* ---------------------------------------------------------------- */
  console.log('\nReopen + first-time-fix integrity');
  const reopen = await call(`/api/complaints/${id}/reopen`, {
    token: student.token,
    method: 'POST',
    body: { reason: 'The light started flickering again this evening.' },
  });
  check('student can reopen a closed complaint', reopen.json.complaint?.status === 'reopened');
  check('reopen count increments', reopen.json.complaint?.reopenCount === 1);
  check('confirmation flag is cleared on reopen', reopen.json.complaint?.confirmedAt === null);

  /* ---------------------------------------------------------------- */
  console.log('\nNotifications');
  const notifications = await call('/api/notifications', { token: student.token });
  check('student has notifications', notifications.json.notifications?.length > 0);
  check('unread count is computed', typeof notifications.json.unread === 'number');

  const readAll = await call('/api/notifications/read-all', {
    token: student.token,
    method: 'POST',
  });
  const afterRead = await call('/api/notifications', { token: student.token });
  check('mark-all-read clears the unread count', readAll.status === 200 && afterRead.json.unread === 0);

  /* ---------------------------------------------------------------- */
  console.log('\nPublic tracking + analytics');
  const track = await call(`/api/track/${id}`);
  check('public tracking works without a session', track.status === 200);
  check('public tracking exposes the timeline', track.json.complaint?.events?.length > 3);
  check(
    'public tracking hides contact details',
    track.json.complaint?.contactPhone === undefined && track.json.complaint?.contactEmail === undefined,
  );

  const trackMissing = await call('/api/track/HC-1999-9999');
  check('unknown tracking ID returns 404', trackMissing.status === 404);

  const analytics = await call('/api/analytics', { token: warden.token });
  check('warden can read analytics', analytics.status === 200);
  check('analytics include category breakdown', Object.keys(analytics.json.byCategory ?? {}).length > 0);
  check('first-time fix rate is a percentage', analytics.json.firstTimeFixRate === null || (analytics.json.firstTimeFixRate >= 0 && analytics.json.firstTimeFixRate <= 100));

  const studentAnalytics = await call('/api/analytics', { token: student.token });
  check('students cannot read analytics (403)', studentAnalytics.status === 403);

  const scoped = await call('/api/complaints', { token: student.token });
  const foreign = scoped.json.complaints?.find((c) => c.studentId !== 'usr_aisha');
  check('students only see their own complaints', foreign === undefined);

  /* ---------------------------------------------------------------- */
  console.log(`\n${passed} checks passed, ${failures.length} failed`);
  if (failures.length) {
    console.log('\nFailures:');
    for (const failure of failures) console.log(`  - ${failure}`);
    process.exit(1);
  }
  console.log('Full lifecycle verified: submitted → assigned → scheduled → in progress → resolved → confirmed → reopened.\n');
}

main().catch((error) => {
  console.error('\nSmoke test crashed:', error.message);
  process.exit(1);
});
