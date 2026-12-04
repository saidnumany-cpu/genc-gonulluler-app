import { useRef, useState } from 'react';
import { Platform, Share, View, type HostInstance } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import { useAuth } from '@/lib/auth-context';
import { useAppData } from '@/lib/app-data';
import { formatHours } from '@/lib/dates';
import { computeBadges, formatNumber, summarize } from '@/lib/impact';
import { Icon } from '@/components/Icon';
import { BackButton, Button, Chip, PageTitle, Screen, T } from '@/components/ui';
import { useColors } from '@/theme';
import { BrandMark } from '@/components/BrandMark';

type Style = 'kirmizi' | 'gece' | 'kagit';
const STYLES: Record<Style, { label: string; bg: string; fg: string; sub: string; accent: string; dot: string }> = {
  kirmizi: { label: 'Kırmızı', bg: '#D7192B', fg: '#FFFFFF', sub: 'rgba(255,255,255,0.82)', accent: '#FFFFFF', dot: 'rgba(255,255,255,0.22)' },
  gece: { label: 'Gece', bg: '#16161A', fg: '#FFFFFF', sub: '#B9B9C0', accent: '#FF4D5E', dot: '#2E2E35' },
  kagit: { label: 'Kâğıt', bg: '#F7F6F5', fg: '#16161A', sub: '#5F6068', accent: '#D7192B', dot: '#ECEAE8' },
};

export default function Paylas() {
  const colors = useColors();
  const { profile } = useAuth();
  const { claims, tasks } = useAppData();
  const [style, setStyle] = useState<Style>('kirmizi');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const card = useRef<HostInstance>(null);
  if (!profile) return null;

  const s = summarize(claims, undefined, tasks);
  const earned = computeBadges(claims).filter((b) => b.earned).length;
  const st = STYLES[style];
  const started = s.tasks > 0;
  const W = 300;
  const H = (W * 16) / 9;

  async function share() {
    setBusy(true);
    setMsg('');
    try {
      if (Platform.OS === 'web') {
        const uri = await captureRef(card, { format: 'png', quality: 1, result: 'data-uri', width: 1080, height: 1920 });
        const a = document.createElement('a');
        a.href = uri;
        a.download = 'genc-gonulluler-etkim.png';
        a.click();
        setMsg('Görsel indirildi. Instagram hikâyende paylaşabilirsin.');
      } else {
        const uri = await captureRef(card, { format: 'png', quality: 1, result: 'tmpfile', width: 1080, height: 1920 });
        if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: 'Etkimi paylaş' });
      }
    } catch {
      // Görsel oluşturulamazsa (örn. eski cihaz) metinle paylaş.
      try {
        await Share.share({
          message: `Genç Gönüllüler'de yeteneğimle ${s.tasks} görev tamamladım, ${formatHours(s.minutes)} saat verdim ve ${formatNumber(s.people)} kişinin hayatına dokundum. Sen de katıl!`,
        });
      } catch {}
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen footer={<Button label={Platform.OS === 'web' ? 'Görseli indir' : 'Paylaş'} icon={Platform.OS === 'web' ? 'download' : 'share'} iconLeft loading={busy} onPress={share} />}>
      <BackButton fallback="/etki" />
      <PageTitle kicker="Paylaşım kartı" title="Etkini göster." sub="Hikâye boyutunda (9:16) bir görsel hazırlar; Instagram ya da WhatsApp'ta paylaşabilirsin." />

      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(Object.keys(STYLES) as Style[]).map((k) => (
          <Chip key={k} label={STYLES[k].label} active={style === k} onPress={() => setStyle(k)} />
        ))}
      </View>

      <View style={{ alignItems: 'center' }}>
        <View
          ref={card}
          collapsable={false}
          style={{
            width: W,
            height: H,
            borderRadius: 28,
            backgroundColor: st.bg,
            padding: 26,
            overflow: 'hidden',
            justifyContent: 'space-between',
            borderWidth: style === 'kagit' ? 1 : 0,
            borderColor: colors.border,
          }}
        >
          <View style={{ position: 'absolute', right: -90, top: -70, width: 260, height: 260, borderRadius: 130, borderWidth: 2, borderColor: st.dot }} />
          <View style={{ position: 'absolute', right: -50, top: -30, width: 180, height: 180, borderRadius: 90, borderWidth: 2, borderColor: st.dot }} />

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: style === 'kirmizi' ? '#FFFFFF' : '#D7192B', alignItems: 'center', justifyContent: 'center' }}>
              <BrandMark size={19} color={style === 'kirmizi' ? '#D7192B' : '#FFFFFF'} />
            </View>
            <T w="extrabold" size={13} color={st.fg} style={{ lineHeight: 15 }}>
              Genç{'\n'}Gönüllüler
            </T>
          </View>

          <View style={{ gap: 8 }}>
            <T w="semibold" size={15} color={st.sub}>
              {started ? 'Yeteneğimle' : 'Yolculuğum başladı'}
            </T>
            <T w="extrabold" size={started ? 76 : 40} color={st.fg} style={{ letterSpacing: started ? -3 : -1, lineHeight: started ? 80 : 46 }}>
              {started ? formatNumber(s.people) : 'Gönüllü\noldum.'}
            </T>
            <T w="extrabold" size={20} color={st.fg} style={{ lineHeight: 25 }}>
              {started ? 'kişinin hayatına\ndokundum.' : `${profile.skills.length} yeteneğimle\nbir hayata dokunacağım.`}
            </T>
            <View style={{ flexDirection: 'row', gap: 4, marginTop: 8 }}>
              {Array.from({ length: 12 }, (_, i) => (
                <View key={i} style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: i < Math.min(12, Math.max(1, s.tasks * 2)) ? st.accent : st.dot }} />
              ))}
            </View>
          </View>

          <View style={{ gap: 14 }}>
            {started ? (
              <View style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: st.dot, paddingTop: 14 }}>
                {[
                  [String(s.tasks), 'görev'],
                  [formatHours(s.minutes), 'saat'],
                  [String(earned), 'rozet'],
                ].map(([v, l]) => (
                  <View key={l} style={{ flex: 1 }}>
                    <T w="extrabold" size={22} color={st.fg}>
                      {v}
                    </T>
                    <T w="semibold" size={11} color={st.sub}>
                      {l}
                    </T>
                  </View>
                ))}
              </View>
            ) : null}
            {s.byCause[0] ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Icon name="heart" size={14} color={st.accent} filled />
                <T w="bold" size={12} color={st.sub}>
                  En çok: {s.byCause[0].name}
                </T>
              </View>
            ) : null}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
              <T w="extrabold" size={14} color={st.fg}>
                {profile.name}
              </T>
              <T w="semibold" size={11} color={st.sub}>
                Sen de katıl →
              </T>
            </View>
          </View>
        </View>
      </View>

      {msg ? (
        <T w="semibold" size={13} color={colors.success} style={{ textAlign: 'center' }} accessibilityLiveRegion="polite">
          {msg}
        </T>
      ) : null}
    </Screen>
  );
}
