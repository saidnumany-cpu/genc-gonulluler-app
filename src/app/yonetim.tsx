import { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/lib/auth-context';
import { useAppData } from '@/lib/app-data';
import { addTask, approveClaim, closeTask, publishTask, rejectClaim, rejectTask, seedTasks, usePendingClaims, usePendingTasks } from '@/lib/data';
import { isExpired } from '@/lib/dates';
import { SEED_TASKS } from '@/lib/seed';
import { formatNumber } from '@/lib/impact';
import { categoryLabel, type Claim, type Task } from '@/lib/types';
import { Icon } from '@/components/Icon';
import { TaskForm } from '@/components/TaskForm';
import { BackButton, Button, Card, Empty, Field, Pill, Screen, T } from '@/components/ui';
import { useColors } from '@/theme';

function PendingCard({ claim, defaultImpact }: { claim: Claim; defaultImpact: number }) {
  const colors = useColors();
  const [impact, setImpact] = useState(String(defaultImpact));
  const [story, setStory] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const n = parseInt(impact, 10);

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch {
      setError('İşlem başarısız. Yetkini ve bağlantını kontrol et.');
      setBusy(false);
    }
  }

  return (
    <Card>
      <Pill label={claim.org} />
      <T w="extrabold" size={16} style={{ lineHeight: 21 }}>
        {claim.taskTitle}
      </T>
      <T size={13} color={colors.muted}>
        Gönüllü: {claim.userName}
      </T>
      {claim.link && !/^https?:\/\//.test(claim.link) ? (
        <T size={13} color={colors.text} style={{ lineHeight: 19 }}>
          Katılım notu: {claim.link}
        </T>
      ) : null}
      {claim.link && /^https?:\/\//.test(claim.link) ? (
        <Pressable onPress={() => Linking.openURL(claim.link!)} accessibilityRole="link" style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
          <Icon name="link" size={16} color={colors.red} strokeWidth={2} />
          <T w="bold" size={13} color={colors.redDark} numberOfLines={1} style={{ flex: 1 }}>
            {claim.link}
          </T>
        </Pressable>
      ) : null}
      <Field label="Ulaşılan kişi sayısı" value={impact} onChangeText={setImpact} keyboardType="number-pad" />
      <Field
        label="Etki hikâyesi (gönüllü bunu görecek)"
        value={story}
        onChangeText={setStory}
        placeholder="Örn. Tasarladığın etiketle ürünlerimiz 3 markete girdi."
        multiline
        style={{ minHeight: 80, textAlignVertical: 'top' }}
      />
      <Button label="Onayla" icon="check" disabled={!(n > 0) || story.trim().length < 5} loading={busy} onPress={() => run(() => approveClaim(claim, n, story.trim()))} />
      <Button label="Düzeltme iste" variant="outline" disabled={busy} onPress={() => run(() => rejectClaim(claim))} />
      {error ? (
        <T w="semibold" size={13} color={colors.redDark}>
          {error}
        </T>
      ) : null}
    </Card>
  );
}

function PendingTaskCard({ task }: { task: Task }) {
  const colors = useColors();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch {
      setError('İşlem başarısız. Yetkini ve bağlantını kontrol et.');
      setBusy(false);
    }
  }

  return (
    <Card>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <Pill label={categoryLabel(task.category)} />
        <Pill label={task.mode === 'yerinde' ? `Yerinde · ${task.city}` : 'Uzaktan'} tone="ink" />
      </View>
      <T w="extrabold" size={16} style={{ lineHeight: 21 }}>
        {task.title}
      </T>
      <T size={13} color={colors.muted}>
        Açan: {task.createdByName} · {task.org}
      </T>
      {task.mode === 'yerinde' && (task.place || task.when) ? (
        <T size={13} color={colors.text}>
          {[task.place, task.when].filter(Boolean).join(' · ')}
        </T>
      ) : null}
      <T w="semibold" size={13} color={colors.text} style={{ lineHeight: 19 }}>
        Etki: {task.impactText} ({formatNumber(task.impactCount)} kişi, {task.minutes} dk)
      </T>
      {task.steps.map((st, i) => (
        <T key={i} size={13} color={colors.text} style={{ lineHeight: 19 }}>
          {i + 1}. {st}
        </T>
      ))}
      <Button label="Yayınla" icon="check" loading={busy} onPress={() => run(() => publishTask(task.id))} />
      <Button label="Reddet" variant="outline" disabled={busy} onPress={() => run(() => rejectTask(task.id))} />
      {error ? (
        <T w="semibold" size={13} color={colors.redDark}>
          {error}
        </T>
      ) : null}
    </Card>
  );
}

export default function Yonetim() {
  const colors = useColors();
  const { profile } = useAuth();
  const isAdmin = profile?.role === 'admin';
  const pending = usePendingClaims(isAdmin);
  const pendingTasks = usePendingTasks(isAdmin);
  const { tasks } = useAppData();
  const [seeding, setSeeding] = useState(false);
  const [seedMsg, setSeedMsg] = useState('');
  const expired = tasks.filter((t) => isExpired(t));
  const live = tasks.filter((t) => !isExpired(t));
  const missing = SEED_TASKS.filter((st) => !live.some((t) => t.title.trim().toLocaleLowerCase('tr-TR') === st.title.trim().toLocaleLowerCase('tr-TR'))).length;

  async function refreshSamples() {
    setSeeding(true);
    setSeedMsg('');
    try {
      await Promise.all(expired.map((t) => closeTask(t.id)));
      const added = await seedTasks(live.map((t) => t.title));
      setSeedMsg(`${expired.length} süresi geçen görev kapatıldı, ${added} yeni görev eklendi.`);
    } catch {
      setSeedMsg('Güncellenemedi. Yetkini ve bağlantını kontrol et.');
    } finally {
      setSeeding(false);
    }
  }

  if (!isAdmin) {
    return (
      <Screen>
        <Empty text="Bu sayfa yalnızca kurum yöneticileri içindir." />
        <Button label="Geri dön" variant="outline" onPress={() => router.back()} />
      </Screen>
    );
  }

  return (
    <Screen>
      <BackButton fallback="/profil" />
      <View style={{ gap: 4 }}>
        <T w="semibold" size={13} color={colors.redDark}>
          Kurum paneli
        </T>
        <T w="extrabold" size={26} style={{ letterSpacing: -0.8 }} accessibilityRole="header">
          Onay bekleyenler ({pending.length})
        </T>
        <T size={13} color={colors.muted}>
          Yayında {formatNumber(live.length)} açık görev var.
        </T>
      </View>

      {pending.length ? pending.map((c) => <PendingCard key={c.id} claim={c} defaultImpact={tasks.find((t) => t.id === c.taskId)?.impactCount ?? 0} />) : <Empty text="Onay bekleyen teslim yok." />}

      <T w="extrabold" size={20} style={{ letterSpacing: -0.4, marginTop: 8 }} accessibilityRole="header">
        Gönüllülerin açtığı görevler ({pendingTasks.length})
      </T>
      {pendingTasks.length ? pendingTasks.map((t) => <PendingTaskCard key={t.id} task={t} />) : <Empty text="Onay bekleyen gönüllü görevi yok." />}

      <TaskForm title="Yeni görev ekle" submitLabel="Yayınla" successText="Görev yayınlandı." onSubmit={(t) => addTask({ ...t, active: true })} />

      <Card>
        <T w="extrabold" size={16}>
          Örnek içerik
        </T>
        <T size={13} color={colors.muted} style={{ lineHeight: 19 }}>
          {expired.length} görevin süresi geçmiş. Örnek havuzunda yayında olmayan {missing} görev var (tüm kategoriler, güncel tarihli etkinlikler).
        </T>
        <Button
          label={expired.length || missing ? 'Örnek görevleri güncelle' : 'Her şey güncel'}
          icon="check"
          variant="dark"
          disabled={!expired.length && !missing}
          loading={seeding}
          onPress={refreshSamples}
        />
        {seedMsg ? (
          <T w="semibold" size={13} color={colors.muted} accessibilityLiveRegion="polite">
            {seedMsg}
          </T>
        ) : null}
      </Card>
    </Screen>
  );
}
