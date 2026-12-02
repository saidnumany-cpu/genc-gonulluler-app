import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useAppData } from '@/lib/app-data';
import { formatNumber } from '@/lib/impact';
import { ORGS, orgSlug } from '@/lib/orgs';
import { Icon } from '@/components/Icon';
import { BackButton, Chip, Grid, OrgLogo, PageTitle, Pill, Screen, T } from '@/components/ui';
import { useLayout } from '@/lib/use-layout';
import { radius, useColors } from '@/theme';

export default function Kurumlar() {
  const colors = useColors();
  const { isDesktop } = useLayout();
  const { openTasks, claims } = useAppData();
  const [filter, setFilter] = useState<'hepsi' | 'destekledigim'>('hepsi');

  const helped = new Set(claims.filter((c) => c.status === 'approved').map((c) => c.org));
  // Rehberdeki kurumlar + görevi olan ama rehberde olmayan kurumlar (gönüllü görevleri).
  const extra = [...new Set(openTasks.map((t) => t.org))].filter((name) => !ORGS.some((o) => o.name === name));
  const rows = [
    ...ORGS.map((o) => ({ slug: o.slug, name: o.name, city: o.city, cause: o.cause as string, about: o.about, type: o.type as string })),
    ...extra.map((name) => {
      const t = openTasks.find((x) => x.org === name)!;
      return { slug: orgSlug(name), name, city: t.city, cause: t.cause as string, about: '', type: 'Topluluk' };
    }),
  ]
    .map((o) => {
      const own = openTasks.filter((t) => t.org === o.name);
      return { ...o, open: own.length, reach: own.reduce((s, t) => s + t.impactCount, 0) };
    })
    .filter((o) => filter === 'hepsi' || helped.has(o.name))
    .sort((a, b) => b.open - a.open);

  return (
    <Screen wide>
      <BackButton />
      <PageTitle
        kicker="Kurumlar"
        title="Kimin için çalışıyorsun?"
        sub="Görev açan dernek, vakıf ve topluluklar. Her birinin sayfasında açık görevlerini ve senin onlarla yarattığın etkiyi görebilirsin."
      />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Chip label="Tümü" active={filter === 'hepsi'} onPress={() => setFilter('hepsi')} count={ORGS.length + extra.length} />
        <Chip label="Desteklediklerim" icon="heart" active={filter === 'destekledigim'} onPress={() => setFilter('destekledigim')} count={helped.size} />
      </View>
      <Grid columns={isDesktop ? 2 : 1} gap={12}>
        {rows.map((o) => (
          <Pressable
            key={o.slug}
            accessibilityRole="link"
            accessibilityLabel={`${o.name}, ${o.open} açık görev`}
            onPress={() => router.push({ pathname: '/kurum/[slug]', params: { slug: o.slug } })}
            style={({ pressed }) => ({
              flexGrow: 1,
              flexDirection: 'row',
              gap: 14,
              backgroundColor: colors.card,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: radius.lg,
              padding: 16,
              opacity: pressed ? 0.85 : 1,
            })}
          >
            <OrgLogo name={o.name} size={52} />
            <View style={{ flex: 1, gap: 6 }}>
              <View style={{ gap: 2 }}>
                <T w="extrabold" size={15} style={{ lineHeight: 20 }}>
                  {o.name}
                </T>
                <T size={12} color={colors.muted}>
                  {o.type} · {o.city} · {o.cause}
                </T>
              </View>
              {o.about ? (
                <T size={13} color={colors.text} numberOfLines={2} style={{ lineHeight: 18 }}>
                  {o.about}
                </T>
              ) : null}
              <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginTop: 2 }}>
                <Pill label={o.open ? `${o.open} açık görev` : 'Şu an görev yok'} tone={o.open ? 'soft' : 'muted'} />
                {o.reach ? <Pill label={`${formatNumber(o.reach)} kişiye ulaşacak`} tone="muted" icon="heart" /> : null}
                {helped.has(o.name) ? <Pill label="Destek verdin" tone="success" icon="check" /> : null}
              </View>
            </View>
            <Icon name="chevron" size={18} color={colors.faint} strokeWidth={2.2} />
          </Pressable>
        ))}
      </Grid>
    </Screen>
  );
}
