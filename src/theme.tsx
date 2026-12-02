import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Appearance, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const light = {
  red: '#D7192B',
  redDark: '#A3101E',
  redSoft: '#FDECEE',
  redTrack: '#F4E3E5',
  redOnDark: '#FF8A94',
  /** Kırmızı yumuşak zemin üstündeki koyu metin. */
  onSoft: '#4A0A12',
  ink: '#16161A',
  /** `ink` zemin üstündeki metin (koyu düğme, seçili çip). */
  onInk: '#FFFFFF',
  text: '#2A2B30',
  muted: '#5F6068',
  faint: '#8A8A90',
  bg: '#F7F6F5',
  card: '#FFFFFF',
  field: '#FFFFFF',
  segment: '#EDEBE8',
  border: '#ECEAE8',
  borderStrong: '#E2DFDC',
  divider: '#F1EFED',
  /** Koyu vurgu kartları (etki kartı vb.); karanlık modda da koyu kalır. */
  inverse: '#16161A',
  inverseBorder: '#16161A',
  onInverse: '#FFFFFF',
  inverseMuted: '#B9B9C0',
  dotOn: '#FF4D5E',
  dotOff: '#2E2E35',
  badgeOff: '#ECEAE8',
  success: '#1F7A3A',
  successSoft: '#E6F4EA',
  warn: '#9A5B00',
  warnSoft: '#FFF2DC',
  shadow: 'rgba(22,22,26,0.08)',
  white: '#FFFFFF',
};

export type Palette = typeof light;

const dark: Palette = {
  red: '#E5303F',
  redDark: '#FF8A94',
  redSoft: '#3A191E',
  redTrack: '#3A2428',
  redOnDark: '#FF8A94',
  onSoft: '#FFD9DD',
  ink: '#F4F3F2',
  onInk: '#121215',
  text: '#DAD9DE',
  muted: '#9E9EA7',
  faint: '#73737D',
  bg: '#0F0F12',
  card: '#19191E',
  field: '#1D1D23',
  segment: '#1D1D23',
  border: '#28282F',
  borderStrong: '#36363E',
  divider: '#222228',
  inverse: '#202027',
  inverseBorder: '#2E2E36',
  onInverse: '#FFFFFF',
  inverseMuted: '#A9A9B2',
  dotOn: '#FF5C6B',
  dotOff: '#34343C',
  badgeOff: '#26262D',
  success: '#5BCB86',
  successSoft: '#16291D',
  warn: '#F2B14A',
  warnSoft: '#2D2312',
  shadow: 'rgba(0,0,0,0.4)',
  white: '#FFFFFF',
};

export const palettes = { light, dark };

export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
};

export const radius = { sm: 12, md: 16, lg: 22, xl: 26, pill: 999 };

export type ThemePreference = 'system' | 'light' | 'dark';

interface ThemeState {
  colors: Palette;
  scheme: 'light' | 'dark';
  preference: ThemePreference;
  setPreference: (p: ThemePreference) => void;
}

const KEY = 'gg.theme';
/** Yerel sekme çubuğu, klavye ve sistem öğeleri de aynı görünüme geçsin (web'de yok). */
function applyNative(p: ThemePreference) {
  try {
    Appearance.setColorScheme?.(p === 'system' ? 'unspecified' : p);
  } catch {}
}

const ThemeCtx = createContext<ThemeState>({ colors: light, scheme: 'light', preference: 'system', setPreference: () => {} });

/** Açık / koyu görünüm. Varsayılan: telefonun ayarını izler; profilden değiştirilebilir. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [preference, setPref] = useState<ThemePreference>('system');

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => {
        if (v === 'light' || v === 'dark') {
          setPref(v);
          applyNative(v);
        }
      })
      .catch(() => {});
  }, []);

  const value = useMemo<ThemeState>(() => {
    const scheme = preference === 'system' ? (system === 'dark' ? 'dark' : 'light') : preference;
    return {
      colors: scheme === 'dark' ? dark : light,
      scheme,
      preference,
      setPreference: (p) => {
        setPref(p);
        AsyncStorage.setItem(KEY, p).catch(() => {});
        applyNative(p);
      },
    };
  }, [preference, system]);

  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}

export const useTheme = () => useContext(ThemeCtx);
export const useColors = () => useContext(ThemeCtx).colors;

/** İçindeki bileşenleri sabit bir görünümle çizer (örn. önizlemedeki telefon ekranları her zaman açık). */
export function StaticTheme({ scheme, children }: { scheme: 'light' | 'dark'; children: ReactNode }) {
  const parent = useContext(ThemeCtx);
  const value = useMemo<ThemeState>(() => ({ ...parent, scheme, colors: scheme === 'dark' ? dark : light }), [parent, scheme]);
  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}
