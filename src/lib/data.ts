import { useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getCountFromServer,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import { SEED_TASKS } from './seed';
import type { Claim, Task, UserProfile } from './types';

// ---------- Canlı veri kancaları ----------

export function useTasks(enabled: boolean) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!enabled) return;
    return onSnapshot(
      query(collection(db, 'tasks'), where('active', '==', true)),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Task, 'id'>) }));
        list.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setTasks(list);
        setLoading(false);
      },
      () => setLoading(false),
    );
  }, [enabled]);
  return { tasks, loading };
}

export function useMyClaims(uid: string | undefined) {
  const [claims, setClaims] = useState<Claim[]>([]);
  useEffect(() => {
    if (!uid) return;
    return onSnapshot(query(collection(db, 'claims'), where('uid', '==', uid)), (snap) =>
      setClaims(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Claim, 'id'>) }))),
    );
  }, [uid]);
  return claims;
}

export function useLeaderboard(n = 5) {
  const [rows, setRows] = useState<UserProfile[]>([]);
  useEffect(
    () =>
      onSnapshot(query(collection(db, 'users'), orderBy('impactTotal', 'desc'), limit(n)), (snap) =>
        setRows(snap.docs.map((d) => ({ uid: d.id, ...(d.data() as Omit<UserProfile, 'uid'>) }))),
      ),
    [n],
  );
  return rows;
}

/** Kullanıcının kendi açtığı görevler (onay bekleyen, yayındaki, kapalı). */
export function useMyTasks(uid: string | undefined) {
  const [tasks, setTasks] = useState<Task[]>([]);
  useEffect(() => {
    if (!uid) return;
    return onSnapshot(query(collection(db, 'tasks'), where('createdBy', '==', uid)), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Task, 'id'>) }));
      list.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
      setTasks(list);
    });
  }, [uid]);
  return tasks;
}

/** Yönetici: gönüllülerin açıp onaya gönderdiği görevler. */
export function usePendingTasks(enabled: boolean) {
  const [tasks, setTasks] = useState<Task[]>([]);
  useEffect(() => {
    if (!enabled) return;
    return onSnapshot(query(collection(db, 'tasks'), where('review', '==', 'pending')), (snap) =>
      setTasks(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Task, 'id'>) }))),
    );
  }, [enabled]);
  return tasks;
}

export function usePendingClaims(enabled: boolean) {
  const [claims, setClaims] = useState<Claim[]>([]);
  useEffect(() => {
    if (!enabled) return;
    return onSnapshot(query(collection(db, 'claims'), where('status', '==', 'submitted')), (snap) =>
      setClaims(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Claim, 'id'>) }))),
    );
  }, [enabled]);
  return claims;
}

// ---------- Profil ----------

export async function createProfile(uid: string, name: string) {
  await setDoc(doc(db, 'users', uid), {
    name,
    skills: [],
    impactTotal: 0,
    taskCount: 0,
    createdAt: serverTimestamp(),
  });
}

export async function updateSkills(uid: string, skills: string[]) {
  await updateDoc(doc(db, 'users', uid), { skills });
}

/** Profil fotoğrafını kaydeder; `null` verilirse fotoğrafı kaldırır. */
export async function updatePhoto(uid: string, photo: string | null) {
  await updateDoc(doc(db, 'users', uid), { photo: photo ?? deleteField() });
}

/** Hesabı ve kullanıcıya ait tüm verileri siler. */
export async function deleteAccount(uid: string, claimIds: string[]) {
  const batch = writeBatch(db);
  claimIds.forEach((id) => batch.delete(doc(db, 'claims', id)));
  batch.delete(doc(db, 'users', uid));
  await batch.commit();
}

// ---------- Görev akışı: üstlen → teslim et → kurum onayı ----------

export const claimId = (uid: string, taskId: string) => `${uid}_${taskId}`;

export async function claimTask(user: UserProfile, task: Task) {
  await setDoc(doc(db, 'claims', claimId(user.uid, task.id)), {
    uid: user.uid,
    userName: user.name,
    taskId: task.id,
    taskTitle: task.title,
    org: task.org,
    category: task.category,
    cause: task.cause,
    minutes: task.minutes,
    status: 'claimed',
    createdAt: serverTimestamp(),
  });
}

export async function unclaimTask(uid: string, taskId: string) {
  await deleteDoc(doc(db, 'claims', claimId(uid, taskId)));
}

export async function submitTask(uid: string, taskId: string, link: string) {
  await updateDoc(doc(db, 'claims', claimId(uid, taskId)), {
    status: 'submitted',
    link,
    submittedAt: serverTimestamp(),
  });
}

// ---------- Yönetim (yalnızca role: 'admin') ----------

export async function approveClaim(claim: Claim, impact: number, story: string) {
  const batch = writeBatch(db);
  batch.update(doc(db, 'claims', claim.id), {
    status: 'approved',
    impact,
    story,
    approvedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'users', claim.uid), {
    impactTotal: increment(impact),
    taskCount: increment(1),
  });
  await batch.commit();
}

export async function rejectClaim(claim: Claim) {
  await updateDoc(doc(db, 'claims', claim.id), { status: 'claimed' });
}

export async function addTask(task: Omit<Task, 'id' | 'createdAt'>) {
  await addDoc(collection(db, 'tasks'), { ...task, createdAt: serverTimestamp() });
}

// ---------- Gönüllünün açtığı görevler ----------

export type TaskInput = Omit<Task, 'id' | 'createdAt' | 'active' | 'createdBy' | 'createdByName' | 'review'>;

/** Gönüllü görev açar; görev yönetici onaylayana kadar yayına çıkmaz. */
export async function proposeTask(user: UserProfile, task: TaskInput) {
  await addDoc(collection(db, 'tasks'), {
    ...task,
    active: false,
    review: 'pending',
    createdBy: user.uid,
    createdByName: user.name,
    createdAt: serverTimestamp(),
  });
}

/** Gönüllü kendi görevini yayından kaldırır (yeni üstlenme olmaz). */
export async function closeTask(taskId: string) {
  await updateDoc(doc(db, 'tasks', taskId), { active: false });
}

/** Henüz yayınlanmamış (bekleyen/reddedilen) görevi siler. */
export async function deleteTask(taskId: string) {
  await deleteDoc(doc(db, 'tasks', taskId));
}

export async function publishTask(taskId: string) {
  await updateDoc(doc(db, 'tasks', taskId), { active: true, review: deleteField() });
}

export async function rejectTask(taskId: string) {
  await updateDoc(doc(db, 'tasks', taskId), { review: 'rejected' });
}

/** Örnek görevlerden yayında olmayanları ekler (aynı başlıklı görev varsa atlar). Eklenen sayıyı döner. */
export async function seedTasks(existingTitles: string[] = []) {
  const have = new Set(existingTitles.map((t) => t.trim().toLocaleLowerCase('tr-TR')));
  const missing = SEED_TASKS.filter((t) => !have.has(t.title.trim().toLocaleLowerCase('tr-TR')));
  if (!missing.length) return 0;
  const batch = writeBatch(db);
  missing.forEach((t) => batch.set(doc(collection(db, 'tasks')), { ...t, createdAt: serverTimestamp() }));
  await batch.commit();
  return missing.length;
}

/** Sıralamadaki yerin: senden daha çok kişiye ulaşan gönüllü sayısı + 1. */
export function useMyRank(impactTotal: number | undefined, enabled: boolean) {
  const [rank, setRank] = useState<number | null>(null);
  useEffect(() => {
    if (!enabled || impactTotal === undefined) return;
    let alive = true;
    getCountFromServer(query(collection(db, 'users'), where('impactTotal', '>', impactTotal)))
      .then((snap) => alive && setRank(snap.data().count + 1))
      .catch(() => alive && setRank(null));
    return () => {
      alive = false;
    };
  }, [impactTotal, enabled]);
  return rank;
}
