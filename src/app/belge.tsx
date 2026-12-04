import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/lib/auth-context';
import { useAppData } from '@/lib/app-data';
import { certificateHtml, certificateRows, exportCertificate, verificationCode } from '@/lib/certificate';
import { formatDuration, formatHours } from '@/lib/dates';
import { formatNumber } from '@/lib/impact';
import { BackButton, Button, Empty, PageTitle, Screen, T } from '@/components/ui';
import { useColors } from '@/theme';
import { BrandMark } from '@/components/BrandMark';

/** Belge önizlemesi her zaman "kâğıt" görünümünde (açık renk) kalır. */
const paper = { bg: '#FFFFFF', ink: '#16161A', muted: '#5F6068', line: '#ECEAE8', red: '#D7192B' };

export default function Belge() {
  const colors = useColors();
  const { profile } = useAuth();
  const { claims, tasks } = useAppData();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!profile) return null;

  const rows = certificateRows({ claims, tasks });
  const minutes = rows.reduce((s, r) => s + r.minutes, 0);
  const people = rows.reduce((s, r) => s + r.impact, 0);
  const orgs = new Set(rows.map((r) => r.org)).size;
  const code = verificationCode(profile.uid, claims.filter((c) => c.status === 'approved'));

  async function download() {
    setBusy(true);
    setError('');
    try {
      await exportCertificate(certificateHtml({ name: profile!.name, claims, tasks, code }), `Gönüllülük Belgesi - ${profile!.name}`);
    } catch {
      setError('Belge oluşturulamadı. Tarayıcıda açılır pencerelere izin verip tekrar dene.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen
      footer={
        rows.length ? (
          <Button label="PDF olarak indir / paylaş" icon="download" iconLeft loading={busy} onPress={download} />
        ) : undefined
      }
    >
      <BackButton fallback="/etki" />
      <PageTitle
        kicker="Gönüllülük belgesi"
        title="Emeğin belgeli."
        sub="Kurumların onayladığı görevlerinden otomatik hazırlanır. CV'ne, burs ya da staj başvurularına ekleyebilirsin."
      />

      {!rows.length ? (
        <Empty
          icon="award"
          title="Belge için ilk onaylı görevin gerekiyor"
          text="Bir görevi tamamlayıp kurum onayladığında belgen burada oluşur; her yeni görevle kendiliğinden güncellenir."
          action="Görev bul"
          onAction={() => router.push('/gorevler')}
        />
      ) : (
        <View
          accessible
          accessibilityLabel={`Gönüllülük belgesi önizlemesi: ${profile.name}, ${formatHours(minutes)} saat, ${rows.length} görev, ${formatNumber(people)} kişi`}
          style={{ backgroundColor: paper.bg, borderRadius: 18, borderWidth: 1, borderColor: colors.border, padding: 22, gap: 16, overflow: 'hidden' }}
        >
          <View style={{ position: 'absolute', top: 8, left: 8, right: 8, bottom: 8, borderWidth: 1, borderColor: paper.red, borderRadius: 12 }} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ width: 32, height: 32, borderRadius: 9, backgroundColor: paper.red, alignItems: 'center', justifyContent: 'center' }}>
                <BrandMark size={18} color="#FFFFFF" />
              </View>
              <T w="extrabold" size={12} color={paper.ink} style={{ lineHeight: 14 }}>
                Genç{'\n'}Gönüllüler
              </T>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <T size={10} color={paper.muted}>
                Doğrulama kodu
              </T>
              <T w="extrabold" size={12} color={paper.ink}>
                {code}
              </T>
            </View>
          </View>
          <View style={{ gap: 6, marginTop: 8 }}>
            <T w="extrabold" size={11} color={paper.red} style={{ letterSpacing: 2 }}>
              GÖNÜLLÜLÜK BELGESİ
            </T>
            <T w="extrabold" size={28} color={paper.ink} style={{ letterSpacing: -0.8 }}>
              {profile.name}
            </T>
            <T size={13} color={paper.muted} style={{ lineHeight: 20 }}>
              {orgs} kuruma destek vererek {rows.length} görevi tamamladı, {formatHours(minutes)} saat emek verdi ve {formatNumber(people)} kişinin hayatına dokundu.
            </T>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {[
              [formatHours(minutes), 'saat'],
              [String(rows.length), 'görev'],
              [formatNumber(people), 'kişi'],
            ].map(([v, l]) => (
              <View key={l} style={{ flex: 1, borderWidth: 1, borderColor: paper.line, borderRadius: 12, padding: 10 }}>
                <T w="extrabold" size={20} color={paper.ink}>
                  {v}
                </T>
                <T size={11} color={paper.muted}>
                  {l}
                </T>
              </View>
            ))}
          </View>
          <View>
            {rows.map((r, i) => (
              <View key={r.id} style={{ flexDirection: 'row', gap: 10, paddingVertical: 9, borderTopWidth: i ? 1 : 1.5, borderTopColor: i ? paper.line : paper.ink }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <T w="bold" size={13} color={paper.ink} style={{ lineHeight: 18 }}>
                    {r.task}
                  </T>
                  <T size={11} color={paper.muted}>
                    {r.org} · {r.date}
                  </T>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 2 }}>
                  <T w="bold" size={12} color={paper.ink}>
                    {formatNumber(r.impact)} kişi
                  </T>
                  <T size={11} color={paper.muted}>
                    {r.minutes ? formatDuration(r.minutes) : '—'}
                  </T>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}

      {error ? (
        <T w="semibold" size={13} color={colors.redDark} accessibilityLiveRegion="polite">
          {error}
        </T>
      ) : null}
      {rows.length ? (
        <T size={12} color={colors.muted} style={{ lineHeight: 18 }}>
          Süreler, kurumun görev ilanındaki tahmini sürelerdir. Belge her yeni onaylı görevle güncellenir.
        </T>
      ) : null}
    </Screen>
  );
}
