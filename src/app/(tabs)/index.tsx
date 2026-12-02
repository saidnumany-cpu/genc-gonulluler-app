import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/lib/auth-context';
import { useAppData } from '@/lib/app-data';
import { dateParts, deadlineLabel, formatHours, relativeDay, taskTime } from '@/lib/dates';
import { computeBadges, formatNumber, summarize } from '@/lib/impact';
import { ORGS } from '@/lib/orgs';
import { CATEGORIES, type Category } from '@/lib/types';
import { Icon, categoryIcon } from '@/components/Icon';
import { TaskCard } from '@/components/TaskCard';
import { Avatar, Card, Empty, Grid, HexBadge, IconButton, OrgLogo, Pill, Ring, Screen, SectionHeader, Squiggle, T } from '@/components/ui';
import { radius, useColors } from '@/theme';
import { useLayout } from '@/lib/use-layout';

const greeting = () => {
  const h = new Date().getHours();
  if (h < 6) return 'İyi geceler';
  if (h < 12) return 'Günaydın';
  if (h < 18) return 'İyi günler';
  return 'İyi akşamlar';
};

function CategoryCard({ id, label, count, isDesktop }: { id: Category; label: string; count: number; isDesktop: boolean }) {
    const colors = useColors();
    return (
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${label}, ${count} açık görev`}
        onPress={() => router.push({ pathname: '/gorevler', params: { kategori: id } })}
        style={({ pressed }) => ({
          width: isDesktop ? undefined : 140,
          backgroundColor: colors.card,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: 20,
          padding: 16,
          gap: 10,
          opacity: pressed ? 0.85 : 1,
        })}
      >
        <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: colors.redSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={categoryIcon[id]} size={18} color={colors.red} strokeWidth={2} />
        </View>
        <T w="bold" size={14} style={{ minHeight: 36, lineHeight: 18 }}>
          {label}
        </T>
        <T size={12} color={count ? colors.redDark : colors.muted} w={count ? 'bold' : 'regular'}>
          {count ? `${count} açık görev` : 'Şimdilik görev yok'}
        </T>
      </Pressable>
    );
  }

export default function AnaSayfa() {
  const colors = useColors();
  const { profile } = useAuth();
  const { tasks, openTasks, tasksLoading, claims, claimByTask, myCategories, isMatch, saved, unreadCount } = useAppData();
  const summary = summarize(claims, undefined, tasks);
  const badges = computeBadges(claims);
  const firstName = (profile?.name ?? '').split(' ')[0];
  const { isDesktop } = useLayout();

  const open = openTasks.filter((t) => !claimByTask[t.id] && t.createdBy !== profile?.uid);
  // Öne çıkan: yeteneğine uygun, başvurusu yakında kapanan ya da en yeni görev.
  const featured =
    [...open.filter(isMatch)].sort((a, b) => Number(!!deadlineLabel(b)?.urgent) - Number(!!deadlineLabel(a)?.urgent))[0] ?? open[0];
  const inProgress = tasks.filter((t) => ['claimed', 'submitted', 'rejected'].includes(claimByTask[t.id]?.status ?? ''));
  const upcoming = open
    .map((t) => ({ t, time: taskTime(t) }))
    .filter((x) => x.time && x.time.start.getTime() > Date.now() && x.time.start.getTime() - Date.now() < 30 * 86400000)
    .sort((a, b) => a.time!.start.getTime() - b.time!.start.getTime())
    .slice(0, 3);
  const savedCount = saved.filter((id) => openTasks.some((t) => t.id === id)).length;
  const myCats = CATEGORIES.filter((c) => myCategories.includes(c.id));
  const orgs = ORGS.map((o) => ({ o, n: open.filter((t) => t.org === o.name).length }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n);
  const nextMilestone = [10, 50, 100, 250, 500, 1000, 2500, 5000, 10000].find((m) => m > summary.people) ?? summary.people;
  const latest = summary.stories[0];

  const heroEl = featured ? (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`Senin için eşleştirdik: ${featured.title}`}
      onPress={() => router.push({ pathname: '/gorev/[id]', params: { id: featured.id } })}
      style={({ pressed }) => ({
        backgroundColor: colors.red,
        borderRadius: 24,
        padding: isDesktop ? 30 : 22,
        gap: 10,
        overflow: 'hidden',
        opacity: pressed ? 0.92 : 1,
      })}
    >
      <View style={{ position: 'absolute', right: -70, top: -60, width: 220, height: 220, borderRadius: 110, borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)' }} />
      <View style={{ position: 'absolute', right: -40, top: -30, width: 160, height: 160, borderRadius: 80, borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)' }} />
      <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
        <Pill label={isMatch(featured) ? 'Senin için eşleştirdik' : 'Yeni görev'} tone="glass" icon="sparkle" />
        {deadlineLabel(featured)?.urgent ? <Pill label={deadlineLabel(featured)!.text} tone="white" icon="clock" /> : null}
      </View>
      <T w="extrabold" size={21} color={colors.white} style={{ lineHeight: 26, maxWidth: isDesktop ? 460 : 280 }}>
        {featured.title}
      </T>
      <T size={13} color={colors.white} style={{ opacity: 0.92, lineHeight: 19, maxWidth: isDesktop ? 440 : 270 }}>
        {featured.impactText}.
      </T>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4, gap: 12 }}>
        <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', flex: 1 }}>
          <Icon name={featured.mode === 'yerinde' ? 'pin' : 'clock'} size={15} color={colors.white} strokeWidth={2} />
          <T w="semibold" size={13} color={colors.white} numberOfLines={1} style={{ flex: 1 }}>
            {featured.mode === 'yerinde' ? featured.city : `${featured.minutes} dk`} · {featured.org}
          </T>
        </View>
        <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="arrow" size={20} color="#D7192B" strokeWidth={2.2} />
        </View>
      </View>
    </Pressable>
  ) : (
    <Empty
      icon="tasks"
      text={tasksLoading ? 'Görevler yükleniyor…' : 'Şu an sana uygun açık görev yok. Yeni görevler eklendiğinde burada göreceksin.'}
      action={tasksLoading ? undefined : 'Tüm görevlere bak'}
      onAction={() => router.push('/gorevler')}
    />
  );

  const progressEl = inProgress.length ? (
    <View style={{ gap: 12 }}>
      <SectionHeader title="Devam eden görevlerin" />
      {inProgress.map((t) => (
        <TaskCard key={t.id} task={t} matched={isMatch(t)} status={claimByTask[t.id]?.status} />
      ))}
    </View>
  ) : null;

  const upcomingEl = upcoming.length ? (
    <View style={{ gap: 12 }}>
      <SectionHeader title="Yaklaşan etkinlikler" action="Tümü" onAction={() => router.push({ pathname: '/gorevler', params: { yer: 'yerinde' } })} />
      <Card style={{ paddingVertical: 6, gap: 0 }}>
        {upcoming.map(({ t, time }, i) => {
          const p = dateParts(time!.start);
          return (
            <Pressable
              key={t.id}
              accessibilityRole="link"
              onPress={() => router.push({ pathname: '/gorev/[id]', params: { id: t.id } })}
              style={({ pressed }) => ({
                flexDirection: 'row',
                gap: 12,
                alignItems: 'center',
                paddingVertical: 12,
                borderTopWidth: i ? 1 : 0,
                borderTopColor: colors.divider,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <View style={{ width: 48, height: 52, borderRadius: 14, backgroundColor: colors.redSoft, alignItems: 'center', justifyContent: 'center' }}>
                <T w="extrabold" size={18} color={colors.redDark} style={{ lineHeight: 20 }}>
                  {time!.recurring ? p.short : p.day}
                </T>
                <T w="bold" size={10} color={colors.redDark}>
                  {time!.recurring ? 'HER' : p.month}
                </T>
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <T w="bold" size={14} numberOfLines={2} style={{ lineHeight: 19 }}>
                  {t.title}
                </T>
                <T size={12} color={colors.muted} numberOfLines={1}>
                  {relativeDay(time!.start)} {p.time} · {t.city}
                </T>
              </View>
              <Icon name="chevron" size={18} color={colors.faint} strokeWidth={2.2} />
            </Pressable>
          );
        })}
      </Card>
    </View>
  ) : null;

  const categoriesEl = myCats.length ? (
    <View style={{ gap: 12 }}>
      <SectionHeader title="Yetenek eşleşmelerin" action="Tümünü gör" onAction={() => router.push('/gorevler')} />
      {isDesktop ? (
        <Grid columns={4} gap={10}>
          {myCats.map((c) => (
            <CategoryCard key={c.id} id={c.id} label={c.label} count={open.filter((t) => t.category === c.id).length} isDesktop={isDesktop} />
          ))}
        </Grid>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingRight: 20 }} style={{ marginRight: -20 }}>
          {myCats.map((c) => (
            <CategoryCard key={c.id} id={c.id} label={c.label} count={open.filter((t) => t.category === c.id).length} isDesktop={isDesktop} />
          ))}
        </ScrollView>
      )}
    </View>
  ) : null;

  const orgsEl = orgs.length ? (
    <View style={{ gap: 12 }}>
      <SectionHeader title="Destek bekleyen kurumlar" action="Tümü" onAction={() => router.push('/kurumlar')} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingRight: 20 }} style={{ marginRight: isDesktop ? 0 : -20 }}>
        {orgs.slice(0, 8).map(({ o, n }) => (
          <Pressable
            key={o.slug}
            accessibilityRole="link"
            accessibilityLabel={`${o.name}, ${n} açık görev`}
            onPress={() => router.push({ pathname: '/kurum/[slug]', params: { slug: o.slug } })}
            style={({ pressed }) => ({
              width: 168,
              backgroundColor: colors.card,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 20,
              padding: 14,
              gap: 10,
              opacity: pressed ? 0.85 : 1,
            })}
          >
            <OrgLogo name={o.name} size={40} />
            <T w="bold" size={13} numberOfLines={2} style={{ lineHeight: 17, minHeight: 34 }}>
              {o.name}
            </T>
            <T size={12} color={colors.muted}>
              {o.city} · {n} görev
            </T>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  ) : null;

  const impactEl = (
    <Pressable accessibilityRole="link" onPress={() => router.push('/etki')}>
      <Card style={{ borderRadius: 24, padding: 20, gap: 16 }}>
        <SectionHeader title="Etki takibi" />
        <View style={{ flexDirection: 'row', gap: 18, alignItems: 'center' }}>
          <Ring value={formatNumber(summary.people)} label={'dokunulan\nhayat'} progress={nextMilestone ? summary.people / nextMilestone : 0} />
          <View style={{ flex: 1, gap: 10 }}>
            {[
              ['Tamamlanan görev', String(summary.tasks)],
              ['Gönüllülük saati', formatHours(summary.minutes)],
              ['Sıradaki hedef', `${formatNumber(nextMilestone)} kişi`],
            ].map(([label, value]) => (
              <View
                key={label}
                style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', borderBottomWidth: 1, borderBottomColor: colors.divider, paddingBottom: 8 }}
              >
                <T w="medium" size={12} color={colors.muted}>
                  {label}
                </T>
                <T w="extrabold" size={15}>
                  {value}
                </T>
              </View>
            ))}
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 10, backgroundColor: colors.redSoft, borderRadius: radius.md, padding: 14 }}>
          <Icon name="heart" size={18} color={colors.red} filled />
          <T size={13} color={colors.onSoft} style={{ flex: 1, lineHeight: 19 }}>
            {latest?.story ? latest.story : 'İlk görevini tamamladığında, kurumun anlattığı etki hikâyesi burada görünecek.'}
          </T>
        </View>
      </Card>
    </Pressable>
  );

  const badgesEl = (
    <View style={{ gap: 12 }}>
      <SectionHeader title="Rozetlerim" action="Tümünü gör" onAction={() => router.push('/profil')} />
      <View style={{ flexDirection: 'row', gap: 12, justifyContent: 'space-between' }}>
        {[...badges.filter((b) => b.earned), ...badges.filter((b) => !b.earned)].slice(0, 4).map((b) => (
          <View key={b.id} style={{ width: 72, alignItems: 'center', gap: 6 }} accessible accessibilityLabel={`${b.name}: ${b.earned ? 'kazanıldı' : b.hint}`}>
            <HexBadge icon={b.icon} tone={b.tone} earned={b.earned} />
            <T w="semibold" size={11} color={b.earned ? colors.text : colors.muted} style={{ textAlign: 'center' }}>
              {b.name}
            </T>
          </View>
        ))}
      </View>
    </View>
  );

  const savedEl = savedCount ? (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push({ pathname: '/gorevler', params: { kategori: 'kaydedilen' } })}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 14,
        borderRadius: radius.lg,
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: colors.redSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="bookmark" size={18} color={colors.red} filled />
      </View>
      <View style={{ flex: 1 }}>
        <T w="bold" size={15}>
          Kaydettiklerin
        </T>
        <T size={12} color={colors.muted}>
          {savedCount} görev seni bekliyor
        </T>
      </View>
      <Icon name="chevron" size={18} color={colors.faint} strokeWidth={2.2} />
    </Pressable>
  ) : null;

  return (
    <Screen wide>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Pressable onPress={() => router.push('/profil')} accessibilityRole="link" accessibilityLabel="Profil" style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <Avatar name={profile?.name ?? '?'} photo={profile?.photo} />
          <View>
            <T size={13} color={colors.muted}>
              {greeting()},
            </T>
            <T w="extrabold" size={20} style={{ letterSpacing: -0.4 }}>
              {firstName}
            </T>
          </View>
        </Pressable>
        {!isDesktop ? <IconButton icon="bell" label="Bildirimler" badge={unreadCount} onPress={() => router.push('/bildirimler')} /> : null}
      </View>

      <View style={{ gap: 8 }}>
        <T w="extrabold" size={isDesktop ? 34 : 26} style={{ letterSpacing: -0.8, lineHeight: isDesktop ? 40 : 32 }} accessibilityRole="header">
          Bugün yeteneğinle{'\n'}bir hayata dokun.
        </T>
        <Squiggle />
      </View>

      {isDesktop ? (
        <View style={{ flexDirection: 'row', gap: 28, alignItems: 'flex-start' }}>
          <View style={{ flex: 1.55, gap: 24, minWidth: 0 }}>
            {heroEl}
            {progressEl}
            {categoriesEl}
            {orgsEl}
          </View>
          <View style={{ flex: 1, gap: 24, minWidth: 0 }}>
            {impactEl}
            {upcomingEl}
            {savedEl}
            {badgesEl}
          </View>
        </View>
      ) : (
        <>
          {heroEl}
          {progressEl}
          {upcomingEl}
          {categoriesEl}
          {savedEl}
          {orgsEl}
          {impactEl}
          {badgesEl}
        </>
      )}
    </Screen>
  );
}
