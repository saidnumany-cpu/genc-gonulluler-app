import { useState } from 'react';
import { View } from 'react-native';
import { signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useAuth } from '@/lib/auth-context';
import { createProfile, updateSkills } from '@/lib/data';
import { CATEGORIES, SKILL_TAGS } from '@/lib/types';
import { Button, Chip, Screen, Squiggle, T } from '@/components/ui';
import { Icon, categoryIcon } from '@/components/Icon';
import { useColors } from '@/theme';

export default function Yetenekler() {
  const colors = useColors();
  const { user, profile } = useAuth();
  const [picked, setPicked] = useState<string[]>(profile?.skills ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const toggle = (tag: string) => setPicked((p) => (p.includes(tag) ? p.filter((x) => x !== tag) : [...p, tag]));

  async function save() {
    if (!user) return;
    setBusy(true);
    setError('');
    try {
      if (!profile) await createProfile(user.uid, user.displayName || 'Gönüllü');
      await updateSkills(user.uid, picked);
    } catch {
      setError('Kaydedilemedi. İnternet bağlantını kontrol edip tekrar dene.');
      setBusy(false);
    }
  }

  return (
    <Screen
      footer={
        <Button
          label={picked.length ? `${picked.length} yetenekle başla` : 'En az bir yetenek seç'}
          icon="arrow"
          disabled={!picked.length}
          loading={busy}
          onPress={save}
        />
      }
    >
      <View style={{ gap: 8, paddingTop: 20 }}>
        <T w="semibold" size={13} color={colors.redDark}>
          Son adım
        </T>
        <T w="extrabold" size={28} style={{ letterSpacing: -0.8, lineHeight: 34 }}>
          Neyde iyisin?
        </T>
        <Squiggle />
        <T size={15} color={colors.muted} style={{ lineHeight: 22 }}>
          Dijitalden sahaya, bildiğin her şey birine iyi gelir. Seçtiğin yeteneklere göre sana uygun görevleri eşleştireceğiz; sonradan profilinden değiştirebilirsin.
        </T>
      </View>

      {CATEGORIES.map((c) => (
        <View key={c.id} style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 30, height: 30, borderRadius: 10, backgroundColor: colors.redSoft, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={categoryIcon[c.id]} size={15} color={colors.red} strokeWidth={2.1} />
            </View>
            <T w="extrabold" size={15} style={{ flex: 1 }}>
              {c.label}
            </T>
            {picked.some((p) => SKILL_TAGS.find((s) => s.tag === p)?.category === c.id) ? (
              <T w="bold" size={12} color={colors.redDark}>
                {picked.filter((p) => SKILL_TAGS.find((s) => s.tag === p)?.category === c.id).length} seçili
              </T>
            ) : null}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {SKILL_TAGS.filter((s) => s.category === c.id).map((s) => (
              <Chip key={s.tag} label={s.tag} active={picked.includes(s.tag)} onPress={() => toggle(s.tag)} dashed />
            ))}
          </View>
        </View>
      ))}

      {error ? (
        <T w="semibold" size={13} color={colors.redDark}>
          {error}
        </T>
      ) : null}
      <Button label="Çıkış yap" variant="ghost" onPress={() => signOut(auth)} />
    </Screen>
  );
}
