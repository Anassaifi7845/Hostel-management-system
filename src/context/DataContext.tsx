import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api, ApiError } from '../lib/api';
import type { Analytics, AppNotification, Complaint, Technician } from '../lib/types';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

interface DataValue {
  complaints: Complaint[];
  notifications: AppNotification[];
  unread: number;
  technicians: Technician[];
  analytics: Analytics | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  getById: (id: string) => Complaint | undefined;
  act: <T>(fn: () => Promise<T>, success?: string) => Promise<T>;
  markAllRead: () => Promise<void>;
  markRead: (id: string) => Promise<void>;
}

const DataContext = createContext<DataValue | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!user) {
      setComplaints([]);
      setNotifications([]);
      setTechnicians([]);
      setAnalytics(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [complaintRes, notificationRes] = await Promise.all([
        api.complaints(),
        api.notifications(),
      ]);
      setComplaints(complaintRes.complaints);
      setNotifications(notificationRes.notifications);

      if (user.role === 'warden') {
        const [techRes, analyticsRes] = await Promise.all([api.technicians(), api.analytics()]);
        setTechnicians(techRes.technicians);
        setAnalytics(analyticsRes);
      }
    } catch (err) {
      const message =
        err instanceof ApiError ? err.message : 'Could not load your workspace. Please retry.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const act = useCallback(
    async <T,>(fn: () => Promise<T>, success?: string): Promise<T> => {
      try {
        const result = await fn();
        await refresh();
        if (success) toast({ title: success, tone: 'success' });
        return result;
      } catch (err) {
        toast({
          title: err instanceof ApiError ? err.message : 'Something went wrong. Please try again.',
          tone: 'error',
        });
        throw err;
      }
    },
    [refresh, toast],
  );

  const markAllRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await api.readAllNotifications();
    } catch {
      toast({ title: 'Could not update notifications.', tone: 'error' });
    }
  }, [toast]);

  const markRead = useCallback(async (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    try {
      await api.readNotification(id);
    } catch {
      /* non-critical: the next refresh reconciles state */
    }
  }, []);

  const getById = useCallback(
    (id: string) => complaints.find((c) => c.id.toLowerCase() === id.toLowerCase()),
    [complaints],
  );

  const value = useMemo(
    () => ({
      complaints,
      notifications,
      unread: notifications.filter((n) => !n.read).length,
      technicians,
      analytics,
      loading,
      error,
      refresh,
      getById,
      act,
      markAllRead,
      markRead,
    }),
    [
      complaints,
      notifications,
      technicians,
      analytics,
      loading,
      error,
      refresh,
      getById,
      act,
      markAllRead,
      markRead,
    ],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside <DataProvider>');
  return ctx;
}
