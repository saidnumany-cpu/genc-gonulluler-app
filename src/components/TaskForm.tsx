import { useState } from 'react';
import { View } from 'react-native';
import type { TaskInput } from '@/lib/data';
import { taskTime } from '@/lib/dates';
import { CATEGORIES, CAUSES, type Category, type Cause, type TaskMode } from '@/lib/types';
import { Button, Card, Chip, Field, T } from './ui';
import { useColors } from '@/theme';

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
  const colors = useColors();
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
  const [deadline, setDeadline] = useState('');
  const [capacity, setCapacity] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const stepList = steps
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
  const orgName = org.trim() || defaultOrg?.trim() || '';
  const mins = parseInt(minutes, 10);
  const people = parseInt(impactCount, 10);
  // "20.12.2026" → "2026-12-20"
  const dm = deadline.trim().match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})$/);
  const deadlineIso = dm ? `${dm[3]}-${dm[2].padStart(2, '0')}-${dm[1].padStart(2, '0')}` : '';
  const deadlineOk = !deadline.trim() || (!!dm && +dm[2] >= 1 && +dm[2] <= 12 && +dm[1] >= 1 && +dm[1] <= 31);
  const cap = parseInt(capacity, 10);
  const capOk = !capacity.trim() || (cap > 0 && cap <= 1000);
  // Yerinde görevin serbest tarih metninden takvim için başlangıç zamanı çıkar.
  const parsed = mode === 'yerinde' && when.trim() ? taskTime({ mode: 'yerinde', when: when.trim(), minutes: mins || 60 } as never) : null;
  const pad = (n: number) => String(n).padStart(2, '0');
  const startsAt =
    parsed && !parsed.recurring
      ? `${parsed.start.getFullYear()}-${pad(parsed.start.getMonth() + 1)}-${pad(parsed.start.getDate())}T${pad(parsed.start.getHours())}:${pad(parsed.start.getMinutes())}`
      : '';
  const valid =
    deadlineOk &&
    capOk &&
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
        ...(startsAt ? { startsAt } : {}),
        ...(deadlineIso ? { deadline: deadlineIso } : {}),
        ...(capacity.trim() ? { capacity: cap } : {}),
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
      setDeadline('');
      setCapacity('');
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
          <Field
            label="Tarih ve saat"
            value={when}
            onChangeText={setWhen}
            maxLength={60}
            placeholder="Örn. 19 Aralık Cumartesi, 10:00–13:00"
            hint={
              when.trim()
                ? parsed
                  ? parsed.recurring
                    ? 'Her hafta tekrarlanan etkinlik olarak gösterilecek.'
                    : `Takvimde: ${parsed.start.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' })} ${pad(parsed.start.getHours())}:${pad(parsed.start.getMinutes())}`
                  : 'Tarihi anlayamadık; "19 Aralık, 10:00" ya da "Her Cumartesi 14:00" gibi yaz.'
                : undefined
            }
          />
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
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Field
            label="Son başvuru (isteğe bağlı)"
            value={deadline}
            onChangeText={setDeadline}
            placeholder="GG.AA.YYYY"
            keyboardType="numbers-and-punctuation"
            maxLength={10}
            hint={deadlineOk ? undefined : 'Örn. 20.12.2026'}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Kaç gönüllü? (isteğe bağlı)" value={capacity} onChangeText={setCapacity} keyboardType="number-pad" maxLength={4} hint={capOk ? undefined : '1–1000 arası'} />
        </View>
      </View>
      <Button label={submitLabel} icon="plus" disabled={!valid} loading={busy} onPress={save} />
      {msg ? (
        <T w="semibold" size={13} color={colors.muted} accessibilityLiveRegion="polite">
          {msg}
        </T>
      ) : null}
    </Card>
  );
}
