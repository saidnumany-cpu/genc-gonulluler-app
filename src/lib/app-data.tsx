import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from './auth-context';
import { useMyClaims, useMyTasks, useTasks } from './data';
import { buildNotifications, type AppNotification } from './notifications';
import { isExpired } from './dates';
import { categoriesForSkills, type Category, type Claim, type Task } from './types';

interface AppData {
  /** Yayındaki tüm görevler (süresi geçenler dahil). */
  tasks: Task[];
  /** Başvurusu hâlâ açık görevler. */
  openTasks: Task[];
  tasksLoading: boolean;
  claims: Claim[];
  claimByTask: Record<string, Claim>;
  myTasks: Task[];
  myCategories: Category[];
  isMatch: (t: Task) => boolean;
  saved: string[];
  isSaved: (taskId: string) => boolean;
  toggleSave: (taskId: string) => void;
  notifications: AppNotification[];
  unreadCount: number;
  markAllRead: () => void;
}

const Ctx = createContext<AppData | null>(null);

const SAVED_KEY = (uid: string) => `gg.saved.${uid}`;
const READ_KEY = (uid: string) => `gg.notifRead.${uid}`;

/** Görevleri, kullanıcının üstlendiklerini, kaydettiklerini ve bildirimlerini tek yerden yönetir. */
export function AppDataProvider({ children }: { children: ReactNode }) {
  const { user, profile } = useAuth();
  const uid = user?.uid;
  const { tasks, loading } = useTasks(!!user);
  const claims = useMyClaims(uid);
  const myTasks = useMyTasks(uid);
  const [saved, setSaved] = useState<string[]>([]);
  const [lastRead, setLastRead] = useState<number | null>(null);

  // Kaydedilenler ve bildirim okuma zamanı cihazda tutulur.
  useEffect(() => {
    if (!uid) return;
    AsyncStorage.multiGet([SAVED_KEY(uid), READ_KEY(uid)])
      .then(([[, s], [, r]]) => {
        setSaved(s ? JSON.parse(s) : []);
        // İlk açılışta son bir haftayı yeni say; sonrasında okundu zamanını kullan.
        setLastRead(r ? Number(r) : Date.now() - 7 * 86400000);
      })
      .catch(() => setLastRead(Date.now()));
  }, [uid]);

  const toggleSave = useCallback(
    (taskId: string) => {
      if (!uid) return;
      setSaved((prev) => {
        const next = prev.includes(taskId) ? prev.filter((x) => x !== taskId) : [taskId, ...prev];
        AsyncStorage.setItem(SAVED_KEY(uid), JSON.stringify(next)).catch(() => {});
        return next;
      });
    },
    [uid],
  );

  const markAllRead = useCallback(() => {
    if (!uid) return;
    const now = Date.now();
    setLastRead(now);
    AsyncStorage.setItem(READ_KEY(uid), String(now)).catch(() => {});
  }, [uid]);

  const value = useMemo<AppData>(() => {
    const myCategories = categoriesForSkills(profile?.skills ?? []);
    const claimByTask = Object.fromEntries(claims.map((c) => [c.taskId, c]));
    const isMatch = (t: Task) => myCategories.includes(t.category);
    const openTasks = tasks.filter((t) => !isExpired(t));
    const notifications = buildNotifications({ uid, tasks: openTasks, claims, myTasks, saved, isMatch, lastRead: lastRead ?? Date.now() });
    return {
      tasks,
      openTasks,
      tasksLoading: loading,
      claims,
      claimByTask,
      myTasks,
      myCategories,
      isMatch,
      saved,
      isSaved: (id) => saved.includes(id),
      toggleSave,
      notifications,
      unreadCount: notifications.filter((n) => n.unread).length,
      markAllRead,
    };
  }, [tasks, loading, claims, myTasks, profile?.skills, saved, lastRead, uid, toggleSave, markAllRead]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppData() {
  const v = useContext(Ctx);
  if (!v) throw new Error('AppDataProvider eksik');
  return v;
}
