import { Pressable, View } from 'react-native';
import { Tabs } from 'expo-router/js-tabs';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@/components/Icon';
import { Avatar, T } from '@/components/ui';
import { useAppData } from '@/lib/app-data';
import type { Palette } from '@/theme';
import { useAuth } from '@/lib/auth-context';
import { useLayout } from '@/lib/use-layout';
import { fonts, radius, useColors } from '@/theme';
import { BrandMark } from '@/components/BrandMark';

const ICONS: Record<string, IconName> = { index: 'home', gorevler: 'tasks', etki: 'heart', profil: 'user', onizleme: 'eye' };

const tab = (colors: Palette, title: string, icon: IconName) => ({
  title,
  tabBarIcon: ({ focused }: { focused: boolean }) => (
    <Icon name={icon} size={22} color={focused ? colors.red : colors.muted} filled={focused && icon !== 'tasks' && icon !== 'eye'} strokeWidth={focused ? 2.1 : 1.8} />
  ),
});

type SidebarProps = {
  state: { index: number; routes: { key: string; name: string }[] };
  descriptors: Record<string, { options: { title?: string } }>;
  navigateToTab: (routeKey: string) => void;
};

/** Web: bilgisayarda alt sekme çubuğu yerine soldaki gezinme menüsü. */
function Sidebar({ state, descriptors, navigateToTab }: SidebarProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const { unreadCount } = useAppData();
  return (
    <View
      accessibilityRole="navigation"
      style={{
        width: 248,
        backgroundColor: colors.card,
        borderRightWidth: 1,
        borderRightColor: colors.border,
        paddingTop: insets.top + 28,
        paddingBottom: 24,
        paddingHorizontal: 16,
        gap: 28,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 8 }}>
        <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' }}>
          <BrandMark size={22} color={colors.white} />
        </View>
        <T w="extrabold" size={16} style={{ lineHeight: 19 }}>
          Genç{'\n'}Gönüllüler
        </T>
      </View>

      <View style={{ gap: 4 }}>
        {state.routes.map((route, i) => {
          const focused = state.index === i;
          const icon = ICONS[route.name] ?? 'home';
          return (
            <Pressable
              key={route.key}
              accessibilityRole="link"
              accessibilityState={{ selected: focused }}
              onPress={() => navigateToTab(route.key)}
              style={(s) => {
                const hovered = (s as { hovered?: boolean }).hovered;
                return {
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  height: 46,
                  paddingHorizontal: 14,
                  borderRadius: radius.sm,
                  backgroundColor: focused ? colors.redSoft : hovered ? colors.bg : 'transparent',
                };
              }}
            >
              <Icon name={icon} size={20} color={focused ? colors.red : colors.muted} filled={focused && icon !== 'tasks' && icon !== 'eye'} strokeWidth={focused ? 2.1 : 1.8} />
              <T w={focused ? 'extrabold' : 'semibold'} size={15} color={focused ? colors.redDark : colors.text}>
                {descriptors[route.key]?.options.title ?? route.name}
              </T>
            </Pressable>
          );
        })}
      </View>

      <View style={{ gap: 4, marginTop: -12 }}>
        {(
          [
            ['/bildirimler', 'Bildirimler', 'bell', unreadCount],
            ['/kurumlar', 'Kurumlar', 'building', 0],
            ['/belge', 'Gönüllülük belgesi', 'award', 0],
          ] as const
        ).map(([href, label, icon, badge]) => (
          <Pressable
            key={href}
            accessibilityRole="link"
            onPress={() => router.push(href)}
            style={(s) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              height: 42,
              paddingHorizontal: 14,
              borderRadius: radius.sm,
              backgroundColor: (s as { hovered?: boolean }).hovered ? colors.bg : 'transparent',
            })}
          >
            <Icon name={icon} size={19} color={colors.muted} strokeWidth={1.9} />
            <T w="semibold" size={14} color={colors.text} style={{ flex: 1 }}>
              {label}
            </T>
            {badge ? (
              <View style={{ minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' }}>
                <T w="extrabold" size={11} color={colors.white}>
                  {badge > 9 ? '9+' : badge}
                </T>
              </View>
            ) : null}
          </Pressable>
        ))}
      </View>

      <View style={{ flex: 1 }} />

      {profile ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: radius.md, backgroundColor: colors.bg }}>
          <Avatar name={profile.name} size={36} photo={profile.photo} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <T w="bold" size={14} numberOfLines={1}>
              {profile.name}
            </T>
            <T size={12} color={colors.muted}>
              Gönüllü
            </T>
          </View>
        </View>
      ) : null}
    </View>
  );
}

export default function TabsLayout() {
  const colors = useColors();
  const { isDesktop } = useLayout();
  return (
    <Tabs
      tabBar={isDesktop ? (props) => <Sidebar {...(props as unknown as SidebarProps)} /> : undefined}
      screenOptions={{
        headerShown: false,
        tabBarPosition: isDesktop ? 'left' : 'bottom',
        tabBarActiveTintColor: colors.red,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontFamily: fonts.bold, fontSize: 11 },
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={tab(colors, 'Ana Sayfa', 'home')} />
      <Tabs.Screen name="gorevler" options={tab(colors, 'Görevler', 'tasks')} />
      <Tabs.Screen name="etki" options={tab(colors, 'Etkim', 'heart')} />
      <Tabs.Screen name="profil" options={tab(colors, 'Profil', 'user')} />
      <Tabs.Screen name="onizleme" options={tab(colors, 'Önizleme', 'eye')} />
    </Tabs>
  );
}
