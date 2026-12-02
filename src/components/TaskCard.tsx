import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { radius, useColors } from '@/theme';
import { useAppData } from '@/lib/app-data';
import { dateParts, deadlineLabel, formatDuration, relativeDay, taskTime } from '@/lib/dates';
import { categoryLabel, type ClaimStatus, type Task } from '@/lib/types';
import { Icon } from './Icon';
import { OrgLogo, Pill, T } from './ui';

export const statusText: Record<ClaimStatus, string> = {
  claimed: 'Üstlendin',
  submitted: 'Onay bekliyor',
  approved: 'Tamamlandı',
  rejected: 'Düzeltme istendi',
};

export function TaskCard({ task, matched, status }: { task: Task; matched: boolean; status?: ClaimStatus }) {
  const colors = useColors();
  const { isSaved, toggleSave } = useAppData();
  const saved = isSaved(task.id);
  const onSite = task.mode === 'yerinde';
  const time = taskTime(task);
  const dl = deadlineLabel(task);
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${task.title}, ${task.org}`}
      onPress={() => router.push({ pathname: '/gorev/[id]', params: { id: task.id } })}
      style={(state) => {
        // react-native-web, fare üzerine gelince `hovered` bilgisini de verir.
        const hovered = (state as { hovered?: boolean }).hovered;
        return {
          flexGrow: 1,
          backgroundColor: colors.card,
          borderWidth: 1,
          borderColor: hovered ? colors.borderStrong : colors.border,
          borderRadius: radius.lg,
          padding: 18,
          gap: 12,
          opacity: state.pressed ? 0.9 : 1,
          boxShadow: hovered ? `0 10px 28px ${colors.shadow}` : undefined,
          transform: hovered ? [{ translateY: -2 }] : undefined,
        };
      }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', flex: 1 }}>
          <Pill label={categoryLabel(task.category)} />
          {status ? (
            <Pill label={statusText[status]} tone={status === 'approved' ? 'success' : status === 'claimed' ? 'ink' : 'warn'} />
          ) : dl?.urgent ? (
            <Pill label={dl.text} tone="warn" icon="clock" />
          ) : matched ? (
            <Pill label="Yeteneğine uygun" tone="muted" icon="sparkle" />
          ) : null}
        </View>
        <Pressable
          onPress={() => toggleSave(task.id)}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={saved ? 'Kaydedilenlerden çıkar' : 'Kaydet'}
          accessibilityState={{ selected: saved }}
          style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}
        >
          <Icon name="bookmark" size={20} color={saved ? colors.red : colors.faint} filled={saved} strokeWidth={2} />
        </Pressable>
      </View>

      <View style={{ flexDirection: 'row', gap: 12 }}>
        {time ? (
          <View style={{ width: 50, borderRadius: 14, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', alignItems: 'center' }}>
            <View style={{ backgroundColor: colors.red, alignSelf: 'stretch', paddingVertical: 2 }}>
              <T w="extrabold" size={10} color={colors.white} style={{ textAlign: 'center', letterSpacing: 0.6 }}>
                {time.recurring ? 'HER' : dateParts(time.start).month}
              </T>
            </View>
            <T w="extrabold" size={time.recurring ? 11 : 19} style={{ paddingVertical: time.recurring ? 8 : 4, textAlign: 'center' }}>
              {time.recurring ? dateParts(time.start).short : dateParts(time.start).day}
            </T>
          </View>
        ) : null}
        <View style={{ gap: 4, flex: 1 }}>
          <T w="extrabold" size={16} style={{ lineHeight: 21 }}>
            {task.title}
          </T>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <OrgLogo name={task.org} size={18} />
            <T size={13} color={colors.muted} numberOfLines={1} style={{ flex: 1 }}>
              {task.org}
              {task.createdBy ? ' · Gönüllü görevi' : ''}
            </T>
          </View>
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: colors.bg, borderRadius: radius.sm, padding: 10 }}>
        <Icon name="heart" size={16} color={colors.red} filled />
        <T w="semibold" size={13} color={colors.text} style={{ flex: 1, lineHeight: 18 }}>
          {task.impactText}
        </T>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
        <View style={{ flexDirection: 'row', columnGap: 14, rowGap: 4, flex: 1, flexWrap: 'wrap' }}>
          <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
            <Icon name="clock" size={15} color={colors.muted} strokeWidth={2} />
            <T w="semibold" size={13} color={colors.muted}>
              {formatDuration(task.minutes)}
            </T>
          </View>
          <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
            <Icon name={onSite ? 'pin' : 'laptop'} size={15} color={colors.muted} strokeWidth={2} />
            <T w="semibold" size={13} color={colors.muted}>
              {onSite ? `${task.city}${time && !time.recurring ? ` · ${relativeDay(time.start)} ${dateParts(time.start).time}` : ''}` : 'Uzaktan'}
            </T>
          </View>
          {task.capacity ? (
            <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
              <Icon name="users" size={15} color={colors.muted} strokeWidth={2} />
              <T w="semibold" size={13} color={colors.muted}>
                {task.capacity} kişi
              </T>
            </View>
          ) : null}
        </View>
        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="arrow" size={18} color={colors.white} strokeWidth={2.2} />
        </View>
      </View>
    </Pressable>
  );
}
