import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/lib/auth-context';
import { closeTask, deleteTask, proposeTask, useMyTasks } from '@/lib/data';
import { formatNumber } from '@/lib/impact';
import { categoryLabel, type Task } from '@/lib/types';
import { Icon } from '@/components/Icon';
import { TaskForm } from '@/components/TaskForm';
import { Button, Card, Empty, Pill, Screen, T } from '@/components/ui';
import { colors } from '@/theme';

const stateOf = (t: Task) =>
  t.review === 'pending' ? 'Onay bekliyor' : t.review === 'rejected' ? 'Reddedildi' : t.active ? 'Yayında' : 'Kapatıldı';

function MyTaskCard({ task }: { task: Task }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const state = stateOf(task);

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch {
      setError('İşlem tamamlanamadı, tekrar dene.');
      setBusy(false);
    }
  }

  return (
    <Card>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Pill label={categoryLabel(task.category)} />
        <Pill label={state} tone={state === 'Yayında' ? 'ink' : 'soft'} />
      </View>
      <T w="extrabold" size={16} style={{ lineHeight: 21 }}>
        {task.title}
      </T>
      <T size={13} color={colors.muted}>
        {task.org} · {formatNumber(task.impactCount)} kişi
      </T>
      {task.review === 'rejected' ? (
        <T size={13} color={colors.redDark} style={{ lineHeight: 19 }}>
          Yönetici bu görevi yayınlamadı. Düzenleyip yeniden açabilirsin.
        </T>
      ) : null}
      {task.active ? (
        <>
          <Button label="Görevi gör" variant="outline" onPress={() => router.push({ pathname: '/gorev/[id]', params: { id: task.id } })} />
          <Button label="Yayından kaldır" variant="outline" loading={busy} onPress={() => run(() => closeTask(task.id))} />
        </>
      ) : task.review ? (
        <Button label={task.review === 'pending' ? 'Geri çek' : 'Sil'} variant="outline" loading={busy} onPress={() => run(() => deleteTask(task.id))} />
      ) : null}
      {error ? (
        <T w="semibold" size={13} color={colors.redDark}>
          {error}
        </T>
      ) : null}
    </Card>
  );
}

export default function GorevAc() {
  const { profile } = useAuth();
  const mine = useMyTasks(profile?.uid);
  if (!profile) return null;

  return (
    <Screen>
      <Pressable
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/gorevler'))}
        accessibilityRole="button"
        accessibilityLabel="Geri"
        style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}
      >
        <Icon name="back" size={20} color={colors.ink} strokeWidth={2.2} />
      </Pressable>
      <View style={{ gap: 4 }}>
        <T w="semibold" size={13} color={colors.redDark}>
          Gönüllü görevi
        </T>
        <T w="extrabold" size={26} style={{ letterSpacing: -0.8 }} accessibilityRole="header">
          Yardım çağrısı aç
        </T>
        <T size={14} color={colors.muted} style={{ lineHeight: 20 }}>
          Bir işe gönüllü desteği mi lazım? Görevi tanımla; yönetici onayladıktan sonra diğer gönüllüler görüp üstlenebilir.
        </T>
      </View>

      <TaskForm
        title="Yeni görev"
        submitLabel="Onaya gönder"
        successText="Görevin onaya gönderildi. Yayınlanınca burada “Yayında” olarak görünecek."
        defaultOrg={profile.name}
        onSubmit={(t) => proposeTask(profile, t)}
      />

      <T w="extrabold" size={20} style={{ letterSpacing: -0.4, marginTop: 8 }} accessibilityRole="header">
        Açtığın görevler
      </T>
      {mine.length ? mine.map((t) => <MyTaskCard key={t.id} task={t} />) : <Empty text="Henüz görev açmadın." />}
    </Screen>
  );
}
