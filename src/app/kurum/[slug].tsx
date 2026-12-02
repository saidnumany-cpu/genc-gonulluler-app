import { ScrollView, Share, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppData } from '@/lib/app-data';
import { formatHours } from '@/lib/dates';
import { claimMinutes, formatNumber } from '@/lib/impact';
import { orgBySlug, orgColor, orgSlug } from '@/lib/orgs';
import { Icon } from '@/components/Icon';
import { TaskCard } from '@/components/TaskCard';
import { Button, Card, Empty, Grid, IconButton, OrgLogo, Pill, SectionHeader, T } from '@/components/ui';
import { useLayout } from '@/lib/use-layout';
import { radius, useColors } from '@/theme';

export default function Kurum() {
  const colors = useColors();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const insets = useSafeAreaInsets();
  const { isDesktop } = useLayout();
  const { openTasks, tasks, claims, claimByTask, isMatch } = useAppData();

  const known = orgBySlug(slug ?? '');
  const name = known?.name ?? tasks.find((t) => orgSlug(t.org) === slug)?.org ?? claims.find((c) => orgSlug(c.org) === slug)?.org;
  const back = () => (router.canGoBack() ? router.back() : router.replace('/kurumlar'));

  if (!name) {
    return (
      <View style={{ flex: 1, padding: 20, paddingTop: insets.top + 20, gap: 16, backgroundColor: colors.bg }}>
        <Empty icon="building" title="Kurum bulunamadı" text="Bu kurumun şu an yayında bir görevi yok." />
        <Button label="Kurumlara dön" variant="outline" onPress={back} />
      </View>
    );
  }

  const color = orgColor(name);
  const open = openTasks.filter((t) => t.org === name && claimByTask[t.id]?.status !== 'approved');
  const mine = claims.filter((c) => c.org === name && c.status === 'approved');
  const myPeople = mine.reduce((s, c) => s + (c.impact ?? 0), 0);
  const myMinutes = mine.reduce((s, c) => s + claimMinutes(c, tasks), 0);
  const reach = open.reduce((s, t) => s + t.impactCount, 0);
  const sample = open[0] ?? tasks.find((t) => t.org === name);
  const city = known?.city ?? sample?.city ?? '';
  const cause = known?.cause ?? sample?.cause ?? '';
  const width = isDesktop ? 1040 : 560;

  async function share() {
    try {
      await Share.share({ message: `${name} Genç Gönüllüler'de gönüllü arıyor: ${open.length} açık görev var. Sen de destek ol!` });
    } catch {}
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
      <View
        style={{
          backgroundColor: color,
          paddingTop: insets.top + (isDesktop ? 28 : 12),
          paddingHorizontal: isDesktop ? 40 : 20,
          paddingBottom: isDesktop ? 40 : 28,
          borderBottomLeftRadius: 32,
          borderBottomRightRadius: 32,
          overflow: 'hidden',
        }}
      >
        <View style={{ position: 'absolute', right: -80, top: -60, width: 240, height: 240, borderRadius: 120, borderWidth: 2, borderColor: 'rgba(255,255,255,0.18)' }} />
        <View style={{ gap: 16, width: '100%', maxWidth: width, alignSelf: 'center' }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <IconButton icon="back" label="Geri" tone="glass" onPress={back} />
            <IconButton icon="share" label="Kurumu paylaş" tone="glass" onPress={share} />
          </View>
          <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
            <OrgLogo name={name} size={64} onDark />
            <View style={{ flex: 1, gap: 4 }}>
              <T w="extrabold" size={isDesktop ? 30 : 23} color="#FFFFFF" style={{ letterSpacing: -0.6, lineHeight: isDesktop ? 36 : 28 }} accessibilityRole="header">
                {name}
              </T>
              <T w="semibold" size={13} color="#FFFFFF" style={{ opacity: 0.9 }}>
                {[known?.type, city, cause].filter(Boolean).join(' · ')}
              </T>
            </View>
          </View>
          {known?.about ? (
            <T size={15} color="#FFFFFF" style={{ lineHeight: 22, opacity: 0.95, maxWidth: 640 }}>
              {known.about}
            </T>
          ) : null}
        </View>
      </View>

      <View style={{ padding: 20, paddingTop: isDesktop ? 28 : 20, gap: 20, width: '100%', maxWidth: width + 40, alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[
            [String(open.length), 'açık görev'],
            [formatNumber(reach), 'kişiye ulaşacak'],
            [myPeople ? formatNumber(myPeople) : '—', 'senin etkin'],
          ].map(([v, l]) => (
            <View key={l} style={{ flex: 1, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12, gap: 2 }}>
              <T w="extrabold" size={20}>
                {v}
              </T>
              <T w="semibold" size={11} color={colors.muted}>
                {l}
              </T>
            </View>
          ))}
        </View>

        {known?.needs.length ? (
          <View style={{ gap: 10 }}>
            <T w="extrabold" size={16} accessibilityRole="header">
              Gönüllülerden beklediği destek
            </T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {known.needs.map((n) => (
                <Pill key={n} label={n} tone="muted" icon="check" />
              ))}
            </View>
          </View>
        ) : null}

        {mine.length ? (
          <Card style={{ backgroundColor: colors.successSoft, borderColor: colors.successSoft, flexDirection: 'row', alignItems: 'center' }}>
            <Icon name="heart" size={22} color={colors.success} filled />
            <T w="bold" size={14} color={colors.success} style={{ flex: 1, lineHeight: 20 }}>
              Bu kurumla {mine.length} görev tamamladın, {formatHours(myMinutes)} saat verdin ve {formatNumber(myPeople)} kişiye ulaştın.
            </T>
          </Card>
        ) : null}

        <View style={{ gap: 12 }}>
          <SectionHeader title={`Açık görevler (${open.length})`} />
          {open.length ? (
            <Grid columns={isDesktop ? 2 : 1} gap={12}>
              {open.map((t) => (
                <TaskCard key={t.id} task={t} matched={isMatch(t)} status={claimByTask[t.id]?.status} />
              ))}
            </Grid>
          ) : (
            <Empty icon="tasks" text="Bu kurumun şu an açık görevi yok. Yeni görev açtığında bildirimlerde göreceksin." />
          )}
        </View>

        {mine.some((c) => c.story) ? (
          <View style={{ gap: 10 }}>
            <SectionHeader title="Senin hikâyelerin" />
            {mine
              .filter((c) => c.story)
              .map((c) => (
                <Card key={c.id} style={{ gap: 6 }}>
                  <T size={14} color={colors.text} style={{ lineHeight: 20 }}>
                    “{c.story}”
                  </T>
                  <T w="semibold" size={12} color={colors.muted}>
                    {c.taskTitle} · {formatNumber(c.impact ?? 0)} kişi
                  </T>
                </Card>
              ))}
          </View>
        ) : null}

        {known ? (
          <T size={12} color={colors.muted} style={{ textAlign: 'center' }}>
            Kurum tanıtımı örnek içeriktir.
          </T>
        ) : null}
      </View>
    </ScrollView>
  );
}
