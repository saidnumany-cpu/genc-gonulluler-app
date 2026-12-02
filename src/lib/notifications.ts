import type { IconName } from '@/components/Icon';
import { daysLeft, relativeDay, taskTime } from './dates';
import { formatNumber } from './impact';
import type { Claim, Task } from './types';

export type NotificationTone = 'success' | 'warn' | 'info' | 'red';

export interface AppNotification {
  id: string;
  icon: IconName;
  tone: NotificationTone;
  title: string;
  body: string;
  time: number;
  unread: boolean;
  /** Dokununca açılacak görev. */
  taskId?: string;
  /** Görev yoksa açılacak sayfa. */
  href?: '/etki' | '/gorev-ac';
}

const ms = (t?: { toMillis?: () => number }) => t?.toMillis?.() ?? 0;
const DAY = 86400000;

/**
 * Uygulama içi bildirimler: kurum onayları, düzeltme istekleri, açtığın görevlerin durumu,
 * yeteneğine uygun yeni görevler ve yaklaşan son tarihler. Hepsi mevcut verilerden türetilir.
 */
export function buildNotifications({
  uid,
  tasks,
  claims,
  myTasks,
  saved,
  isMatch,
  lastRead,
}: {
  uid?: string;
  tasks: Task[];
  claims: Claim[];
  myTasks: Task[];
  saved: string[];
  isMatch: (t: Task) => boolean;
  lastRead: number;
}): AppNotification[] {
  const now = Date.now();
  const today = new Date(new Date().setHours(0, 0, 0, 0)).getTime();
  const list: Omit<AppNotification, 'unread'>[] = [];
  const claimed = new Set(claims.map((c) => c.taskId));

  for (const c of claims) {
    if (c.status === 'approved') {
      list.push({
        id: `ok-${c.id}`,
        icon: 'heart',
        tone: 'success',
        title: 'Görevin onaylandı',
        body: `${c.org}, “${c.taskTitle}” görevini onayladı: ${formatNumber(c.impact ?? 0)} kişiye ulaştın.${c.story ? ` “${c.story}”` : ''}`,
        time: ms(c.approvedAt) || ms(c.submittedAt),
        taskId: c.taskId,
      });
    } else if (c.status === 'submitted') {
      list.push({
        id: `sub-${c.id}`,
        icon: 'clock',
        tone: 'info',
        title: 'Teslimin kuruma iletildi',
        body: `“${c.taskTitle}” için ${c.org} ekibinin onayı bekleniyor.`,
        time: ms(c.submittedAt),
        taskId: c.taskId,
      });
    } else if ((c.status === 'claimed' || c.status === 'rejected') && c.submittedAt) {
      list.push({
        id: `fix-${c.id}-${ms(c.submittedAt)}`,
        icon: 'pen',
        tone: 'warn',
        title: 'Düzeltme istendi',
        body: `${c.org}, “${c.taskTitle}” teslimini sana geri gönderdi. Göz atıp yeniden teslim edebilirsin.`,
        time: ms(c.submittedAt) + 1,
        taskId: c.taskId,
      });
    }
  }

  for (const t of myTasks) {
    const base = { taskId: t.active ? t.id : undefined, href: t.active ? undefined : ('/gorev-ac' as const), time: ms(t.createdAt) };
    if (t.review === 'rejected') {
      list.push({ ...base, id: `my-rej-${t.id}`, icon: 'shield', tone: 'warn', title: 'Görevin yayınlanmadı', body: `“${t.title}” yönetici tarafından reddedildi. Düzenleyip yeniden açabilirsin.` });
    } else if (t.review === 'pending') {
      list.push({ ...base, id: `my-pen-${t.id}`, icon: 'clock', tone: 'info', title: 'Görevin onay bekliyor', body: `“${t.title}” yönetici onayından sonra yayına çıkacak.` });
    } else if (t.active) {
      list.push({ ...base, id: `my-pub-${t.id}`, icon: 'check', tone: 'success', title: 'Görevin yayında', body: `“${t.title}” artık diğer gönüllüler tarafından görülebiliyor.` });
    }
  }

  // Yeteneğine uygun, son iki haftada açılmış görevler (en yeni 5).
  tasks
    .filter((t) => isMatch(t) && !claimed.has(t.id) && t.createdBy !== uid && now - ms(t.createdAt) < 14 * DAY)
    .slice(0, 5)
    .forEach((t) =>
      list.push({
        id: `new-${t.id}`,
        icon: 'star',
        tone: 'red',
        title: 'Yeteneğine uygun yeni görev',
        body: `${t.org}: “${t.title}”`,
        time: ms(t.createdAt),
        taskId: t.id,
      }),
    );

  // Yaklaşan tarihler: üstlendiğin ya da kaydettiğin görevler.
  for (const t of tasks) {
    const c = claims.find((x) => x.taskId === t.id);
    const mine = c && (c.status === 'claimed' || c.status === 'rejected');
    if (!mine && !saved.includes(t.id)) continue;
    const time = taskTime(t);
    const soon = time && time.start.getTime() - now < 2 * DAY && time.start.getTime() > now;
    if (mine && soon) {
      list.push({
        id: `soon-${t.id}-${time!.start.getTime()}`,
        icon: 'bell',
        tone: 'red',
        title: `${relativeDay(time!.start)} görevin var`,
        body: `“${t.title}” · ${t.place ?? t.city}. Saat ${String(time!.start.getHours()).padStart(2, '0')}:${String(time!.start.getMinutes()).padStart(2, '0')}.`,
        time: today,
        taskId: t.id,
      });
      continue;
    }
    const left = daysLeft(t);
    if (left !== null && left >= 0 && left <= 2) {
      list.push({
        id: `dl-${t.id}-${t.deadline}`,
        icon: 'clock',
        tone: 'warn',
        title: left === 0 ? 'Bugün son gün' : `Son ${left} gün`,
        body: mine ? `“${t.title}” için teslim tarihin yaklaşıyor.` : `Kaydettiğin “${t.title}” görevinin başvurusu kapanmak üzere.`,
        time: today,
        taskId: t.id,
      });
    }
  }

  return list
    .filter((n) => n.time > 0)
    .sort((a, b) => b.time - a.time)
    .slice(0, 40)
    .map((n) => ({ ...n, unread: n.time > lastRead }));
}

export function timeAgo(ms: number, now = Date.now()) {
  const m = Math.floor((now - ms) / 60000);
  if (m < 1) return 'şimdi';
  if (m < 60) return `${m} dk önce`;
  const h = Math.floor(m / 60);
  if (h < 24) return h === 0 ? 'bugün' : `${h} sa önce`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d} gün önce`;
  if (d < 30) return `${Math.floor(d / 7)} hafta önce`;
  return `${Math.floor(d / 30)} ay önce`;
}
