import { Children, useState, type ReactNode } from 'react';
import { useLayout } from '@/lib/use-layout';
import {
  ActivityIndicator,
  Platform,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Polygon } from 'react-native-svg';
import { fonts, radius, useColors } from '@/theme';
import { orgColor, orgInitials } from '@/lib/orgs';
import { Glass } from './Glass';
import { Icon, type IconName } from './Icon';

type Weight = keyof typeof fonts;

export function T({
  w = 'regular',
  size = 14,
  color,
  style,
  ...rest
}: TextProps & { w?: Weight; size?: number; color?: string; style?: StyleProp<TextStyle> }) {
  const colors = useColors();
  return <Text {...rest} style={[{ fontFamily: fonts[w], fontSize: size, color: color ?? colors.ink }, style]} />;
}

/**
 * Sayfa kabı. Telefonda tek sütun (560px); bilgisayarda daha geniş ve ferah.
 * `wide`: liste/pano sayfaları (1120px). Varsayılan bilgisayar genişliği 760px (okuma/form sayfaları).
 */
export function Screen({
  children,
  padTop = true,
  wide,
  maxWidth,
  footer,
}: {
  children: ReactNode;
  padTop?: boolean;
  wide?: boolean;
  maxWidth?: number;
  /** Ekranın altına sabitlenen alan (örn. ana düğme). */
  footer?: ReactNode;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { isDesktop } = useLayout();
  const width = maxWidth ?? (isDesktop ? (wide ? 1120 : 760) : 560);
  // iOS'ta güvenli alanı (çentik + Liquid Glass sekme çubuğu) sistem ekler; böylece
  // içerik camın altından akar ama son öğe çubuğun arkasında kalmaz.
  const ios = Platform.OS === 'ios';
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        style={{ flex: 1 }}
        contentInsetAdjustmentBehavior={ios ? 'automatic' : undefined}
        contentContainerStyle={{
          paddingTop: padTop ? (ios ? 0 : insets.top) + (isDesktop ? 40 : 16) : 0,
          paddingBottom: isDesktop ? 56 : 32,
          paddingHorizontal: padTop ? (isDesktop ? 40 : 20) : 0,
          gap: isDesktop ? 24 : 20,
          width: '100%',
          maxWidth: width + (padTop && isDesktop ? 80 : padTop ? 40 : 0),
          alignSelf: 'center',
        }}
        showsVerticalScrollIndicator={isDesktop}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
      {footer ? (
        <View
          style={{
            paddingHorizontal: 20,
            paddingTop: 12,
            paddingBottom: insets.bottom + 14,
            borderTopWidth: 1,
            borderTopColor: colors.border,
            backgroundColor: colors.card,
          }}
        >
          <View style={{ width: '100%', maxWidth: width, alignSelf: 'center' }}>{footer}</View>
        </View>
      ) : null}
    </View>
  );
}

/** Kartları sütunlara dizer. Telefonda tek sütun; son satır boş hücrelerle hizalanır. */
export function Grid({ children, columns = 1, gap = 12 }: { children: ReactNode; columns?: number; gap?: number }) {
  const items = Children.toArray(children);
  if (columns <= 1) return <View style={{ gap }}>{items}</View>;
  const rows: ReactNode[][] = [];
  for (let i = 0; i < items.length; i += columns) rows.push(items.slice(i, i + columns));
  return (
    <View style={{ gap }}>
      {rows.map((row, r) => (
        <View key={r} style={{ flexDirection: 'row', gap, alignItems: 'stretch' }}>
          {Array.from({ length: columns }, (_, c) => (
            <View key={c} style={{ flex: 1, minWidth: 0 }}>
              {row[c] ?? null}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

export function Card({ children, style, dark }: { children: ReactNode; style?: StyleProp<ViewStyle>; dark?: boolean }) {
  const colors = useColors();
  return (
    <View
      style={[
        {
          backgroundColor: dark ? colors.inverse : colors.card,
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: dark ? colors.inverseBorder : colors.border,
          padding: 18,
          gap: 12,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  iconLeft,
  loading,
  disabled,
  size = 'lg',
  style,
}: {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'dark' | 'outline' | 'ghost' | 'soft';
  icon?: IconName;
  /** İkonu yazının soluna koyar. */
  iconLeft?: boolean;
  loading?: boolean;
  disabled?: boolean;
  size?: 'lg' | 'md' | 'sm';
  style?: StyleProp<ViewStyle>;
}) {
  const colors = useColors();
  const bg = { primary: colors.red, dark: colors.ink, outline: colors.card, ghost: 'transparent', soft: colors.redSoft }[variant];
  const fg = { primary: colors.white, dark: colors.onInk, outline: colors.ink, ghost: colors.ink, soft: colors.redDark }[variant];
  const h = { lg: 54, md: 46, sm: 38 }[size];
  const iconEl = icon ? <Icon name={icon} size={size === 'sm' ? 16 : 18} color={fg} strokeWidth={2.2} /> : null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        {
          height: h,
          borderRadius: radius.pill,
          backgroundColor: bg,
          borderWidth: variant === 'outline' ? 1 : 0,
          borderColor: colors.borderStrong,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          paddingHorizontal: size === 'lg' ? 20 : 14,
          opacity: disabled ? 0.45 : pressed ? 0.85 : 1,
          transform: pressed && !disabled ? [{ scale: 0.985 }] : undefined,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {iconLeft ? iconEl : null}
          <T w="extrabold" size={size === 'sm' ? 13 : size === 'md' ? 14 : 15} color={fg} numberOfLines={1}>
            {label}
          </T>
          {!iconLeft ? iconEl : null}
        </>
      )}
    </Pressable>
  );
}

/** Yuvarlak ikon düğmesi (geri, kaydet, bildirim…). `badge` sayı ya da nokta gösterir. */
export function IconButton({
  icon,
  label,
  onPress,
  filled,
  color,
  badge,
  tone = 'card',
  size = 44,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  filled?: boolean;
  color?: string;
  badge?: number;
  tone?: 'card' | 'glass';
  size?: number;
}) {
  const colors = useColors();
  const fg = color ?? (tone === 'glass' ? colors.white : colors.ink);
  const inner = (
    <>
      <Icon name={icon} size={size * 0.45} color={fg} filled={filled} strokeWidth={2.1} />
      {badge ? (
        <View
          style={{
            position: 'absolute',
            top: -2,
            right: -2,
            minWidth: 20,
            height: 20,
            paddingHorizontal: 5,
            borderRadius: 10,
            backgroundColor: colors.red,
            borderWidth: 2,
            borderColor: colors.bg,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <T w="extrabold" size={10} color={colors.white}>
            {badge > 9 ? '9+' : badge}
          </T>
        </View>
      ) : null}
    </>
  );
  const box = { width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' } as const;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={badge ? `${label}, ${badge} yeni` : label}
      hitSlop={6}
      style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}
    >
      {tone === 'glass' ? (
        <Glass variant="clear" colorScheme="dark" interactive fallbackColor="rgba(255,255,255,0.18)" style={box}>
          {inner}
        </Glass>
      ) : (
        <View style={[box, { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border }]}>{inner}</View>
      )}
    </Pressable>
  );
}

/** Alt sayfalardaki geri düğmesi; geçmiş yoksa verilen sayfaya döner. */
export function BackButton({ fallback = '/', tone }: { fallback?: '/' | '/gorevler' | '/profil' | '/etki'; tone?: 'card' | 'glass' }) {
  return (
    <IconButton
      icon="back"
      label="Geri"
      tone={tone}
      onPress={() => (router.canGoBack() ? router.back() : router.replace(fallback))}
    />
  );
}

export function Chip({
  label,
  active,
  onPress,
  dashed,
  icon,
  count,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  dashed?: boolean;
  icon?: IconName;
  count?: number;
}) {
  const colors = useColors();
  const fg = active ? (dashed ? colors.white : colors.onInk) : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => ({
        height: 40,
        paddingHorizontal: 15,
        borderRadius: radius.pill,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: active ? (dashed ? colors.red : colors.ink) : colors.card,
        borderWidth: 1,
        borderStyle: dashed && !active ? 'dashed' : 'solid',
        borderColor: active ? (dashed ? colors.red : colors.ink) : colors.borderStrong,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      {icon ? <Icon name={icon} size={15} color={fg} filled={active && icon === 'bookmark'} strokeWidth={2.1} /> : null}
      <T w="bold" size={13} color={fg}>
        {dashed ? (active ? '✓ ' : '+ ') : ''}
        {label}
      </T>
      {count !== undefined ? (
        <T w="bold" size={12} color={active ? fg : colors.muted} style={{ opacity: 0.8 }}>
          {count}
        </T>
      ) : null}
    </Pressable>
  );
}

/** Birkaç seçenek arasında geçiş (Bu ay / Tüm zamanlar gibi). */
export function Segmented<K extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly (readonly [K, string] | readonly [K, string, IconName])[];
  value: K;
  onChange: (k: K) => void;
}) {
  const colors = useColors();
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 4, backgroundColor: colors.segment, borderRadius: radius.pill, padding: 4 }}>
      {options.map(([id, label, icon]) => {
        const on = value === id;
        return (
          <Pressable
            key={id}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(id)}
            style={{
              flex: 1,
              height: 40,
              borderRadius: radius.pill,
              flexDirection: 'row',
              gap: 6,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: on ? colors.card : 'transparent',
              boxShadow: on ? `0 1px 3px ${colors.shadow}` : undefined,
            }}
          >
            {icon ? <Icon name={icon} size={15} color={on ? colors.ink : colors.muted} strokeWidth={2.1} filled={on && (icon === 'moon' || icon === 'sun')} /> : null}
            <T w="bold" size={14} color={on ? colors.ink : colors.muted}>
              {label}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Pill({
  label,
  tone = 'soft',
  icon,
}: {
  label: string;
  tone?: 'soft' | 'ink' | 'white' | 'glass' | 'warn' | 'success' | 'muted';
  icon?: IconName;
}) {
  const colors = useColors();
  const map = {
    soft: [colors.redSoft, colors.redDark],
    ink: [colors.ink, colors.onInk],
    white: [colors.white, '#A3101E'],
    glass: ['rgba(255,255,255,0.2)', colors.white],
    warn: [colors.warnSoft, colors.warn],
    success: [colors.successSoft, colors.success],
    muted: [colors.segment, colors.muted],
  } as const;
  const [bg, fg] = map[tone];
  const box = {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  } as const;
  const text = (
    <>
      {icon ? <Icon name={icon} size={12} color={fg} strokeWidth={2.3} /> : null}
      <T w="bold" size={12} color={fg}>
        {label}
      </T>
    </>
  );
  if (tone === 'glass') {
    return (
      <Glass variant="clear" colorScheme="dark" fallbackColor={bg} style={box}>
        {text}
      </Glass>
    );
  }
  return <View style={[box, { backgroundColor: bg }]}>{text}</View>;
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const colors = useColors();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <T w="extrabold" size={17} accessibilityRole="header">
        {title}
      </T>
      {action ? (
        <Pressable onPress={onAction} hitSlop={12} accessibilityRole="link">
          <T w="semibold" size={13} color={colors.muted}>
            {action} →
          </T>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Sayfa başlığı: küçük üst etiket + büyük başlık + isteğe bağlı açıklama. */
export function PageTitle({ kicker, title, sub }: { kicker?: string; title: string; sub?: string }) {
  const colors = useColors();
  const { isDesktop } = useLayout();
  return (
    <View style={{ gap: 4 }}>
      {kicker ? (
        <T w="semibold" size={13} color={colors.redDark}>
          {kicker}
        </T>
      ) : null}
      <T w="extrabold" size={isDesktop ? 34 : 26} style={{ letterSpacing: -0.8, lineHeight: isDesktop ? 40 : 32 }} accessibilityRole="header">
        {title}
      </T>
      {sub ? (
        <T size={14} color={colors.muted} style={{ marginTop: 4, lineHeight: 20, maxWidth: 620 }}>
          {sub}
        </T>
      ) : null}
    </View>
  );
}

export function Field({ label, hint, ...props }: TextInputProps & { label: string; hint?: string }) {
  const colors = useColors();
  const [hidden, setHidden] = useState(true);
  const [focused, setFocused] = useState(false);
  const secure = !!props.secureTextEntry;
  return (
    <View style={{ gap: 6 }}>
      <T w="semibold" size={13} color={colors.text}>
        {label}
      </T>
      <View>
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.faint}
          {...props}
          secureTextEntry={secure && hidden}
          onFocus={(e) => {
            setFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            props.onBlur?.(e);
          }}
          style={[
            {
              minHeight: 50,
              borderRadius: radius.md,
              borderWidth: 1,
              borderColor: focused ? colors.ink : colors.border,
              backgroundColor: colors.field,
              paddingHorizontal: 14,
              paddingRight: secure ? 48 : 14,
              paddingVertical: 12,
              fontFamily: fonts.medium,
              fontSize: 15,
              color: colors.ink,
            },
            Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null,
            props.style,
          ]}
        />
        {secure ? (
          <Pressable
            onPress={() => setHidden(!hidden)}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Şifreyi göster' : 'Şifreyi gizle'}
            hitSlop={8}
            style={{ position: 'absolute', right: 6, top: 0, bottom: 0, width: 40, alignItems: 'center', justifyContent: 'center' }}
          >
            <Icon name={hidden ? 'eye' : 'eyeOff'} size={19} color={colors.muted} strokeWidth={2} />
          </Pressable>
        ) : null}
      </View>
      {hint ? (
        <T size={12} color={colors.muted} style={{ lineHeight: 17 }}>
          {hint}
        </T>
      ) : null}
    </View>
  );
}

export function HexBadge({ icon, tone, earned, size = 58 }: { icon: IconName; tone: 'red' | 'ink'; earned: boolean; size?: number }) {
  const colors = useColors();
  const h = size * 1.1;
  const bg = earned ? (tone === 'red' ? colors.red : colors.inverse) : colors.badgeOff;
  const fg = earned ? colors.white : colors.faint;
  return (
    <View style={{ width: size, height: h, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={h} viewBox="0 0 100 110" style={StyleSheet.absoluteFill}>
        <Polygon
          points="50,0 100,27.5 100,82.5 50,110 0,82.5 0,27.5"
          fill={bg}
          stroke={earned && tone === 'ink' ? colors.inverseBorder : 'none'}
          strokeWidth={3}
        />
      </Svg>
      {/* Web'de mutlak konumlu SVG'nin üstünde kalsın. */}
      <View style={{ zIndex: 1 }}>
        <Icon name={icon} size={size * 0.4} color={fg} strokeWidth={2} />
      </View>
    </View>
  );
}

export function Ring({ value, label, progress, size = 120 }: { value: string; label: string; progress: number; size?: number }) {
  const colors = useColors();
  const r = 50;
  const c = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 120 120" style={StyleSheet.absoluteFill}>
        <Circle cx={60} cy={60} r={r} fill="none" stroke={colors.redTrack} strokeWidth={10} />
        <Circle
          cx={60}
          cy={60}
          r={r}
          fill="none"
          stroke={colors.red}
          strokeWidth={10}
          strokeLinecap="round"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={c * (1 - Math.max(0.02, Math.min(1, progress)))}
          transform="rotate(-90 60 60)"
        />
      </Svg>
      <T w="extrabold" size={24} style={{ letterSpacing: -0.6 }}>
        {value}
      </T>
      <T w="semibold" size={11} color={colors.muted} style={{ textAlign: 'center', lineHeight: 13 }}>
        {label}
      </T>
    </View>
  );
}

export function ProgressBar({ progress, color, track, height = 8 }: { progress: number; color?: string; track?: string; height?: number }) {
  const colors = useColors();
  const pct = Math.round(Math.max(0, Math.min(1, progress)) * 100);
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: pct }}
      style={{ height, borderRadius: height, backgroundColor: track ?? colors.redTrack, overflow: 'hidden' }}
    >
      <View style={{ height, borderRadius: height, width: `${Math.max(pct, 3)}%`, backgroundColor: color ?? colors.red }} />
    </View>
  );
}

export function Avatar({ name, size = 44, dark = true, photo }: { name: string; size?: number; dark?: boolean; photo?: string | null }) {
  const colors = useColors();
  if (photo) {
    return (
      <Image
        source={{ uri: photo }}
        accessibilityLabel={`${name} profil fotoğrafı`}
        style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.border }}
      />
    );
  }
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: dark ? colors.inverse : colors.white,
        borderWidth: dark ? 1 : 0,
        borderColor: colors.inverseBorder,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <T w="extrabold" size={size * 0.38} color={dark ? colors.white : '#D7192B'}>
        {(name.trim()[0] ?? '?').toLocaleUpperCase('tr-TR')}
      </T>
    </View>
  );
}

/** Kurum logosu yerine baş harfler (kurumun rengiyle). */
export function OrgLogo({ name, size = 40, onDark }: { name: string; size?: number; onDark?: boolean }) {
  const color = orgColor(name);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.3,
        backgroundColor: onDark ? '#FFFFFF' : color,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <T w="extrabold" size={size * 0.36} color={onDark ? color : '#FFFFFF'}>
        {orgInitials(name)}
      </T>
    </View>
  );
}

export function Empty({
  text,
  title,
  icon,
  action,
  onAction,
}: {
  text: string;
  title?: string;
  icon?: IconName;
  action?: string;
  onAction?: () => void;
}) {
  const colors = useColors();
  return (
    <View
      style={{
        paddingVertical: icon ? 28 : 20,
        paddingHorizontal: 20,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: colors.borderStrong,
        alignItems: 'center',
        gap: 10,
      }}
    >
      {icon ? (
        <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: colors.redSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={icon} size={24} color={colors.red} strokeWidth={2} />
        </View>
      ) : null}
      {title ? (
        <T w="extrabold" size={15} style={{ textAlign: 'center' }}>
          {title}
        </T>
      ) : null}
      <T size={14} color={colors.muted} style={{ textAlign: 'center', lineHeight: 20, maxWidth: 420 }}>
        {text}
      </T>
      {action && onAction ? <Button label={action} variant="outline" size="sm" onPress={onAction} style={{ marginTop: 4 }} /> : null}
    </View>
  );
}

/** Basit liste satırı (ayarlar, kısayollar). */
export function Row({
  icon,
  title,
  sub,
  onPress,
  right,
}: {
  icon: IconName;
  title: string;
  sub?: string;
  onPress?: () => void;
  right?: ReactNode;
}) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, opacity: pressed ? 0.7 : 1 })}
    >
      <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: colors.redSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={19} color={colors.red} strokeWidth={2} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <T w="bold" size={15}>
          {title}
        </T>
        {sub ? (
          <T size={12} color={colors.muted} style={{ lineHeight: 17 }}>
            {sub}
          </T>
        ) : null}
      </View>
      {right ?? (onPress ? <Icon name="chevron" size={18} color={colors.faint} strokeWidth={2.2} /> : null)}
    </Pressable>
  );
}

export function Squiggle() {
  const colors = useColors();
  return (
    <Svg width={64} height={8} viewBox="0 0 64 8">
      <Path d="M2 5c10-3 20-3 30 0s20 2 30-2" stroke={colors.red} strokeWidth={3} strokeLinecap="round" fill="none" />
    </Svg>
  );
}
