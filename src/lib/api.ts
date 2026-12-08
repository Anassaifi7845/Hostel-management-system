import type {
  Analytics,
  AppNotification,
  Complaint,
  ComplaintFilters,
  DemoAccount,
  Technician,
  TrackedComplaint,
  User,
} from './types';

const TOKEN_KEY = 'lpu-hostel-care-token';

export const tokenStore = {
  get(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token: string) {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {
      /* storage can be unavailable in private mode */
    }
  },
  clear() {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* ignore */
    }
  },
};

export class ApiError extends Error {
  status: number;
  fields?: Record<string, string>;

  constructor(message: string, status: number, fields?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = tokenStore.get();
  const headers = new Headers(init.headers);
  if (!(init.body instanceof FormData) && init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(path, { ...init, headers });
  } catch {
    throw new ApiError(
      'Cannot reach the API server. Make sure `npm run dev` is still running.',
      0,
    );
  }

  const text = await response.text();
  const payload = text ? (JSON.parse(text) as Record<string, unknown>) : {};

  if (!response.ok) {
    const message =
      typeof payload.error === 'string' ? payload.error : `Request failed (${response.status}).`;
    throw new ApiError(
      message,
      response.status,
      (payload.fields as Record<string, string> | undefined) ?? undefined,
    );
  }
  return payload as T;
}

const qs = (filters: Record<string, string | undefined>) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  const s = params.toString();
  return s ? `?${s}` : '';
};

export const api = {
  health: () => request<{ ok: boolean; demo: boolean; records: number }>('/api/health'),

  login: (email: string, password: string) =>
    request<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  me: () => request<{ user: User }>('/api/auth/me'),

  logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  demoAccounts: () =>
    request<{ demo: boolean; password: string; accounts: DemoAccount[] }>('/api/auth/demo-accounts'),

  complaints: (filters: ComplaintFilters = {}) =>
    request<{ complaints: Complaint[] }>(
      `/api/complaints${qs(filters as Record<string, string | undefined>)}`,
    ),

  complaint: (id: string) =>
    request<{ complaint: Complaint }>(`/api/complaints/${encodeURIComponent(id)}`),

  createComplaint: (form: FormData) =>
    request<{ complaint: Complaint }>('/api/complaints', { method: 'POST', body: form }),

  review: (id: string, note?: string) =>
    request<{ complaint: Complaint }>(`/api/complaints/${encodeURIComponent(id)}/review`, {
      method: 'POST',
      body: JSON.stringify({ note }),
    }),

  assign: (id: string, technicianId: string, note?: string) =>
    request<{ complaint: Complaint }>(`/api/complaints/${encodeURIComponent(id)}/assign`, {
      method: 'POST',
      body: JSON.stringify({ technicianId, note }),
    }),

  accept: (id: string) =>
    request<{ complaint: Complaint }>(`/api/complaints/${encodeURIComponent(id)}/accept`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),

  schedule: (id: string, scheduledFor: string, durationHours: number, note?: string) =>
    request<{ complaint: Complaint }>(`/api/complaints/${encodeURIComponent(id)}/schedule`, {
      method: 'POST',
      body: JSON.stringify({ scheduledFor, durationHours, note }),
    }),

  start: (id: string, note?: string) =>
    request<{ complaint: Complaint }>(`/api/complaints/${encodeURIComponent(id)}/start`, {
      method: 'POST',
      body: JSON.stringify({ note }),
    }),

  addNote: (id: string, message: string) =>
    request<{ complaint: Complaint }>(`/api/complaints/${encodeURIComponent(id)}/notes`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),

  hold: (id: string, reason: string) =>
    request<{ complaint: Complaint }>(`/api/complaints/${encodeURIComponent(id)}/hold`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),

  resume: (id: string, note?: string) =>
    request<{ complaint: Complaint }>(`/api/complaints/${encodeURIComponent(id)}/resume`, {
      method: 'POST',
      body: JSON.stringify({ note }),
    }),

  requestInfo: (id: string, message: string) =>
    request<{ complaint: Complaint }>(`/api/complaints/${encodeURIComponent(id)}/request-info`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),

  resolve: (id: string, form: FormData) =>
    request<{ complaint: Complaint }>(`/api/complaints/${encodeURIComponent(id)}/resolve`, {
      method: 'POST',
      body: form,
    }),

  confirm: (id: string, rating: number, comment?: string) =>
    request<{ complaint: Complaint }>(`/api/complaints/${encodeURIComponent(id)}/confirm`, {
      method: 'POST',
      body: JSON.stringify({ rating, comment }),
    }),

  reopen: (id: string, reason: string) =>
    request<{ complaint: Complaint }>(`/api/complaints/${encodeURIComponent(id)}/reopen`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),

  cancel: (id: string, reason: string) =>
    request<{ complaint: Complaint }>(`/api/complaints/${encodeURIComponent(id)}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),

  notifications: () =>
    request<{ notifications: AppNotification[]; unread: number }>('/api/notifications'),

  readAllNotifications: () =>
    request<{ ok: boolean }>('/api/notifications/read-all', { method: 'POST' }),

  readNotification: (id: string) =>
    request<{ ok: boolean }>(`/api/notifications/${encodeURIComponent(id)}/read`, {
      method: 'POST',
    }),

  technicians: () => request<{ technicians: Technician[] }>('/api/technicians'),

  analytics: () => request<Analytics>('/api/analytics'),

  track: (id: string) =>
    request<{ complaint: TrackedComplaint }>(`/api/track/${encodeURIComponent(id)}`),

  trackSamples: () => request<{ ids: string[] }>('/api/track/samples'),
};
