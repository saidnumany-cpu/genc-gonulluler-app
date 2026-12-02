import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/lib/auth-context';
import { useAppData } from '@/lib/app-data';
import { useLeaderboard, useMyRank } from '@/lib/data';
import { formatHours } from '@/lib/dates';
import { formatNumber, startOfMonth, summarize } from '@/lib/impact';
import { timeAgo } from '@/lib/notifications';
import { Icon } from '@/components/Icon';
import { Avatar, Button, Card, Empty, OrgLogo, PageTitle, ProgressBar, Screen, Segmented, T } from '@/components/ui';
import { useLayout } from '@/lib/use-layout';
import { radius, useColors } from '@/theme';

const DOTS = 60;

export default function Etki() {
  const colors = useColors();
  const { profile } = useAuth();
  const { claims, tasks } = useAppData();
  const { isDesktop } = useLayout();
  const [period, setPeriod] = useState<'month' | 'all'>('all');
  const s = summarize(claims, period === 'month' ? startOfMonth() : undefined, tasks);
  const leaders = useLeaderboard(10);
  const rank = useMyRank(profile?.impactTotal, !!profile);
  const inTop = leaders.some((u) => u.uid === profile?.uid);

  // Her nokta kaç kişiyi temsil etsin: 60 noktaya sığacak en küçük "yuvarlak" sayı.
  const perDot = [1, 2, 5, 10, 25, 50, 100, 250, 500, 1000].find((n) => s.people / n <= DOTS) ?? 1000;
  const filled = Math.min(DOTS, Math.round(s.people / perDot));
  const max = s.byCause[0]?.value ?? 1;
  const barColors = [colors.red, colors.redDark, colors.ink, colors.muted, colors.faint];

  const hero = (
    <Card dark style={{ borderRadius: 26, padding: 22, gap: 16 }}>
      <View>
        <T w="extrabold" size={48} color={colors.onInverse} style={{ letterSpacing: -2, lineHeight: 52 }}>
          {formatNumber(s.people)}
        </T>
        <T w="semibold" size={14} color={colors.inverseMuted}>
          hayata dokundun{period === 'month' ? ' · bu ay' : ''}
        </T>
      </View>
      <View accessible accessibilityLabel={`${formatNumber(s.people)} kişiye ulaşan etki, noktalarla gösterim`} style={{ gap: 6 }}>
        {[0, 1, 2, 3].map((row) => (
          <View key={row} style={{ flexDirection: 'row', gap: 6 }}>
            {Array.from({ length: DOTS / 4 }, (_, col) => {
              const i = row * (DOTS / 4) + col;
              return <View key={col} style={{ flex: 1, aspectRatio: 1, borderRadius: 99, backgroundColor: i < filled ? colors.dotOn : colors.dotOff }} />;
            })}
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: colors.dotOff, paddingTop: 14 }}>
        {[
          [String(s.tasks), 'görev'],
          [formatHours(s.minutes), 'saat'],
          [String(s.orgs), 'kurum'],
        ].map(([v, l], i) => (
          <View key={l} style={{ flex: 1, borderLeftWidth: i ? 1 : 0, borderLeftColor: colors.dotOff, paddingLeft: i ? 14 : 0 }}>
            <T w="extrabold" size={22} color={colors.onInverse}>
              {v}
            </T>
            <T w="semibold" size={12} color={colors.inverseMuted}>
              {l}
            </T>
          </View>
        ))}
      </View>
      <T size={12} color={colors.inverseMuted}>
        Her nokta ≈ {perDot} kişi · Kurum onaylı veriler
      </T>
    </Card>
  );

  const actions = (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      {(
        [
          ['share', 'Paylaşım kartı', 'Hikâyende paylaş', '/paylas'],
          ['award', 'Gönüllülük belgesi', 'PDF olarak indir', '/belge'],
        ] as const
      ).map(([icon, title, sub, href]) => (
        <Pressable
          key={href}
          accessibilityRole="link"
          onPress={() => router.push(href)}
          style={({ pressed }) => ({
            flex: 1,
            backgroundColor: colors.card,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 20,
            padding: 16,
            gap: 10,
            opacity: pressed ? 0.85 : 1,
          })}
        >
          <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: colors.redSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={icon} size={19} color={colors.red} strokeWidth={2} />
          </View>
          <View style={{ gap: 2 }}>
            <T w="extrabold" size={14}>
              {title}
            </T>
            <T size={12} color={colors.muted}>
              {sub}
            </T>
          </View>
        </Pressable>
      ))}
    </View>
  );

  const distribution = s.byCause.length ? (
    <Card>
      <T w="extrabold" size={16}>
        Etkinin dağılımı
      </T>
      {s.byCause.map((c, i) => (
        <View key={c.name} style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <T w="semibold" size={13} color={colors.text}>
              {c.name}
            </T>
            <T w="extrabold" size={13}>
              {formatNumber(c.value)} kişi
            </T>
          </View>
          <ProgressBar progress={c.value / max} color={barColors[i % barColors.length]} />
        </View>
      ))}
    </Card>
  ) : null;

  const leaderboard = (
    <Card style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 }}>
        <Icon name="trophy" size={20} color={colors.red} strokeWidth={2} />
        <T w="extrabold" size={16} style={{ flex: 1 }}>
          Etki sıralaması
        </T>
        {rank ? <T w="bold" size={13} color={colors.muted}>Sen {rank}. sıradasın</T> : null}
      </View>
      {leaders.length ? (
        leaders.map((u, i) => {
          const me = u.uid === profile?.uid;
          const medal = ['#E2A400', '#9CA3AF', '#B4693C'][i];
          return (
            <View
              key={u.uid}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 14, backgroundColor: me ? colors.redSoft : 'transparent' }}
            >
              <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: medal ?? 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                <T w="extrabold" size={12} color={medal ? '#FFFFFF' : colors.muted}>
                  {i + 1}
                </T>
              </View>
              <Avatar name={u.name} size={32} photo={u.photo} />
              <T w="bold" size={14} style={{ flex: 1 }} numberOfLines={1}>
                {me ? `${u.name.split(' ')[0]} (sen)` : u.name}
              </T>
              <T w="extrabold" size={13}>
                {formatNumber(u.impactTotal ?? 0)} kişi
              </T>
            </View>
          );
        })
      ) : (
        <T size={13} color={colors.muted}>
          Sıralama yükleniyor…
        </T>
      )}
      {!inTop && profile && rank ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 14, backgroundColor: colors.redSoft, marginTop: 6 }}>
          <T w="extrabold" size={12} color={colors.muted} style={{ width: 24, textAlign: 'center' }}>
            {rank}
          </T>
          <Avatar name={profile.name} size={32} photo={profile.photo} />
          <T w="bold" size={14} style={{ flex: 1 }}>
            Sen
          </T>
          <T w="extrabold" size={13}>
            {formatNumber(profile.impactTotal ?? 0)} kişi
          </T>
        </View>
      ) : null}
    </Card>
  );

  const stories = (
    <View style={{ gap: 10 }}>
      <T w="extrabold" size={16} accessibilityRole="header">
        Etki hikâyelerin
      </T>
      {s.stories.length ? (
        s.stories.map((c) => (
          <Pressable
            key={c.id}
            accessibilityRole="link"
            onPress={() => router.push({ pathname: '/gorev/[id]', params: { id: c.taskId } })}
            style={{ flexDirection: 'row', gap: 12, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 20, padding: 16 }}
          >
            <OrgLogo name={c.org} size={44} />
            <View style={{ flex: 1, gap: 4 }}>
              <T w="bold" size={14} style={{ lineHeight: 20 }}>
                {c.story || c.taskTitle}
              </T>
              <T size={12} color={colors.muted}>
                {c.org}
                {c.approvedAt ? ` · ${timeAgo(c.approvedAt.toMillis())}` : ''}
              </T>
            </View>
            <View style={{ minWidth: 44, height: 30, paddingHorizontal: 8, borderRadius: radius.pill, backgroundColor: colors.redSoft, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' }}>
              <T w="extrabold" size={13} color={colors.redDark}>
                +{formatNumber(c.impact ?? 0)}
              </T>
            </View>
          </Pressable>
        ))
      ) : (
        <Empty
          icon="heart"
          text={
            period === 'month'
              ? 'Bu ay henüz onaylanmış bir görevin yok.'
              : 'Görevlerin kurum tarafından onaylandıkça, dokunduğun hayatların hikâyeleri burada birikecek.'
          }
          action="Görev bul"
          onAction={() => router.push('/gorevler')}
        />
      )}
    </View>
  );

  return (
    <Screen wide={isDesktop}>
      <PageTitle kicker="Etkim" title={`Puan değil,${isDesktop ? ' ' : '\n'}insan sayıyoruz.`} />
      <View style={{ maxWidth: 420, width: '100%' }}>
        <Segmented
          options={[
            ['month', 'Bu ay'],
            ['all', 'Tüm zamanlar'],
          ]}
          value={period}
          onChange={setPeriod}
        />
      </View>
      {isDesktop ? (
        <View style={{ flexDirection: 'row', gap: 24, alignItems: 'flex-start' }}>
          <View style={{ flex: 1.3, gap: 20, minWidth: 0 }}>
            {hero}
            {distribution}
            {stories}
          </View>
          <View style={{ flex: 1, gap: 20, minWidth: 0 }}>
            {actions}
            {leaderboard}
          </View>
        </View>
      ) : (
        <>
          {hero}
          {actions}
          {distribution}
          {leaderboard}
          {stories}
        </>
      )}
      {!isDesktop && s.tasks ? <Button label="Etkimi paylaş" icon="share" onPress={() => router.push('/paylas')} /> : null}
    </Screen>
  );
}
