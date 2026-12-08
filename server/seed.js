import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashPassword } from './hash.js';
import { newId, isoShift, pushEvent, STATUS, addHours } from './lifecycle.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(here, 'data');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const DB_FILE = path.join(DATA_DIR, 'db.json');

const NOW = new Date().toISOString();
const ago = (hours) => isoShift(NOW, { hours: -hours });
const ahead = (hours) => isoShift(NOW, { hours });

const PASSWORD = 'demo1234';

/**
 * Demo proof photos. These are generated placeholders — clearly labelled as demo
 * fixtures so nobody mistakes them for real technician uploads.
 */
function writeFixtures() {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const svg = ({ a, b, icon, label }) => `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600" role="img" aria-label="${label}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/>
    </linearGradient>
  </defs>
  <rect width="800" height="600" fill="url(#g)"/>
  <g fill="none" stroke="#FFFFFF" stroke-opacity="0.55" stroke-width="9" stroke-linecap="round" stroke-linejoin="round">
    ${icon}
  </g>
  <text x="400" y="500" text-anchor="middle" font-family="Segoe UI, system-ui, sans-serif" font-size="30" fill="#FFFFFF" fill-opacity="0.92">${label}</text>
  <text x="400" y="540" text-anchor="middle" font-family="Segoe UI, system-ui, sans-serif" font-size="20" fill="#FFFFFF" fill-opacity="0.62">Demo fixture — not a real photograph</text>
</svg>`;

  const fixtures = {
    'demo-proof-plumbing.svg': svg({
      a: '#6C9FEA',
      b: '#14243D',
      label: 'Tap repair — completed',
      icon: '<path d="M300 240h120v70a60 60 0 0 1-60 60 60 60 0 0 1-60-60z"/><path d="M420 260h60a30 30 0 0 1 0 60h-10"/><path d="M300 240V200h80"/>',
    }),
    'demo-proof-electrical.svg': svg({
      a: '#8DDDEB',
      b: '#2E6FA8',
      label: 'Socket replaced — completed',
      icon: '<rect x="290" y="220" width="220" height="180" rx="26"/><circle cx="360" cy="300" r="14"/><circle cx="440" cy="300" r="14"/><path d="M400 250v100"/>',
    }),
    'demo-proof-furniture.svg': svg({
      a: '#7BA58B',
      b: '#14243D',
      label: 'Drawer re-fixed — completed',
      icon: '<rect x="270" y="220" width="260" height="100" rx="14"/><rect x="270" y="340" width="260" height="100" rx="14"/><path d="M360 270h80M360 390h80"/>',
    }),
    'demo-report-window.svg': svg({
      a: '#9FB4D9',
      b: '#3B4E68',
      label: 'Reported by student',
      icon: '<rect x="300" y="180" width="200" height="260" rx="10"/><path d="M400 180v260M300 310h200"/><path d="M470 200l30 40-30 40"/>',
    }),
  };

  for (const [name, content] of Object.entries(fixtures)) {
    const target = path.join(UPLOAD_DIR, name);
    if (!fs.existsSync(target)) fs.writeFileSync(target, content, 'utf8');
  }
}

const photo = (file, name) => ({ id: newId(), url: `/uploads/${file}`, name, kind: 'resolution' });
const reportPhoto = (file, name) => ({ id: newId(), url: `/uploads/${file}`, name, kind: 'report' });

export function buildSeed() {
  writeFixtures();

  const users = [
    {
      id: 'usr_aisha',
      name: 'Aisha Verma',
      role: 'student',
      email: 'aisha.verma@lpu.in',
      phone: '+91 98765 12001',
      block: 'C',
      room: '214',
      passwordHash: hashPassword(PASSWORD),
    },
    {
      id: 'usr_rohan',
      name: 'Rohan Mehta',
      role: 'student',
      email: 'rohan.mehta@lpu.in',
      phone: '+91 98765 12002',
      block: 'B',
      room: '118',
      passwordHash: hashPassword(PASSWORD),
    },
    {
      id: 'usr_sana',
      name: 'Sana Iqbal',
      role: 'student',
      email: 'sana.iqbal@lpu.in',
      phone: '+91 98765 12003',
      block: 'D',
      room: '307',
      passwordHash: hashPassword(PASSWORD),
    },
    {
      id: 'usr_rajesh',
      name: 'Rajesh Kumar',
      role: 'technician',
      email: 'rajesh.kumar@lpu.in',
      phone: '+91 98765 43001',
      trade: 'Plumbing',
      title: 'Senior plumber',
      passwordHash: hashPassword(PASSWORD),
    },
    {
      id: 'usr_sunita',
      name: 'Sunita Devi',
      role: 'technician',
      email: 'sunita.devi@lpu.in',
      phone: '+91 98765 43002',
      trade: 'Electrical',
      title: 'Electrician',
      passwordHash: hashPassword(PASSWORD),
    },
    {
      id: 'usr_imran',
      name: 'Imran Sheikh',
      role: 'technician',
      email: 'imran.sheikh@lpu.in',
      phone: '+91 98765 43003',
      trade: 'Carpentry',
      title: 'Carpenter & general maintenance',
      passwordHash: hashPassword(PASSWORD),
    },
    {
      id: 'usr_meera',
      name: 'Meera Nair',
      role: 'warden',
      email: 'meera.nair@lpu.in',
      phone: '+91 98765 55001',
      title: 'Warden — Blocks B, C, D',
      passwordHash: hashPassword(PASSWORD),
    },
    {
      id: 'usr_vikram',
      name: 'Vikram Rao',
      role: 'warden',
      email: 'vikram.rao@lpu.in',
      phone: '+91 98765 55002',
      title: 'Chief warden',
      passwordHash: hashPassword(PASSWORD),
    },
  ];

  const byId = (id) => users.find((u) => u.id === id);
  const student = (id) => byId(id);
  const tech = (id) => byId(id);
  const warden = byId('usr_meera');

  let seq = 0;
  const year = new Date().getFullYear();
  const nextId = () => `HC-${year}-${String(++seq).padStart(4, '0')}`;

  /**
   * Build a complaint from a compact history.
   * history tuples: [hoursAfterCreation, type, status, actor, message]
   */
  function make(cfg) {
    const createdAt = ago(cfg.ageHours);
    const complaint = {
      id: nextId(),
      title: cfg.title,
      category: cfg.category,
      block: cfg.block,
      room: cfg.room,
      location: cfg.location || `${cfg.block} Block · Room ${cfg.room}`,
      description: cfg.description,
      priority: cfg.priority,
      availability: cfg.availability,
      contactName: cfg.contactName,
      contactPhone: cfg.contactPhone,
      contactEmail: cfg.contactEmail,
      studentId: cfg.studentId,
      assignedTechnicianId: cfg.techId || null,
      assignedAt: null,
      status: cfg.status,
      createdAt,
      updatedAt: createdAt,
      scheduledFor: cfg.scheduledFor || null,
      visitDurationHours: cfg.visitDurationHours || null,
      expectedResolutionAt: cfg.scheduledFor
        ? addHours(cfg.scheduledFor, cfg.visitDurationHours || 2)
        : null,
      resolvedAt: cfg.resolvedAt || null,
      confirmedAt: cfg.confirmedAt || null,
      cancelledAt: cfg.cancelledAt || null,
      reopenCount: cfg.reopenCount || 0,
      photos: cfg.photos || [],
      resolutionProof: cfg.resolutionProof || null,
      feedback: cfg.feedback || null,
      pendingReopenReason: null,
      isDemo: true,
      events: [],
    };

    for (const [offset, type, status, actor, message] of cfg.history) {
      pushEvent(complaint, {
        type,
        status,
        actor,
        message,
        at: isoShift(createdAt, { hours: offset }),
      });
      if (status === STATUS.ASSIGNED && !complaint.assignedAt && cfg.techId) {
        complaint.assignedAt = isoShift(createdAt, { hours: offset });
      }
    }

    complaint.status = cfg.status;
    complaint.updatedAt = isoShift(createdAt, { hours: cfg.history.at(-1)[0] });
    return complaint;
  }

  const complaints = [
    make({
      title: 'Water leaking from bathroom tap',
      category: 'plumbing',
      block: 'C',
      room: '214',
      studentId: 'usr_aisha',
      priority: 'high',
      availability: 'Weekdays, 4:00–7:00 PM',
      contactName: 'Aisha Verma',
      contactPhone: '+91 98765 12001',
      contactEmail: 'aisha.verma@lpu.in',
      ageHours: 5,
      status: STATUS.SUBMITTED,
      description:
        'The cold-water tap in my washroom has been dripping steadily since last night. The sink fills up within an hour and water is spilling onto the floor, which is getting slippery.',
      history: [
        [0, 'submitted', STATUS.SUBMITTED, student('usr_aisha'), 'Complaint submitted by student.'],
      ],
    }),
    make({
      title: 'Ceiling fan makes loud grinding noise',
      category: 'electrical',
      block: 'B',
      room: '118',
      studentId: 'usr_rohan',
      priority: 'medium',
      availability: 'Any day after 6:00 PM',
      contactName: 'Rohan Mehta',
      contactPhone: '+91 98765 12002',
      contactEmail: 'rohan.mehta@lpu.in',
      ageHours: 9,
      status: STATUS.UNDER_REVIEW,
      description:
        'The fan in my room grinds loudly at speed 3 and the regulator buzzes. It has become difficult to sleep since the noise started four days ago.',
      history: [
        [0, 'submitted', STATUS.SUBMITTED, student('usr_rohan'), 'Complaint submitted by student.'],
        [
          2,
          'review',
          STATUS.UNDER_REVIEW,
          warden,
          'Warden reviewed the complaint and is checking the electrical queue.',
        ],
      ],
    }),
    make({
      title: 'Broken window latch — room cannot be locked',
      category: 'windows_doors',
      block: 'D',
      room: '307',
      studentId: 'usr_sana',
      priority: 'urgent',
      availability: 'Available any time before 3:00 PM tomorrow',
      contactName: 'Sana Iqbal',
      contactPhone: '+91 98765 12003',
      contactEmail: 'sana.iqbal@lpu.in',
      ageHours: 22,
      status: STATUS.ASSIGNED,
      techId: 'usr_imran',
      description:
        'The latch on the window near my bed is broken, so the window stays loose and cannot be secured at night. This is a security concern for the room.',
      history: [
        [0, 'submitted', STATUS.SUBMITTED, student('usr_sana'), 'Complaint submitted by student.'],
        [0.5, 'review', STATUS.UNDER_REVIEW, warden, 'Flagged as urgent by the warden desk.'],
        [
          2,
          'assignment',
          STATUS.ASSIGNED,
          warden,
          'Assigned to Imran Sheikh (carpentry). Awaiting technician acceptance.',
        ],
      ],
    }),
    make({
      title: 'Wi-Fi keeps dropping every evening in Block C corridor',
      category: 'internet',
      block: 'C',
      room: '210',
      studentId: 'usr_aisha',
      priority: 'medium',
      availability: 'Evenings, 7:00–9:00 PM',
      contactName: 'Aisha Verma',
      contactPhone: '+91 98765 12001',
      contactEmail: 'aisha.verma@lpu.in',
      ageHours: 30,
      status: STATUS.SCHEDULED,
      techId: 'usr_sunita',
      scheduledFor: ahead(20),
      visitDurationHours: 2,
      description:
        'Wi-Fi name "LPU-Hostel-C" disappears for 10–15 minutes most evenings around 8 PM. Watched a lecture drop three times yesterday.',
      history: [
        [0, 'submitted', STATUS.SUBMITTED, student('usr_aisha'), 'Complaint submitted by student.'],
        [1, 'review', STATUS.UNDER_REVIEW, warden, 'Reviewed and routed to the network maintenance queue.'],
        [4, 'assignment', STATUS.ASSIGNED, warden, 'Assigned to Sunita Devi (electrical / network points).'],
        [
          6,
          'schedule',
          STATUS.SCHEDULED,
          tech('usr_sunita'),
          'Visit scheduled for tomorrow between 11:00 AM and 1:00 PM.',
        ],
      ],
    }),
    make({
      title: 'Bathroom drain blocked and overflowing',
      category: 'plumbing',
      block: 'C',
      room: '214',
      studentId: 'usr_aisha',
      priority: 'high',
      availability: 'Today after 5:00 PM',
      contactName: 'Aisha Verma',
      contactPhone: '+91 98765 12001',
      contactEmail: 'aisha.verma@lpu.in',
      ageHours: 26,
      status: STATUS.IN_PROGRESS,
      techId: 'usr_rajesh',
      scheduledFor: ahead(-1),
      visitDurationHours: 3,
      description:
        'Water drains extremely slowly and the floor drain bubbles when the shower runs. Standing water remains for hours and smells.',
      history: [
        [0, 'submitted', STATUS.SUBMITTED, student('usr_aisha'), 'Complaint submitted by student.'],
        [2, 'review', STATUS.UNDER_REVIEW, warden, 'Reviewed — plumbing category.'],
        [3, 'assignment', STATUS.ASSIGNED, warden, 'Assigned to Rajesh Kumar (plumbing).'],
        [
          4,
          'schedule',
          STATUS.SCHEDULED,
          tech('usr_rajesh'),
          'Visit scheduled for today between 10:00 AM and 12:00 PM.',
        ],
        [
          22,
          'start',
          STATUS.IN_PROGRESS,
          tech('usr_rajesh'),
          'Work started. Snake machine being used to clear the drain line.',
        ],
      ],
    }),
    make({
      title: 'Study chair leg snapped',
      category: 'furniture',
      block: 'B',
      room: '118',
      studentId: 'usr_rohan',
      priority: 'low',
      availability: 'Weekends, 10:00 AM–1:00 PM',
      contactName: 'Rohan Mehta',
      contactPhone: '+91 98765 12002',
      contactEmail: 'rohan.mehta@lpu.in',
      ageHours: 40,
      status: STATUS.AWAITING_INFO,
      techId: 'usr_imran',
      description:
        'One leg of the study chair has cracked near the joint and the chair wobbles badly. I have moved it aside so it is not used.',
      history: [
        [0, 'submitted', STATUS.SUBMITTED, student('usr_rohan'), 'Complaint submitted by student.'],
        [3, 'review', STATUS.UNDER_REVIEW, warden, 'Reviewed — furniture category.'],
        [5, 'assignment', STATUS.ASSIGNED, warden, 'Assigned to Imran Sheikh (carpentry).'],
        [
          8,
          'info_request',
          STATUS.AWAITING_INFO,
          tech('usr_imran'),
          'Need to confirm whether a replacement chair is preferred or a weld repair is acceptable.',
        ],
      ],
    }),
    make({
      title: 'Power socket sparks when plugging in charger',
      category: 'electrical',
      block: 'D',
      room: '301',
      studentId: 'usr_sana',
      priority: 'urgent',
      availability: 'Any time today',
      contactName: 'Sana Iqbal',
      contactPhone: '+91 98765 12003',
      contactEmail: 'sana.iqbal@lpu.in',
      ageHours: 7,
      status: STATUS.IN_PROGRESS,
      techId: 'usr_sunita',
      scheduledFor: ahead(-2),
      visitDurationHours: 2,
      description:
        'The socket next to my bed sparks and makes a crackling sound when I plug in my charger. I have stopped using it completely as it feels unsafe.',
      history: [
        [0, 'submitted', STATUS.SUBMITTED, student('usr_sana'), 'Complaint submitted by student.'],
        [0.3, 'review', STATUS.UNDER_REVIEW, warden, 'Escalated immediately — safety risk.'],
        [0.8, 'assignment', STATUS.ASSIGNED, warden, 'Assigned to Sunita Devi (electrical), marked urgent.'],
        [1, 'schedule', STATUS.SCHEDULED, tech('usr_sunita'), 'Visit scheduled for today, immediately.'],
        [2, 'start', STATUS.IN_PROGRESS, tech('usr_sunita'), 'Work started. Socket plate removed for inspection.'],
      ],
    }),
    make({
      title: 'Third floor corridor lights not working',
      category: 'electrical',
      block: 'C',
      room: '3F-corridor',
      location: 'C Block · 3rd floor corridor (near 310)',
      studentId: 'usr_aisha',
      priority: 'high',
      availability: 'Not applicable — corridor common area',
      contactName: 'Aisha Verma',
      contactPhone: '+91 98765 12001',
      contactEmail: 'aisha.verma@lpu.in',
      ageHours: 52,
      status: STATUS.ON_HOLD,
      techId: 'usr_sunita',
      description:
        'All corridor lights on the third floor of C Block are off since Thursday. The stairwell is very dark after 7 PM.',
      history: [
        [0, 'submitted', STATUS.SUBMITTED, student('usr_aisha'), 'Complaint submitted by student.'],
        [2, 'review', STATUS.UNDER_REVIEW, warden, 'Reviewed — common area electrical issue.'],
        [4, 'assignment', STATUS.ASSIGNED, warden, 'Assigned to Sunita Devi (electrical).'],
        [
          10,
          'hold',
          STATUS.ON_HOLD,
          tech('usr_sunita'),
          'On hold: LED battens for the 3rd floor circuit are out of stock. Expected restock in 3 days.',
        ],
      ],
    }),
    make({
      title: 'Study table drawer broken',
      category: 'furniture',
      block: 'C',
      room: '214',
      studentId: 'usr_aisha',
      priority: 'low',
      availability: 'Weekdays after 4:00 PM',
      contactName: 'Aisha Verma',
      contactPhone: '+91 98765 12001',
      contactEmail: 'aisha.verma@lpu.in',
      ageHours: 60,
      status: STATUS.RESOLVED,
      techId: 'usr_imran',
      scheduledFor: ago(28),
      visitDurationHours: 2,
      resolvedAt: ago(26),
      description:
        'The top drawer of the study table has come off its runners and falls out when pulled.',
      photos: [reportPhoto('demo-report-window.svg', 'drawer-before.svg')],
      resolutionProof: {
        note: 'Drawer runners re-seated and two screws replaced. Drawer now slides smoothly.',
        at: ago(26),
        photos: [photo('demo-proof-furniture.svg', 'drawer-after.svg')],
      },
      history: [
        [0, 'submitted', STATUS.SUBMITTED, student('usr_aisha'), 'Complaint submitted by student.'],
        [4, 'review', STATUS.UNDER_REVIEW, warden, 'Reviewed — furniture category.'],
        [6, 'assignment', STATUS.ASSIGNED, warden, 'Assigned to Imran Sheikh (carpentry).'],
        [8, 'schedule', STATUS.SCHEDULED, tech('usr_imran'), 'Visit scheduled for the next working day.'],
        [31, 'start', STATUS.IN_PROGRESS, tech('usr_imran'), 'Work started on the drawer runners.'],
        [
          34,
          'resolve',
          STATUS.RESOLVED,
          tech('usr_imran'),
          'Repair completed and proof photo uploaded. Awaiting student confirmation.',
        ],
      ],
    }),
    make({
      title: 'Pipe leaking under the washbasin',
      category: 'plumbing',
      block: 'B',
      room: '118',
      studentId: 'usr_rohan',
      priority: 'medium',
      availability: 'Evenings after 6:00 PM',
      contactName: 'Rohan Mehta',
      contactPhone: '+91 98765 12002',
      contactEmail: 'rohan.mehta@lpu.in',
      ageHours: 34,
      status: STATUS.RESOLVED,
      techId: 'usr_rajesh',
      scheduledFor: ago(8),
      visitDurationHours: 2,
      resolvedAt: ago(6),
      description:
        'The joint under the washbasin leaks whenever the tap is used. A bucket is collecting the water right now.',
      resolutionProof: {
        note: 'Leaking joint replaced with a new PVC connector. Tested for 10 minutes with no leakage.',
        at: ago(6),
        photos: [photo('demo-proof-plumbing.svg', 'pipe-after.svg')],
      },
      history: [
        [0, 'submitted', STATUS.SUBMITTED, student('usr_rohan'), 'Complaint submitted by student.'],
        [2, 'review', STATUS.UNDER_REVIEW, warden, 'Reviewed — plumbing category.'],
        [4, 'assignment', STATUS.ASSIGNED, warden, 'Assigned to Rajesh Kumar (plumbing).'],
        [10, 'schedule', STATUS.SCHEDULED, tech('usr_rajesh'), 'Visit scheduled for this evening.'],
        [27, 'start', STATUS.IN_PROGRESS, tech('usr_rajesh'), 'Work started. Connector being replaced.'],
        [28, 'resolve', STATUS.RESOLVED, tech('usr_rajesh'), 'Leak fixed and tested. Proof photo attached.'],
      ],
    }),
    make({
      title: 'Geyser not heating water',
      category: 'electrical',
      block: 'C',
      room: '214',
      studentId: 'usr_aisha',
      priority: 'high',
      availability: 'Mornings 7:00–9:00 AM',
      contactName: 'Aisha Verma',
      contactPhone: '+91 98765 12001',
      contactEmail: 'aisha.verma@lpu.in',
      ageHours: 120,
      status: STATUS.CONFIRMED,
      techId: 'usr_sunita',
      scheduledFor: ago(100),
      visitDurationHours: 2,
      resolvedAt: ago(98),
      confirmedAt: ago(96),
      description:
        'The geyser in the bathroom switches on but the water stays cold. The indicator light glows but there is no heating.',
      resolutionProof: {
        note: 'Heating element was burnt. Replaced the element and thermostat; water reached 60°C on test.',
        at: ago(98),
        photos: [photo('demo-proof-electrical.svg', 'geyser-after.svg')],
      },
      feedback: {
        rating: 5,
        comment: 'Technician explained the problem clearly and cleaned up afterwards.',
        at: ago(96),
      },
      history: [
        [0, 'submitted', STATUS.SUBMITTED, student('usr_aisha'), 'Complaint submitted by student.'],
        [3, 'review', STATUS.UNDER_REVIEW, warden, 'Reviewed — electrical category.'],
        [6, 'assignment', STATUS.ASSIGNED, warden, 'Assigned to Sunita Devi (electrical).'],
        [12, 'schedule', STATUS.SCHEDULED, tech('usr_sunita'), 'Visit scheduled for the next morning.'],
        [20, 'start', STATUS.IN_PROGRESS, tech('usr_sunita'), 'Work started. Element being tested.'],
        [22, 'resolve', STATUS.RESOLVED, tech('usr_sunita'), 'Element and thermostat replaced. Awaiting confirmation.'],
        [24, 'confirm', STATUS.CONFIRMED, student('usr_aisha'), 'Student confirmed the repair and rated it 5/5.'],
      ],
    }),
    make({
      title: 'Window glass cracked in two places',
      category: 'windows_doors',
      block: 'D',
      room: '307',
      studentId: 'usr_sana',
      priority: 'high',
      availability: 'Saturday 10:00 AM–2:00 PM',
      contactName: 'Sana Iqbal',
      contactPhone: '+91 98765 12003',
      contactEmail: 'sana.iqbal@lpu.in',
      ageHours: 240,
      status: STATUS.CONFIRMED,
      techId: 'usr_imran',
      scheduledFor: ago(212),
      visitDurationHours: 3,
      resolvedAt: ago(210),
      confirmedAt: ago(180),
      reopenCount: 1,
      description:
        'A crack runs across the lower pane of the window and spreads further each time the window is opened.',
      resolutionProof: {
        note: 'Glass pane replaced and sealed. Frame realigned so the window closes without pressure.',
        at: ago(210),
        photos: [photo('demo-report-window.svg', 'window-after.svg')],
      },
      feedback: {
        rating: 3,
        comment: 'Glass was replaced but the frame still rattles in strong wind.',
        at: ago(180),
      },
      history: [
        [0, 'submitted', STATUS.SUBMITTED, student('usr_sana'), 'Complaint submitted by student.'],
        [4, 'review', STATUS.UNDER_REVIEW, warden, 'Reviewed — needs a glass vendor.'],
        [8, 'assignment', STATUS.ASSIGNED, warden, 'Assigned to Imran Sheikh (carpentry).'],
        [20, 'schedule', STATUS.SCHEDULED, tech('usr_imran'), 'Visit scheduled after the glass pane arrived.'],
        [28, 'start', STATUS.IN_PROGRESS, tech('usr_imran'), 'Work started. Old pane being removed.'],
        [30, 'resolve', STATUS.RESOLVED, tech('usr_imran'), 'New pane fitted and sealed.'],
        [34, 'reopen', STATUS.REOPENED, student('usr_sana'), 'Problem persists: the frame rattles badly in wind.'],
        [40, 'assignment', STATUS.ASSIGNED, warden, 'Reassigned to Imran Sheikh for frame realignment.'],
        [46, 'schedule', STATUS.SCHEDULED, tech('usr_imran'), 'Follow-up visit scheduled.'],
        [52, 'start', STATUS.IN_PROGRESS, tech('usr_imran'), 'Frame realignment in progress.'],
        [56, 'resolve', STATUS.RESOLVED, tech('usr_imran'), 'Frame realigned and re-sealed. Second attempt completed.'],
        [60, 'confirm', STATUS.CONFIRMED, student('usr_sana'), 'Student confirmed the second repair, rated 3/5.'],
      ],
    }),
    make({
      title: 'Mattress torn along one edge',
      category: 'furniture',
      block: 'B',
      room: '118',
      studentId: 'usr_rohan',
      priority: 'low',
      availability: 'Any weekday morning',
      contactName: 'Rohan Mehta',
      contactPhone: '+91 98765 12002',
      contactEmail: 'rohan.mehta@lpu.in',
      ageHours: 320,
      status: STATUS.CONFIRMED,
      techId: 'usr_imran',
      scheduledFor: ago(300),
      visitDurationHours: 1,
      resolvedAt: ago(299),
      confirmedAt: ago(295),
      description: 'The mattress foam is torn along one edge and the cover is coming apart.',
      resolutionProof: {
        note: 'Mattress replaced from hostel stores. Old mattress sent for disposal.',
        at: ago(299),
        photos: [photo('demo-proof-furniture.svg', 'mattress-after.svg')],
      },
      feedback: { rating: 4, comment: 'Quick replacement, thank you.', at: ago(295) },
      history: [
        [0, 'submitted', STATUS.SUBMITTED, student('usr_rohan'), 'Complaint submitted by student.'],
        [5, 'review', STATUS.UNDER_REVIEW, warden, 'Reviewed — store replacement required.'],
        [8, 'assignment', STATUS.ASSIGNED, warden, 'Assigned to Imran Sheikh (general maintenance).'],
        [14, 'schedule', STATUS.SCHEDULED, tech('usr_imran'), 'Replacement scheduled.'],
        [20, 'start', STATUS.IN_PROGRESS, tech('usr_imran'), 'Old mattress removed.'],
        [21, 'resolve', STATUS.RESOLVED, tech('usr_imran'), 'New mattress installed.'],
        [25, 'confirm', STATUS.CONFIRMED, student('usr_rohan'), 'Student confirmed the replacement.'],
      ],
    }),
    make({
      title: 'Bathroom exhaust fan not spinning',
      category: 'electrical',
      block: 'D',
      room: '307',
      studentId: 'usr_sana',
      priority: 'medium',
      availability: 'Weekdays 5:00–8:00 PM',
      contactName: 'Sana Iqbal',
      contactPhone: '+91 98765 12003',
      contactEmail: 'sana.iqbal@lpu.in',
      ageHours: 380,
      status: STATUS.CONFIRMED,
      techId: 'usr_sunita',
      scheduledFor: ago(360),
      visitDurationHours: 2,
      resolvedAt: ago(358),
      confirmedAt: ago(355),
      description:
        'The exhaust fan in the bathroom hums but the blades do not rotate, so the bathroom stays steamy after a shower.',
      resolutionProof: {
        note: 'Fan capacitor replaced and blades freed. Fan now runs at full speed.',
        at: ago(358),
        photos: [photo('demo-proof-electrical.svg', 'fan-after.svg')],
      },
      feedback: { rating: 5, comment: 'Fixed in one visit.', at: ago(355) },
      history: [
        [0, 'submitted', STATUS.SUBMITTED, student('usr_sana'), 'Complaint submitted by student.'],
        [6, 'review', STATUS.UNDER_REVIEW, warden, 'Reviewed — electrical category.'],
        [9, 'assignment', STATUS.ASSIGNED, warden, 'Assigned to Sunita Devi (electrical).'],
        [16, 'schedule', STATUS.SCHEDULED, tech('usr_sunita'), 'Visit scheduled.'],
        [21, 'start', STATUS.IN_PROGRESS, tech('usr_sunita'), 'Work started.'],
        [22, 'resolve', STATUS.RESOLVED, tech('usr_sunita'), 'Capacitor replaced, fan running.'],
        [25, 'confirm', STATUS.CONFIRMED, student('usr_sana'), 'Student confirmed the repair.'],
      ],
    }),
    make({
      title: 'Water seeping through wall near window',
      category: 'plumbing',
      block: 'C',
      room: '214',
      studentId: 'usr_aisha',
      priority: 'high',
      availability: 'Weekdays after 4:00 PM',
      contactName: 'Aisha Verma',
      contactPhone: '+91 98765 12001',
      contactEmail: 'aisha.verma@lpu.in',
      ageHours: 190,
      status: STATUS.REOPENED,
      techId: 'usr_rajesh',
      reopenCount: 1,
      description:
        'Damp patch spreading on the wall beside the window after rain. Paint is peeling and there is a musty smell.',
      history: [
        [0, 'submitted', STATUS.SUBMITTED, student('usr_aisha'), 'Complaint submitted by student.'],
        [6, 'review', STATUS.UNDER_REVIEW, warden, 'Reviewed — possible external seepage.'],
        [10, 'assignment', STATUS.ASSIGNED, warden, 'Assigned to Rajesh Kumar (plumbing).'],
        [30, 'schedule', STATUS.SCHEDULED, tech('usr_rajesh'), 'Visit scheduled to inspect the wall.'],
        [36, 'start', STATUS.IN_PROGRESS, tech('usr_rajesh'), 'Inspection started.'],
        [40, 'resolve', STATUS.RESOLVED, tech('usr_rajesh'), 'Sealant applied along the window sill.'],
        [60, 'confirm', STATUS.CONFIRMED, student('usr_aisha'), 'Student confirmed the repair.'],
        [
          64,
          'reopen',
          STATUS.REOPENED,
          student('usr_aisha'),
          'Problem returned after the next rain — the damp patch is back and larger.',
        ],
      ],
    }),
    make({
      title: 'Common room TV does not switch on',
      category: 'electrical',
      block: 'D',
      room: '1F-common',
      location: 'D Block · Ground floor common room',
      studentId: 'usr_sana',
      priority: 'low',
      availability: 'Not applicable — common area',
      contactName: 'Sana Iqbal',
      contactPhone: '+91 98765 12003',
      contactEmail: 'sana.iqbal@lpu.in',
      ageHours: 168,
      status: STATUS.CANCELLED,
      cancelledAt: ago(160),
      description: 'The television in the ground floor common room shows no power light and does not respond to the remote.',
      history: [
        [0, 'submitted', STATUS.SUBMITTED, student('usr_sana'), 'Complaint submitted by student.'],
        [2, 'review', STATUS.UNDER_REVIEW, warden, 'Reviewed — checking if this is a duplicate.'],
        [
          8,
          'cancel',
          STATUS.CANCELLED,
          warden,
          'Closed as duplicate of HC-%YEAR%-0011 filed by the block representative. TV replacement is already in progress.',
        ],
      ],
    }),
    make({
      title: 'Room cooler not cooling at all',
      category: 'electrical',
      block: 'B',
      room: '118',
      studentId: 'usr_rohan',
      priority: 'high',
      availability: 'Afternoons 2:00–5:00 PM',
      contactName: 'Rohan Mehta',
      contactPhone: '+91 98765 12002',
      contactEmail: 'rohan.mehta@lpu.in',
      ageHours: 96,
      status: STATUS.SCHEDULED,
      techId: 'usr_sunita',
      scheduledFor: ago(48),
      visitDurationHours: 2,
      description:
        'The room cooler runs but blows warm air. The water pump seems to be working, but there is no cooling at all.',
      history: [
        [0, 'submitted', STATUS.SUBMITTED, student('usr_rohan'), 'Complaint submitted by student.'],
        [3, 'review', STATUS.UNDER_REVIEW, warden, 'Reviewed — electrical category.'],
        [6, 'assignment', STATUS.ASSIGNED, warden, 'Assigned to Sunita Devi (electrical).'],
        [10, 'schedule', STATUS.SCHEDULED, tech('usr_sunita'), 'Visit scheduled for two days from now.'],
        [
          30,
          'delay',
          STATUS.SCHEDULED,
          tech('usr_sunita'),
          'Visit delayed: two urgent electrical callouts came in. Rescheduling to the next available slot.',
        ],
      ],
    }),
    make({
      title: 'Corridor cleaning skipped for three days',
      category: 'cleaning',
      block: 'C',
      room: '3F-corridor',
      location: 'C Block · 3rd floor corridor',
      studentId: 'usr_aisha',
      priority: 'medium',
      availability: 'Mornings before 9:00 AM',
      contactName: 'Aisha Verma',
      contactPhone: '+91 98765 12001',
      contactEmail: 'aisha.verma@lpu.in',
      ageHours: 2,
      status: STATUS.SUBMITTED,
      description:
        'The third floor corridor has not been swept or mopped for three days. Dust bins are overflowing near the staircase.',
      history: [
        [0, 'submitted', STATUS.SUBMITTED, student('usr_aisha'), 'Complaint submitted by student.'],
      ],
    }),
  ];

  // Fix the templated year in the cancellation message.
  for (const c of complaints) {
    for (const e of c.events) e.message = e.message.replace('%YEAR%', String(year));
  }

  // Derive notifications from the audit trail so the inbox always matches reality.
  const notifications = [];
  const TITLES = {
    assignment: 'Technician assigned',
    schedule: 'Visit scheduled',
    start: 'Work started',
    resolve: 'Marked resolved — please confirm',
    confirm: 'Complaint closed',
    reopen: 'Complaint reopened',
    hold: 'Work paused',
    delay: 'Visit delayed',
    info_request: 'More information needed',
    cancel: 'Complaint cancelled',
    review: 'Complaint under review',
  };

  for (const c of [...complaints].sort(
    (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
  )) {
    for (const e of c.events) {
      const title = TITLES[e.type];
      if (!title) continue;
      const kind =
        e.type === 'resolve'
          ? 'success'
          : e.type === 'hold' || e.type === 'delay'
            ? 'warning'
            : e.type === 'reopen'
              ? 'danger'
              : 'info';

      if (e.actorRole !== 'student') {
        notifications.push({
          id: newId(),
          userId: c.studentId,
          complaintId: c.id,
          title,
          body: `${c.id} · ${c.title} — ${e.message}`,
          kind,
          at: e.at,
          read: new Date(e.at) < new Date(ago(48)),
        });
      }
      if (e.actorRole !== 'technician' && c.assignedTechnicianId) {
        notifications.push({
          id: newId(),
          userId: c.assignedTechnicianId,
          complaintId: c.id,
          title: e.type === 'confirm' ? 'Student confirmed the repair' : title,
          body: `${c.id} · ${c.title} — ${e.message}`,
          kind,
          at: e.at,
          read: new Date(e.at) < new Date(ago(48)),
        });
      }
    }
  }
  notifications.sort((a, b) => new Date(b.at) - new Date(a.at));

  return {
    meta: {
      seededAt: NOW,
      updatedAt: NOW,
      schemaVersion: 1,
      demo: true,
      note: 'Demo database. All records are fictional and generated for the LPU Hostel Care prototype.',
    },
    users,
    complaints,
    notifications,
    sessions: {},
  };
}

/** Write a brand-new demo database to disk (used by `npm run seed`). */
export function resetDatabase() {
  const db = buildSeed();
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
  return db;
}

const invokedDirectly =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (invokedDirectly) {
  const db = resetDatabase();
  console.log(
    `Reseeded ${db.complaints.length} complaints and ${db.users.length} users into ${DB_FILE}\n` +
      'Demo password for every account: demo1234',
  );
}
