import { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/lib/auth-context';
import { useAppData } from '@/lib/app-data';
import { addTask, approveClaim, publishTask, rejectClaim, rejectTask, seedTasks, usePendingClaims, usePendingTasks } from '@/lib/data';
import { formatNumber } from '@/lib/impact';
import { categoryLabel, type Claim, type Task } from '@/lib/types';
import { Icon } from '@/components/Icon';
import { TaskForm } from '@/components/TaskForm';
import { Button, Card, Empty, Field, Pill, Screen, T } from '@/components/ui';
import { colors } from '@/theme';

function PendingCard({ claim, defaultImpact }: { claim: Claim; defaultImpact: number }) {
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
  const { profile } = useAuth();
  const isAdmin = profile?.role === 'admin';
  const pending = usePendingClaims(isAdmin);
  const pendingTasks = usePendingTasks(isAdmin);
  const { tasks } = useAppData();
  const [seeding, setSeeding] = useState(false);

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
      <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Geri" style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="back" size={20} color={colors.ink} strokeWidth={2.2} />
      </Pressable>
      <View style={{ gap: 4 }}>
        <T w="semibold" size={13} color={colors.redDark}>
          Kurum paneli
        </T>
        <T w="extrabold" size={26} style={{ letterSpacing: -0.8 }} accessibilityRole="header">
          Onay bekleyenler ({pending.length})
        </T>
        <T size={13} color={colors.muted}>
          Yayında {formatNumber(tasks.length)} görev var.
        </T>
      </View>

      {pending.length ? pending.map((c) => <PendingCard key={c.id} claim={c} defaultImpact={tasks.find((t) => t.id === c.taskId)?.impactCount ?? 0} />) : <Empty text="Onay bekleyen teslim yok." />}

      <T w="extrabold" size={20} style={{ letterSpacing: -0.4, marginTop: 8 }} accessibilityRole="header">
        Gönüllülerin açtığı görevler ({pendingTasks.length})
      </T>
      {pendingTasks.length ? pendingTasks.map((t) => <PendingTaskCard key={t.id} task={t} />) : <Empty text="Onay bekleyen gönüllü görevi yok." />}

      <TaskForm title="Yeni görev ekle" submitLabel="Yayınla" successText="Görev yayınlandı." onSubmit={(t) => addTask({ ...t, active: true })} />

      {tasks.length === 0 ? (
        <Button
          label="Örnek görevleri yükle"
          variant="dark"
          loading={seeding}
          onPress={async () => {
            setSeeding(true);
            try {
              await seedTasks();
            } finally {
              setSeeding(false);
            }
          }}
        />
      ) : null}
    </Screen>
  );
}
