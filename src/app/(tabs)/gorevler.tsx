import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useAppData } from '@/lib/app-data';
import { daysLeft, taskTime } from '@/lib/dates';
import { CATEGORIES, type Category, type Task } from '@/lib/types';
import { Icon } from '@/components/Icon';
import { TaskCard } from '@/components/TaskCard';
import { Chip, Empty, Grid, PageTitle, Screen, T } from '@/components/ui';
import { useLayout } from '@/lib/use-layout';
import { fonts, radius, useColors } from '@/theme';

type Filter = 'hepsi' | 'bana-uygun' | 'kaydedilen' | Category;
type Where = 'hepsi' | 'uzaktan' | 'yerinde';
type Sort = 'onerilen' | 'yakinda' | 'kisa' | 'etki';

const normalize = (s: string) => s.toLocaleLowerCase('tr-TR');

const SORTS: { id: Sort; label: string }[] = [
  { id: 'onerilen', label: 'Önerilen' },
  { id: 'yakinda', label: 'Yakında kapanan' },
  { id: 'kisa', label: 'En kısa' },
  { id: 'etki', label: 'En çok etki' },
];

/** Sıralama için: son başvuruya ya da etkinliğe kalan süre (yoksa çok uzak). */
const urgency = (t: Task) => {
  const left = daysLeft(t);
  const start = taskTime(t)?.start.getTime();
  const fromStart = start ? (start - Date.now()) / 86400000 : Infinity;
  return Math.min(left ?? Infinity, fromStart);
};

export default function Gorevler() {
  const colors = useColors();
  const params = useLocalSearchParams<{ kategori?: Filter; yer?: Where }>();
  const { openTasks, tasks, tasksLoading, claimByTask, isMatch, isSaved, saved } = useAppData();
  const [filter, setFilter] = useState<Filter>('bana-uygun');
  const [q, setQ] = useState('');
  const { isDesktop, isLarge } = useLayout();
  const [where, setWhere] = useState<Where>('hepsi');
  const [sort, setSort] = useState<Sort>('onerilen');
  const [sortOpen, setSortOpen] = useState(false);

  useEffect(() => {
    if (params.kategori) setFilter(params.kategori);
  }, [params.kategori]);
  useEffect(() => {
    if (params.yer) setWhere(params.yer);
  }, [params.yer]);

  // Üstlendiğin görevler süresi geçse de listede kalsın.
  const pool = useMemo(() => {
    const ids = new Set(openTasks.map((t) => t.id));
    return tasks.filter((t) => ids.has(t.id) || (claimByTask[t.id] && claimByTask[t.id].status !== 'approved'));
  }, [tasks, openTasks, claimByTask]);

  const list = useMemo(() => {
    const needle = normalize(q.trim());
    const base = pool
      .filter((t) => claimByTask[t.id]?.status !== 'approved')
      .filter((t) =>
        filter === 'hepsi' ? true : filter === 'bana-uygun' ? isMatch(t) : filter === 'kaydedilen' ? isSaved(t.id) : t.category === filter,
      )
      .filter((t) => where === 'hepsi' || (t.mode ?? 'uzaktan') === where)
      .filter((t) => !needle || normalize(`${t.title} ${t.org} ${t.cause} ${t.city} ${t.place ?? ''}`).includes(needle));
    const by: Record<Sort, (a: Task, b: Task) => number> = {
      onerilen: (a, b) => Number(isMatch(b)) - Number(isMatch(a)) || urgency(a) - urgency(b),
      yakinda: (a, b) => urgency(a) - urgency(b),
      kisa: (a, b) => a.minutes - b.minutes,
      etki: (a, b) => b.impactCount - a.impactCount,
    };
    return [...base].sort(by[sort]);
  }, [pool, claimByTask, filter, q, where, isMatch, isSaved, sort]);

  const count = (f: Filter) =>
    pool.filter((t) => claimByTask[t.id]?.status !== 'approved').filter((t) =>
      f === 'hepsi' ? true : f === 'bana-uygun' ? isMatch(t) : f === 'kaydedilen' ? isSaved(t.id) : t.category === f,
    ).length;

  const filters: { id: Filter; label: string; icon?: 'sparkle' | 'bookmark' }[] = [
    { id: 'bana-uygun', label: 'Bana uygun', icon: 'sparkle' },
    { id: 'hepsi', label: 'Tümü' },
    ...(saved.length ? [{ id: 'kaydedilen' as Filter, label: 'Kaydedilen', icon: 'bookmark' as const }] : []),
    ...CATEGORIES.map((c) => ({ id: c.id as Filter, label: c.short })),
  ];

  const emptyText =
    filter === 'bana-uygun'
      ? 'Yeteneklerine uygun açık görev şu an yok. Tüm görevlere bak ya da profilinden yetenek ekle.'
      : filter === 'kaydedilen'
        ? 'Kaydettiğin görev yok. Görev kartlarındaki işaret simgesiyle görevleri sonraya saklayabilirsin.'
        : q
          ? `“${q}” için sonuç bulunamadı.`
          : 'Bu filtrede açık görev yok.';

  return (
    <Screen wide>
      <PageTitle
        kicker="Mikro görevler"
        title={`Bildiğin işle${isDesktop ? ' ' : '\n'}fark yarat.`}
        sub="Evden yapılan kısa işlerden sahadaki etkinliklere: yeteneğine uygun her şey."
      />

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          maxWidth: isDesktop ? 560 : undefined,
          backgroundColor: colors.field,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: radius.md,
          paddingHorizontal: 14,
          height: 50,
        }}
      >
        <Icon name="search" size={18} color={colors.muted} strokeWidth={2} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Görev, kurum, şehir ya da semt ara"
          placeholderTextColor={colors.faint}
          accessibilityLabel="Görev ara"
          returnKeyType="search"
          style={[{ flex: 1, fontFamily: fonts.medium, fontSize: 14, color: colors.ink, height: '100%' }, { outlineStyle: 'none' } as object]}
        />
        {q ? (
          <Pressable onPress={() => setQ('')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Aramayı temizle">
            <Icon name="close" size={18} color={colors.muted} strokeWidth={2.2} />
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        horizontal={!isDesktop}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={isDesktop ? { gap: 8, flexDirection: 'row', flexWrap: 'wrap' } : { gap: 8, paddingRight: 20 }}
        style={isDesktop ? { flexGrow: 0 } : { marginRight: -20, flexGrow: 0 }}
      >
        {filters.map((f) => (
          <Chip key={f.id} label={f.label} icon={f.icon} active={filter === f.id} onPress={() => setFilter(f.id)} count={count(f.id)} />
        ))}
      </ScrollView>

      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        {(
          [
            ['hepsi', 'Her yer', undefined],
            ['uzaktan', 'Uzaktan', 'laptop'],
            ['yerinde', 'Yerinde', 'pin'],
          ] as const
        ).map(([id, label, icon]) => (
          <Chip key={id} label={label} icon={icon} active={where === id} onPress={() => setWhere(id)} />
        ))}
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', zIndex: 2 }}>
        <T w="semibold" size={13} color={colors.muted}>
          {tasksLoading ? 'Yükleniyor…' : `${list.length} görev`}
        </T>
        <View>
          <Pressable
            onPress={() => setSortOpen(!sortOpen)}
            accessibilityRole="button"
            accessibilityLabel={`Sırala: ${SORTS.find((s) => s.id === sort)!.label}`}
            hitSlop={8}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
          >
            <Icon name="filter" size={16} color={colors.ink} strokeWidth={2.2} />
            <T w="bold" size={13}>
              {SORTS.find((s) => s.id === sort)!.label}
            </T>
          </Pressable>
          {sortOpen ? (
            <View
              style={{
                position: 'absolute',
                right: 0,
                top: 28,
                width: 200,
                backgroundColor: colors.card,
                borderRadius: radius.md,
                borderWidth: 1,
                borderColor: colors.border,
                paddingVertical: 6,
                boxShadow: `0 12px 32px ${colors.shadow}`,
                zIndex: 10,
              }}
            >
              {SORTS.map((s) => (
                <Pressable
                  key={s.id}
                  onPress={() => {
                    setSort(s.id);
                    setSortOpen(false);
                  }}
                  accessibilityRole="menuitem"
                  accessibilityState={{ selected: sort === s.id }}
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingHorizontal: 14,
                    paddingVertical: 11,
                    backgroundColor: pressed ? colors.bg : 'transparent',
                  })}
                >
                  <T w={sort === s.id ? 'bold' : 'medium'} size={14}>
                    {s.label}
                  </T>
                  {sort === s.id ? <Icon name="check" size={16} color={colors.red} strokeWidth={2.4} /> : null}
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>
      </View>

      <View style={{ gap: 12 }}>
        <Grid columns={isLarge ? 3 : isDesktop ? 2 : 1} gap={isDesktop ? 16 : 12}>
          {list.map((t) => (
            <TaskCard key={t.id} task={t} matched={isMatch(t)} status={claimByTask[t.id]?.status} />
          ))}
        </Grid>
        {!tasksLoading && !list.length ? (
          <Empty
            icon={filter === 'kaydedilen' ? 'bookmark' : 'search'}
            text={emptyText}
            action={filter !== 'hepsi' || where !== 'hepsi' || q ? 'Filtreleri temizle' : undefined}
            onAction={() => {
              setFilter('hepsi');
              setWhere('hepsi');
              setQ('');
            }}
          />
        ) : null}
      </View>

      <Pressable
        onPress={() => router.push('/gorev-ac')}
        accessibilityRole="button"
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
          padding: 18,
          borderRadius: radius.lg,
          borderWidth: 1,
          borderStyle: 'dashed',
          borderColor: colors.borderStrong,
          opacity: pressed ? 0.8 : 1,
        })}
      >
        <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.redSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="plus" size={20} color={colors.red} strokeWidth={2.4} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <T w="extrabold" size={15}>
            Aradığın görev yok mu?
          </T>
          <T size={13} color={colors.muted} style={{ lineHeight: 18 }}>
            Kendi topluluğun için görev aç, diğer gönüllüler destek olsun.
          </T>
        </View>
        <Icon name="chevron" size={18} color={colors.faint} strokeWidth={2.2} />
      </Pressable>
    </Screen>
  );
}
