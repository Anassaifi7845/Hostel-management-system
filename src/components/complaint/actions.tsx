import { useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  HelpCircle,
  MessageSquarePlus,
  PauseCircle,
  PlayCircle,
  RotateCcw,
  UserCheck,
  Wrench,
  XCircle,
} from 'lucide-react';
import { api } from '../../lib/api';
import { PRIORITY_META } from '../../lib/catalog';
import { toLocalInput } from '../../lib/format';
import type { Complaint } from '../../lib/types';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { Badge, Button, Spinner } from '../ui/primitives';
import { Field, Input, PhotoUploader, Select, StarRating, Textarea } from '../ui/form';
import { Modal } from '../ui/overlays';
import { Avatar } from '../ui/primitives';
import { cn } from '../../lib/cn';

type ActionKey =
  | 'assign'
  | 'schedule'
  | 'start'
  | 'hold'
  | 'resolve'
  | 'confirm'
  | 'reopen'
  | 'cancel'
  | 'note'
  | 'info'
  | 'resume'
  | null;

const DURATIONS = [1, 2, 3, 4, 6, 8];

/* ------------------------------------------------------------------ */
/* Assign                                                              */
/* ------------------------------------------------------------------ */

function AssignDialog({
  complaint,
  open,
  onClose,
}: {
  complaint: Complaint;
  open: boolean;
  onClose: () => void;
}) {
  const { technicians, act } = useData();
  const [selected, setSelected] = useState(complaint.assignedTechnicianId ?? '');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      await act(() => api.assign(complaint.id, selected, note.trim()), 'Technician assigned');
      onClose();
    } catch {
      /* toast already shown */
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={complaint.assignedTechnicianId ? 'Reassign this job' : 'Assign a technician'}
      description={`${complaint.id} · Block ${complaint.block}, Room ${complaint.room} · ${PRIORITY_META[complaint.priority].label} priority`}
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" onClick={() => void submit()} loading={busy} disabled={!selected}>
            {complaint.assignedTechnicianId ? 'Reassign' : 'Assign'}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <p className="text-[12px] text-muted">
          Workload reflects jobs that are still open. Assigning notifies the technician immediately.
        </p>
        <div className="space-y-2">
          {technicians.map((tech) => {
            const active = selected === tech.id;
            return (
              <button
                key={tech.id}
                type="button"
                onClick={() => setSelected(tech.id)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors',
                  active
                    ? 'border-navy/60 bg-navy/[0.04]'
                    : 'border-line bg-white hover:border-blue/50 hover:bg-canvas',
                )}
              >
                <Avatar name={tech.name} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] font-semibold text-navy">
                    {tech.name}
                  </span>
                  <span className="block truncate text-[11px] text-faint">
                    {tech.trade} · {tech.activeJobs} open job{tech.activeJobs === 1 ? '' : 's'}
                  </span>
                </span>
                <Badge
                  tone={
                    tech.workload === 'high' ? 'danger' : tech.workload === 'balanced' ? 'warning' : 'success'
                  }
                >
                  {tech.workload}
                </Badge>
                {active ? <CheckCircle2 className="size-4 text-navy" aria-hidden /> : null}
              </button>
            );
          })}
        </div>
        <Field label="Note for the technician" optional>
          <Input
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Anything useful before they visit?"
            maxLength={200}
          />
        </Field>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Schedule                                                            */
/* ------------------------------------------------------------------ */

function ScheduleDialog({
  complaint,
  open,
  onClose,
}: {
  complaint: Complaint;
  open: boolean;
  onClose: () => void;
}) {
  const { act } = useData();
  const [when, setWhen] = useState(
    complaint.scheduledFor ? toLocalInput(new Date(complaint.scheduledFor)) : toLocalInput(),
  );
  const [duration, setDuration] = useState(complaint.visitDurationHours ?? 2);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    const date = new Date(when);
    if (Number.isNaN(date.getTime())) {
      setError('Pick a valid date and time.');
      return;
    }
    setBusy(true);
    try {
      await act(
        () => api.schedule(complaint.id, date.toISOString(), duration, note.trim()),
        complaint.status === 'scheduled' ? 'Visit rescheduled' : 'Visit scheduled',
      );
      onClose();
    } catch {
      /* toast already shown */
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={complaint.status === 'scheduled' ? 'Reschedule the visit' : 'Schedule a visit'}
      description="The expected completion window is derived from the visit time plus on-site duration."
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" onClick={() => void submit()} loading={busy}>
            Save visit
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Visit date and time" htmlFor="visit" required error={error}>
          <Input
            id="visit"
            type="datetime-local"
            value={when}
            onChange={(event) => {
              setWhen(event.target.value);
              setError('');
            }}
          />
        </Field>
        <Field label="Expected time on site" htmlFor="duration" hint="Used to calculate the completion window.">
          <Select
            id="duration"
            value={duration}
            onChange={(event) => setDuration(Number(event.target.value))}
          >
            {DURATIONS.map((hours) => (
              <option key={hours} value={hours}>
                {hours} hour{hours === 1 ? '' : 's'}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Note for the student" optional>
          <Input
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="e.g. Please keep the room accessible after 4 PM"
            maxLength={200}
          />
        </Field>
        {complaint.availability ? (
          <p className="rounded-lg border border-line bg-canvas/70 px-3 py-2 text-[11.5px] text-muted">
            <span className="font-medium text-ink">Student availability: </span>
            {complaint.availability}
          </p>
        ) : null}
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Simple text dialogs                                                 */
/* ------------------------------------------------------------------ */

function TextDialog({
  open,
  onClose,
  title,
  description,
  label,
  placeholder,
  minLength = 5,
  submitLabel,
  variant = 'primary',
  onSubmit,
  withRating = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  label: string;
  placeholder: string;
  minLength?: number;
  submitLabel: string;
  variant?: 'primary' | 'danger';
  onSubmit: (value: string, rating: number) => Promise<void>;
  withRating?: boolean;
}) {
  const [value, setValue] = useState('');
  const [rating, setRating] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    if (withRating && !rating) {
      setError('Choose a rating from 1 to 5.');
      return;
    }
    if (!withRating && value.trim().length < minLength) {
      setError(`Please write at least ${minLength} characters.`);
      return;
    }
    setBusy(true);
    try {
      await onSubmit(value.trim(), rating);
      onClose();
    } catch {
      /* toast shown */
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button variant={variant} size="sm" onClick={() => void submit()} loading={busy}>
            {submitLabel}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {withRating ? (
          <div>
            <p className="field-label">How well was it fixed?</p>
            <StarRating value={rating} onChange={(next) => { setRating(next); setError(''); }} size="lg" />
          </div>
        ) : null}
        <Field label={label} required error={error}>
          <Textarea
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
              setError('');
            }}
            placeholder={placeholder}
            maxLength={500}
          />
        </Field>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Resolve                                                             */
/* ------------------------------------------------------------------ */

function ResolveDialog({
  complaint,
  open,
  onClose,
}: {
  complaint: Complaint;
  open: boolean;
  onClose: () => void;
}) {
  const { act } = useData();
  const [note, setNote] = useState('');
  const [photos, setPhotos] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    if (note.trim().length < 10) {
      setError('Describe the work done in at least 10 characters.');
      return;
    }
    if (!photos.length) {
      setError('Attach at least one completion photo.');
      return;
    }
    setBusy(true);
    try {
      const payload = new FormData();
      payload.append('note', note.trim());
      for (const photo of photos) payload.append('photos', photo);
      await act(() => api.resolve(complaint.id, payload), 'Marked resolved — waiting for the student');
      onClose();
    } catch {
      /* toast shown */
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Mark job resolved"
      description="The student still has to confirm. A note and at least one photo are required."
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" onClick={() => void submit()} loading={busy}>
            Submit for confirmation
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field
          label="What was done?"
          required
          error={error && !photos.length ? error : undefined}
          hint="Be specific — this goes on the permanent record."
        >
          <Textarea
            value={note}
            onChange={(event) => {
              setNote(event.target.value);
              setError('');
            }}
            placeholder="e.g. Replaced the leaking PVC joint under the washbasin and tested for 10 minutes."
            maxLength={500}
          />
        </Field>
        <Field
          label="Completion photos"
          required
          error={error && photos.length > 0 ? error : undefined}
          hint="At least one image. Up to four."
        >
          <PhotoUploader files={photos} onChange={setPhotos} />
        </Field>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Action bar                                                          */
/* ------------------------------------------------------------------ */

export function ComplaintActionBar({ complaint }: { complaint: Complaint }) {
  const { user } = useAuth();
  const { act } = useData();
  const [action, setAction] = useState<ActionKey>(null);
  const [starting, setStarting] = useState(false);
  const [resuming, setResuming] = useState(false);

  if (!user) return null;

  const isOwner = complaint.studentId === user.id;
  const isAssignedTech = complaint.assignedTechnicianId === user.id;
  const canSchedule =
    (user.role === 'warden' || (user.role === 'technician' && isAssignedTech)) &&
    ['assigned', 'scheduled', 'in_progress', 'awaiting_info'].includes(complaint.status);

  const buttons: React.ReactNode[] = [];

  if (user.role === 'warden') {
    if (['submitted', 'reopened'].includes(complaint.status)) {
      buttons.push(
        <Button
          key="review"
          variant="secondary"
          size="sm"
          onClick={() =>
            void act(() => api.review(complaint.id, 'Reviewed by the warden console.'), 'Marked under review')
          }
        >
          Mark under review
        </Button>,
      );
    }
    buttons.push(
      <Button key="assign" size="sm" icon={<UserCheck className="size-3.5" aria-hidden />} onClick={() => setAction('assign')}>
        {complaint.assignedTechnicianId ? 'Reassign' : 'Assign technician'}
      </Button>,
    );
    if (canSchedule) {
      buttons.push(
        <Button key="schedule" variant="secondary" size="sm" icon={<CalendarClock className="size-3.5" aria-hidden />} onClick={() => setAction('schedule')}>
          Schedule visit
        </Button>,
      );
    }
    if (complaint.open) {
      buttons.push(
        <Button key="hold" variant="ghost" size="sm" icon={<PauseCircle className="size-3.5" aria-hidden />} onClick={() => setAction('hold')}>
          Put on hold
        </Button>,
        <Button key="note" variant="ghost" size="sm" icon={<MessageSquarePlus className="size-3.5" aria-hidden />} onClick={() => setAction('note')}>
          Add update
        </Button>,
        <Button key="cancel" variant="ghost" size="sm" className="text-rose hover:bg-rose/10" icon={<XCircle className="size-3.5" aria-hidden />} onClick={() => setAction('cancel')}>
          Cancel
        </Button>,
      );
    }
    if (['on_hold', 'awaiting_info'].includes(complaint.status)) {
      buttons.push(
        <Button key="resume" variant="secondary" size="sm" icon={<PlayCircle className="size-3.5" aria-hidden />} onClick={() => setAction('resume')}>
          Resume work
        </Button>,
      );
    }
  }

  if (user.role === 'technician' && isAssignedTech) {
    if (complaint.status === 'assigned') {
      buttons.push(
        <Button
          key="accept"
          size="sm"
          icon={<UserCheck className="size-3.5" aria-hidden />}
          onClick={() => void act(() => api.accept(complaint.id), 'Job accepted')}
        >
          Accept job
        </Button>,
      );
    }
    if (canSchedule) {
      buttons.push(
        <Button key="schedule" variant={complaint.status === 'assigned' ? 'secondary' : 'primary'} size="sm" icon={<CalendarClock className="size-3.5" aria-hidden />} onClick={() => setAction('schedule')}>
          {complaint.status === 'scheduled' ? 'Reschedule visit' : 'Schedule visit'}
        </Button>,
      );
    }
    if (['assigned', 'scheduled', 'reopened'].includes(complaint.status)) {
      buttons.push(
        <Button
          key="start"
          size="sm"
          loading={starting}
          icon={<Wrench className="size-3.5" aria-hidden />}
          onClick={async () => {
            setStarting(true);
            try {
              await act(() => api.start(complaint.id), 'Work started');
            } finally {
              setStarting(false);
            }
          }}
        >
          Start work
        </Button>,
      );
    }
    if (['in_progress', 'scheduled', 'assigned'].includes(complaint.status)) {
      buttons.push(
        <Button key="note" variant="secondary" size="sm" icon={<MessageSquarePlus className="size-3.5" aria-hidden />} onClick={() => setAction('note')}>
          Progress note
        </Button>,
      );
    }
    if (['in_progress', 'scheduled', 'on_hold'].includes(complaint.status)) {
      buttons.push(
        <Button key="resolve" variant="soft" size="sm" icon={<CheckCircle2 className="size-3.5" aria-hidden />} onClick={() => setAction('resolve')}>
          Mark resolved
        </Button>,
      );
    }
    if (['in_progress', 'scheduled', 'assigned'].includes(complaint.status)) {
      buttons.push(
        <Button key="hold" variant="ghost" size="sm" icon={<PauseCircle className="size-3.5" aria-hidden />} onClick={() => setAction('hold')}>
          Blocked / on hold
        </Button>,
        <Button key="info" variant="ghost" size="sm" icon={<HelpCircle className="size-3.5" aria-hidden />} onClick={() => setAction('info')}>
          Request info
        </Button>,
      );
    }
    if (['on_hold', 'awaiting_info'].includes(complaint.status)) {
      buttons.push(
        <Button
          key="resume"
          size="sm"
          loading={resuming}
          icon={<PlayCircle className="size-3.5" aria-hidden />}
          onClick={async () => {
            setResuming(true);
            try {
              await act(() => api.resume(complaint.id), 'Work resumed');
            } finally {
              setResuming(false);
            }
          }}
        >
          Resume work
        </Button>,
      );
    }
  }

  if (user.role === 'student' && isOwner) {
    if (complaint.status === 'resolved') {
      buttons.push(
        <Button key="confirm" size="sm" icon={<CheckCircle2 className="size-3.5" aria-hidden />} onClick={() => setAction('confirm')}>
          Confirm repair
        </Button>,
        <Button key="reopen" variant="secondary" size="sm" icon={<RotateCcw className="size-3.5" aria-hidden />} onClick={() => setAction('reopen')}>
          Still not fixed
        </Button>,
      );
    }
    if (complaint.status === 'confirmed') {
      buttons.push(
        <Button key="reopen" variant="secondary" size="sm" icon={<RotateCcw className="size-3.5" aria-hidden />} onClick={() => setAction('reopen')}>
          Problem came back
        </Button>,
      );
    }
    if (complaint.open && complaint.status !== 'resolved') {
      buttons.push(
        <Button key="cancel" variant="ghost" size="sm" className="text-rose hover:bg-rose/10" icon={<XCircle className="size-3.5" aria-hidden />} onClick={() => setAction('cancel')}>
          Cancel complaint
        </Button>,
      );
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {buttons.length ? (
          buttons
        ) : (
          <p className="text-[12.5px] leading-relaxed text-muted">
            {complaint.status === 'resolved'
              ? 'Waiting for the student to confirm this repair.'
              : complaint.status === 'confirmed'
                ? 'This complaint is closed. Nothing left to do.'
                : complaint.status === 'cancelled'
                  ? 'This complaint was cancelled.'
                  : user.role === 'technician' && !isAssignedTech
                    ? 'This job is not assigned to you.'
                    : 'No actions are available for your role right now.'}
          </p>
        )}
      </div>

      <AssignDialog complaint={complaint} open={action === 'assign'} onClose={() => setAction(null)} />
      <ScheduleDialog complaint={complaint} open={action === 'schedule'} onClose={() => setAction(null)} />
      <ResolveDialog complaint={complaint} open={action === 'resolve'} onClose={() => setAction(null)} />

      <TextDialog
        open={action === 'hold'}
        onClose={() => setAction(null)}
        title="Put this job on hold"
        description="The reason is shown to the student and kept on the timeline."
        label="Why can't work continue?"
        placeholder="e.g. Waiting for a replacement LED batten from stores."
        submitLabel="Put on hold"
        onSubmit={async (value) => {
          await act(() => api.hold(complaint.id, value), 'Job placed on hold');
        }}
      />

      <TextDialog
        open={action === 'resume'}
        onClose={() => setAction(null)}
        title="Resume work"
        description="This returns the job to the active queue."
        label="Optional note"
        placeholder="e.g. Parts arrived, visit rebooked for tomorrow."
        minLength={0}
        submitLabel="Resume"
        onSubmit={async (value) => {
          await act(() => api.resume(complaint.id, value), 'Work resumed');
        }}
      />

      <TextDialog
        open={action === 'note'}
        onClose={() => setAction(null)}
        title="Add a progress update"
        description="Visible to the student on their timeline."
        label="Update"
        placeholder="e.g. Drain cleared, testing water flow now."
        submitLabel="Post update"
        onSubmit={async (value) => {
          await act(() => api.addNote(complaint.id, value), 'Update posted');
        }}
      />

      <TextDialog
        open={action === 'info'}
        onClose={() => setAction(null)}
        title="Request more information"
        description="The complaint pauses until the student responds."
        label="What do you need from the student?"
        placeholder="e.g. Is the room accessible between 10 AM and 12 PM?"
        submitLabel="Send request"
        onSubmit={async (value) => {
          await act(() => api.requestInfo(complaint.id, value), 'Information requested');
        }}
      />

      <TextDialog
        open={action === 'reopen'}
        onClose={() => setAction(null)}
        title="Reopen this complaint"
        description="Tell us what is still wrong. The technician and warden are notified immediately."
        label="What is still wrong?"
        placeholder="e.g. The leak started again after two days."
        minLength={10}
        submitLabel="Reopen complaint"
        variant="danger"
        onSubmit={async (value) => {
          await act(() => api.reopen(complaint.id, value), 'Complaint reopened');
        }}
      />

      <TextDialog
        open={action === 'cancel'}
        onClose={() => setAction(null)}
        title="Cancel this complaint"
        description="The record stays, but the job leaves the maintenance queue."
        label="Reason for cancelling"
        placeholder="e.g. Filed twice by mistake."
        minLength={5}
        submitLabel="Cancel complaint"
        variant="danger"
        onSubmit={async (value) => {
          await act(() => api.cancel(complaint.id, value), 'Complaint cancelled');
        }}
      />

      <TextDialog
        open={action === 'confirm'}
        onClose={() => setAction(null)}
        title="Confirm the repair"
        description="This closes the complaint. If the problem returns, you can reopen it later."
        label="Anything to add for the maintenance team?"
        placeholder="Optional feedback about the repair or the technician."
        minLength={0}
        submitLabel="Confirm and close"
        withRating
        onSubmit={async (value, rating) => {
          await act(() => api.confirm(complaint.id, rating, value), 'Complaint closed — thank you');
        }}
      />
    </>
  );
}

export function ActionSpinner() {
  return (
    <span className="inline-flex items-center gap-2 text-[12px] text-faint">
      <Spinner className="size-3.5" /> Sending…
    </span>
  );
}
