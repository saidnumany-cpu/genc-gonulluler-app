import { Linking, Platform } from 'react-native';
import type { Task } from './types';

const MONTHS = ['ocak', 'şubat', 'mart', 'nisan', 'mayıs', 'haziran', 'temmuz', 'ağustos', 'eylül', 'ekim', 'kasım', 'aralık'];
const DAYS = ['pazar', 'pazartesi', 'salı', 'çarşamba', 'perşembe', 'cuma', 'cumartesi'];
const DAY_MS = 86400000;

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** "YYYY-MM-DD" ya da "YYYY-MM-DDTHH:mm" metnini yerel saatle Date'e çevirir. */
function parseLocal(iso: string): Date | null {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/);
  if (!m) return null;
  return new Date(+m[1], +m[2] - 1, +m[3], m[4] ? +m[4] : 0, m[5] ? +m[5] : 0);
}

export interface TaskTime {
  start: Date;
  end: Date;
  /** "Her Cumartesi" gibi tekrarlayan etkinlik mi? */
  recurring: boolean;
}

/**
 * Yerinde görevin başlangıç ve bitişini bulur. Önce `startsAt`, yoksa serbest metin `when`
 * ("16 Kasım Cmt, 10:00–13:00" ya da "Her Çarşamba 16:00–17:30") okunur.
 */
export function taskTime(task: Task, now = new Date()): TaskTime | null {
  if (task.mode !== 'yerinde') return null;
  const minutes = task.minutes || 60;
  if (task.startsAt) {
    const start = parseLocal(task.startsAt);
    if (start) return { start, end: new Date(start.getTime() + minutes * 60000), recurring: false };
  }
  const text = (task.when ?? '').toLocaleLowerCase('tr-TR');
  if (!text) return null;
  const times = [...text.matchAll(/(\d{1,2})[:.](\d{2})/g)].map((m) => [+m[1], +m[2]] as const);
  const [h, min] = times[0] ?? [10, 0];
  const withEnd = (start: Date) => {
    const e = times[1];
    const end = e ? new Date(start.getFullYear(), start.getMonth(), start.getDate(), e[0], e[1]) : null;
    return end && end > start ? end : new Date(start.getTime() + minutes * 60000);
  };

  const weekly = text.match(/her\s+(pazartesi|salı|çarşamba|perşembe|cumartesi|cuma|pazar)/);
  if (weekly) {
    const target = DAYS.indexOf(weekly[1]);
    const d = startOfDay(now);
    let add = (target - d.getDay() + 7) % 7;
    const today = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, min);
    if (add === 0 && today < now) add = 7;
    const start = new Date(d.getFullYear(), d.getMonth(), d.getDate() + add, h, min);
    return { start, end: withEnd(start), recurring: true };
  }

  const dm = text.match(/(\d{1,2})\s+(ocak|şubat|mart|nisan|mayıs|haziran|temmuz|ağustos|eylül|ekim|kasım|aralık)/);
  if (!dm) return null;
  const day = +dm[1];
  const month = MONTHS.indexOf(dm[2]);
  // Yıl yazılmamışsa görevin açıldığı tarihe en yakın yılı seç.
  const ref = task.createdAt?.toDate?.() ?? now;
  const candidates = [ref.getFullYear() - 1, ref.getFullYear(), ref.getFullYear() + 1].map((y) => new Date(y, month, day, h, min));
  const start = candidates.reduce((best, c) =>
    Math.abs(c.getTime() - ref.getTime() - 60 * DAY_MS) < Math.abs(best.getTime() - ref.getTime() - 60 * DAY_MS) ? c : best,
  );
  return { start, end: withEnd(start), recurring: false };
}

/** Son başvuru gününe kaç gün kaldı (bugün = 0, geçtiyse negatif). */
export function daysLeft(task: Task, now = new Date()): number | null {
  const d = task.deadline ? parseLocal(task.deadline) : null;
  if (!d) return null;
  return Math.round((startOfDay(d).getTime() - startOfDay(now).getTime()) / DAY_MS);
}

/** Başvurusu kapanmış ya da tarihi geçmiş tek seferlik etkinlik mi? */
export function isExpired(task: Task, now = new Date()): boolean {
  const left = daysLeft(task, now);
  if (left !== null && left < 0) return true;
  const t = taskTime(task, now);
  return !!t && !t.recurring && t.end < now;
}

/** "Son gün", "2 gün kaldı", "18 Ara'ya kadar" gibi kısa metin. */
export function deadlineLabel(task: Task, now = new Date()): { text: string; urgent: boolean } | null {
  const left = daysLeft(task, now);
  if (left === null || left < 0) return null;
  if (left === 0) return { text: 'Son gün', urgent: true };
  if (left <= 3) return { text: `${left} gün kaldı`, urgent: true };
  const d = parseLocal(task.deadline!)!;
  return { text: `${d.getDate()} ${shortMonth(d)} son başvuru`, urgent: false };
}

const shortMonth = (d: Date) => ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'][d.getMonth()];
const longDay = (d: Date) => ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'][d.getDay()];
const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

/** Takvim kutusu için: gün, ay ve saat. */
export function dateParts(d: Date) {
  return {
    day: String(d.getDate()),
    month: shortMonth(d).toLocaleUpperCase('tr-TR'),
    weekday: longDay(d),
    /** Pzt, Sal, Çar, Per, Cum, Cmt, Paz */
    short: ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'][d.getDay()],
    time: hhmm(d),
  };
}

/** "Bugün", "Yarın", "Cumartesi" ya da "12 Ara". */
export function relativeDay(d: Date, now = new Date()) {
  const diff = Math.round((startOfDay(d).getTime() - startOfDay(now).getTime()) / DAY_MS);
  if (diff === 0) return 'Bugün';
  if (diff === 1) return 'Yarın';
  if (diff > 1 && diff < 7) return longDay(d);
  return `${d.getDate()} ${shortMonth(d)}`;
}

export const formatDuration = (minutes: number) => {
  if (minutes < 60) return `${minutes} dk`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} sa ${m} dk` : `${h} sa`;
};

/** Toplam dakikayı "12,5" gibi saat metnine çevirir. */
export const formatHours = (minutes: number) =>
  (Math.round((minutes / 60) * 10) / 10).toLocaleString('tr-TR', { maximumFractionDigits: 1 });

const gcal = (d: Date) =>
  `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}T${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}00`;

/** Görevi takvime ekleme bağlantısı (Google Takvim; iPhone'da da tarayıcıda açılır). */
export function calendarUrl(task: Task, time: TaskTime) {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${task.title} · Genç Gönüllüler`,
    dates: `${gcal(time.start)}/${gcal(time.end)}`,
    details: `${task.org}\n${task.impactText}\n\nAdımlar:\n${task.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`,
    location: [task.place, task.city].filter(Boolean).join(', '),
    ctz: 'Europe/Istanbul',
  });
  if (time.recurring) params.set('recur', 'RRULE:FREQ=WEEKLY');
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** Adresi harita uygulamasında açar: iPhone'da Apple Haritalar, diğerlerinde Google Haritalar. */
export function openMap(task: Task) {
  const q = encodeURIComponent([task.place, task.city].filter(Boolean).join(', '));
  const url = Platform.OS === 'ios' ? `https://maps.apple.com/?q=${q}` : `https://www.google.com/maps/search/?api=1&query=${q}`;
  return Linking.openURL(url);
}
