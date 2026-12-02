import { useState } from 'react';
import { View } from 'react-native';
import type { TaskInput } from '@/lib/data';
import { CATEGORIES, CAUSES, type Category, type Cause, type TaskMode } from '@/lib/types';
import { Button, Card, Chip, Field, T } from './ui';
import { colors } from '@/theme';

interface Props {
  title: string;
  submitLabel: string;
  successText: string;
  /** Gönüllü formunda kurum alanı isteğe bağlıdır; boşsa bu ad kullanılır. */
  defaultOrg?: string;
  onSubmit: (task: TaskInput) => Promise<void>;
}

/** Yeni görev formu: kurum paneli ve gönüllülerin görev açma ekranı ortak kullanır. */
export function TaskForm({ title: heading, submitLabel, successText, defaultOrg, onSubmit }: Props) {
  const [title, setTitle] = useState('');
  const [org, setOrg] = useState('');
  const [city, setCity] = useState('');
  const [category, setCategory] = useState<Category>('egitim');
  const [mode, setMode] = useState<TaskMode>('uzaktan');
  const [place, setPlace] = useState('');
  const [when, setWhen] = useState('');
  const [cause, setCause] = useState<Cause>('Eğitim');
  const [minutes, setMinutes] = useState('30');
  const [impactText, setImpactText] = useState('');
  const [impactCount, setImpactCount] = useState('');
  const [steps, setSteps] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const stepList = steps
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
  const orgName = org.trim() || defaultOrg?.trim() || '';
  const mins = parseInt(minutes, 10);
  const people = parseInt(impactCount, 10);
  const valid =
    title.trim().length >= 5 &&
    orgName &&
    impactText.trim() &&
    people > 0 &&
    people <= 10000 &&
    mins > 0 &&
    mins <= 1440 &&
    stepList.length > 0 &&
    stepList.length <= 12;

  async function save() {
    setBusy(true);
    setMsg('');
    try {
      await onSubmit({
        title: title.trim(),
        org: orgName,
        city: city.trim() || (mode === 'yerinde' ? 'Belirtilmedi' : 'Uzaktan'),
        category,
        mode,
        ...(mode === 'yerinde' ? { place: place.trim(), when: when.trim() } : {}),
        cause,
        minutes: mins,
        impactText: impactText.trim(),
        impactCount: people,
        steps: stepList,
      });
      setTitle('');
      setImpactText('');
      setImpactCount('');
      setSteps('');
      setPlace('');
      setWhen('');
      setMsg(successText);
    } catch {
      setMsg('Kaydedilemedi. Bağlantını kontrol edip tekrar dene.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <T w="extrabold" size={16}>
        {heading}
      </T>
      <Field label="Görev başlığı" value={title} onChangeText={setTitle} maxLength={120} placeholder="Örn. Barınak için afiş tasarla" />
      <Field
        label={defaultOrg ? 'Kurum / topluluk (isteğe bağlı)' : 'Kurum'}
        value={org}
        onChangeText={setOrg}
        maxLength={80}
        placeholder={defaultOrg ? `Boş bırakırsan "${defaultOrg}" yazılır` : undefined}
      />
      <Field label="Şehir" value={city} onChangeText={setCity} maxLength={60} />
      <T w="semibold" size={13} color={colors.text}>
        Görev nerede yapılacak?
      </T>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Chip label="Uzaktan (online)" active={mode === 'uzaktan'} onPress={() => setMode('uzaktan')} />
        <Chip label="Yerinde (sahada)" active={mode === 'yerinde'} onPress={() => setMode('yerinde')} />
      </View>
      {mode === 'yerinde' ? (
        <>
          <Field label="Adres / buluşma noktası" value={place} onChangeText={setPlace} maxLength={120} placeholder="Örn. Kadıköy Belediyesi önü" />
          <Field label="Tarih ve saat" value={when} onChangeText={setWhen} maxLength={60} placeholder="Örn. 16 Kasım Cmt, 10:00–13:00" />
        </>
      ) : null}
      <T w="semibold" size={13} color={colors.text}>
        Yetenek alanı
      </T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {CATEGORIES.map((c) => (
          <Chip key={c.id} label={c.short} active={category === c.id} onPress={() => setCategory(c.id)} />
        ))}
      </View>
      <T w="semibold" size={13} color={colors.text}>
        Etki alanı
      </T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {CAUSES.map((c) => (
          <Chip key={c} label={c} active={cause === c} onPress={() => setCause(c)} />
        ))}
      </View>
      <Field label="Süre (dakika, yerinde görevlerde toplam süre)" value={minutes} onChangeText={setMinutes} keyboardType="number-pad" />
      <Field label="Etki cümlesi" value={impactText} onChangeText={setImpactText} maxLength={200} placeholder="Örn. 60 hayvan daha hızlı yuva bulacak" />
      <Field label="Beklenen kişi sayısı" value={impactCount} onChangeText={setImpactCount} keyboardType="number-pad" />
      <Field label="Adımlar (her satıra bir adım)" value={steps} onChangeText={setSteps} multiline style={{ minHeight: 100, textAlignVertical: 'top' }} />
      <Button label={submitLabel} icon="plus" disabled={!valid} loading={busy} onPress={save} />
      {msg ? (
        <T w="semibold" size={13} color={colors.muted} accessibilityLiveRegion="polite">
          {msg}
        </T>
      ) : null}
    </Card>
  );
}
