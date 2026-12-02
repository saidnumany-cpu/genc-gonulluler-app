import { useEffect, useRef } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useAppData } from '@/lib/app-data';
import { timeAgo, type AppNotification, type NotificationTone } from '@/lib/notifications';
import { Icon } from '@/components/Icon';
import { BackButton, Empty, PageTitle, Screen, T } from '@/components/ui';
import { radius, useColors, type Palette } from '@/theme';

const toneColors = (c: Palette, tone: NotificationTone) =>
  ({
    success: [c.successSoft, c.success],
    warn: [c.warnSoft, c.warn],
    info: [c.segment, c.muted],
    red: [c.redSoft, c.red],
  })[tone];

function Item({ n }: { n: AppNotification }) {
  const colors = useColors();
  const [bg, fg] = toneColors(colors, n.tone);
  const open = () => {
    if (n.taskId) router.push({ pathname: '/gorev/[id]', params: { id: n.taskId } });
    else if (n.href) router.push(n.href);
  };
  return (
    <Pressable
      onPress={open}
      accessibilityRole="button"
      accessibilityLabel={`${n.unread ? 'Yeni. ' : ''}${n.title}. ${n.body}`}
      style={({ pressed }) => ({
        flexDirection: 'row',
        gap: 12,
        padding: 14,
        borderRadius: radius.lg,
        backgroundColor: n.unread ? colors.card : 'transparent',
        borderWidth: 1,
        borderColor: n.unread ? colors.border : 'transparent',
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={n.icon} size={19} color={fg} strokeWidth={2.1} filled={n.icon === 'heart' || n.icon === 'star'} />
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <T w="extrabold" size={14} style={{ flex: 1 }}>
            {n.title}
          </T>
          <T size={12} color={colors.muted}>
            {timeAgo(n.time)}
          </T>
        </View>
        <T size={13} color={colors.text} style={{ lineHeight: 19 }}>
          {n.body}
        </T>
      </View>
      {n.unread ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.red, marginTop: 6 }} /> : null}
    </Pressable>
  );
}

export default function Bildirimler() {
  const colors = useColors();
  const { notifications, unreadCount, markAllRead } = useAppData();
  // Sayfadan çıkınca hepsi okundu sayılır; açıkken "yeni" işaretleri görünür kalır.
  const markRef = useRef(markAllRead);
  useEffect(() => {
    markRef.current = markAllRead;
  }, [markAllRead]);
  useEffect(() => () => markRef.current(), []);

  const fresh = notifications.filter((n) => n.unread);
  const old = notifications.filter((n) => !n.unread);

  return (
    <Screen>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <BackButton />
        {unreadCount ? (
          <Pressable onPress={markAllRead} accessibilityRole="button" hitSlop={10}>
            <T w="bold" size={13} color={colors.redDark}>
              Tümünü okundu say
            </T>
          </Pressable>
        ) : null}
      </View>
      <PageTitle kicker="Bildirimler" title={unreadCount ? `${unreadCount} yeni gelişme` : 'Her şey güncel'} />

      {fresh.length ? (
        <View style={{ gap: 8 }}>
          <T w="bold" size={12} color={colors.muted} style={{ letterSpacing: 0.6 }}>
            YENİ
          </T>
          {fresh.map((n) => (
            <Item key={n.id} n={n} />
          ))}
        </View>
      ) : null}

      {old.length ? (
        <View style={{ gap: 4 }}>
          <T w="bold" size={12} color={colors.muted} style={{ letterSpacing: 0.6 }}>
            DAHA ÖNCE
          </T>
          {old.map((n) => (
            <Item key={n.id} n={n} />
          ))}
        </View>
      ) : null}

      {!notifications.length ? (
        <Empty
          icon="bell"
          title="Henüz bildirim yok"
          text="Görev üstlendiğinde, kurum teslimini onayladığında ya da yeteneğine uygun yeni bir görev açıldığında burada göreceksin."
          action="Görevlere göz at"
          onAction={() => router.push('/gorevler')}
        />
      ) : null}
    </Screen>
  );
}
