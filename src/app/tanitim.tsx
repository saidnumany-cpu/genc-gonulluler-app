import { useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIntro } from '@/lib/intro';
import { Icon, type IconName } from '@/components/Icon';
import { Button, HexBadge, Ring, T } from '@/components/ui';
import { radius, useColors } from '@/theme';
import { BrandMark } from '@/components/BrandMark';

function Bubble({ label, icon, style }: { label: string; icon: IconName; style: object }) {
  const colors = useColors();
  return (
    <View
      style={[
        {
          position: 'absolute',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          paddingHorizontal: 12,
          paddingVertical: 8,
          borderRadius: radius.pill,
          backgroundColor: colors.card,
          borderWidth: 1,
          borderColor: colors.border,
          boxShadow: `0 6px 18px ${colors.shadow}`,
        },
        style,
      ]}
    >
      <Icon name={icon} size={14} color={colors.red} strokeWidth={2.2} />
      <T w="bold" size={12}>
        {label}
      </T>
    </View>
  );
}

function SkillsArt() {
  const colors = useColors();
  return (
    <View style={{ width: 290, height: 250, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: 150, height: 150, borderRadius: 75, backgroundColor: colors.redSoft, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="heart" size={44} color="#FFFFFF" filled />
        </View>
      </View>
      <Bubble label="Tasarım" icon="pen" style={{ top: 10, left: 6 }} />
      <Bubble label="Kodlama" icon="code" style={{ top: 26, right: 0 }} />
      <Bubble label="Fotoğraf" icon="camera" style={{ bottom: 40, left: 0 }} />
      <Bubble label="İşaret dili" icon="globe" style={{ bottom: 8, right: 20 }} />
      <Bubble label="Saha" icon="pin" style={{ top: 112, right: -10 }} />
    </View>
  );
}

function TaskArt() {
  const colors = useColors();
  return (
    <View style={{ width: 290, height: 250, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: 250,
          backgroundColor: colors.card,
          borderRadius: 22,
          borderWidth: 1,
          borderColor: colors.border,
          padding: 16,
          gap: 10,
          transform: [{ rotate: '-4deg' }],
          boxShadow: `0 16px 40px ${colors.shadow}`,
        }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <View style={{ backgroundColor: colors.redSoft, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 }}>
            <T w="bold" size={11} color={colors.redDark}>
              Tasarım
            </T>
          </View>
          <Icon name="bookmark" size={18} color={colors.red} filled />
        </View>
        <T w="extrabold" size={15} style={{ lineHeight: 20 }}>
          Barınak için sahiplendirme afişi tasarla
        </T>
        <View style={{ flexDirection: 'row', gap: 8, backgroundColor: colors.bg, borderRadius: 10, padding: 8 }}>
          <Icon name="heart" size={14} color={colors.red} filled />
          <T w="semibold" size={12} color={colors.text}>
            25 hayvan yuva bulacak
          </T>
        </View>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <T w="semibold" size={12} color={colors.muted}>
            ⏱ 40 dk
          </T>
          <T w="semibold" size={12} color={colors.muted}>
            💻 Uzaktan
          </T>
        </View>
      </View>
      <View
        style={{
          position: 'absolute',
          right: 14,
          bottom: 22,
          width: 56,
          height: 56,
          borderRadius: 28,
          backgroundColor: colors.red,
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: `0 10px 24px ${colors.shadow}`,
        }}
      >
        <Icon name="check" size={26} color="#FFFFFF" strokeWidth={2.8} />
      </View>
    </View>
  );
}

function ImpactArt() {
  return (
    <View style={{ width: 290, height: 250, alignItems: 'center', justifyContent: 'center' }}>
      <Ring value="128" label={'dokunulan\nhayat'} progress={0.64} size={170} />
      <View style={{ position: 'absolute', left: 8, top: 18 }}>
        <HexBadge icon="star" tone="red" earned size={54} />
      </View>
      <View style={{ position: 'absolute', right: 10, top: 40 }}>
        <HexBadge icon="leaf" tone="ink" earned size={46} />
      </View>
      <View style={{ position: 'absolute', right: 34, bottom: 6 }}>
        <HexBadge icon="heart" tone="red" earned size={50} />
      </View>
    </View>
  );
}

const SLIDES: { art: ReactNode; title: string; text: string }[] = [
  {
    art: <SkillsArt />,
    title: 'Bildiğin her şey\nbirine iyi gelir.',
    text: 'Tasarım, kod, fotoğraf, dil ya da sahada iki el: yeteneklerini seç, sana uygun görevleri eşleştirelim.',
  },
  {
    art: <TaskArt />,
    title: '15 dakikadan\nbir güne.',
    text: 'Evden yapılan mikro görevler ve hafta sonu etkinlikleri. Kaydet, takvimine ekle, bitirince teslim et.',
  },
  {
    art: <ImpactArt />,
    title: 'Puan değil,\ninsan sayıyoruz.',
    text: 'Kurum onayladığında kaç kişiye ulaştığını görürsün. Rozet kazan, gönüllülük belgeni indir.',
  },
];

export default function Tanitim() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { finish } = useIntro();
  const [index, setIndex] = useState(0);
  const scroller = useRef<ScrollViewInstance>(null);
  const last = index === SLIDES.length - 1;

  const go = (i: number) => {
    setIndex(i);
    scroller.current?.scrollTo({ x: i * width, animated: true });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, height: 44 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center' }}>
            <BrandMark size={18} color="#FFFFFF" />
          </View>
          <T w="extrabold" size={14}>
            Genç Gönüllüler
          </T>
        </View>
        {!last ? (
          <Pressable onPress={finish} hitSlop={12} accessibilityRole="button">
            <T w="bold" size={14} color={colors.muted}>
              Atla
            </T>
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        ref={scroller}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        style={{ flex: 1 }}
      >
        {SLIDES.map((s, i) => (
          <View key={i} style={{ width, paddingHorizontal: 28, justifyContent: 'center', alignItems: 'center', gap: 28 }} accessible={index === i}>
            {s.art}
            <View style={{ gap: 12, maxWidth: 420, width: '100%' }}>
              <T w="extrabold" size={30} style={{ letterSpacing: -0.9, lineHeight: 36 }} accessibilityRole="header">
                {s.title}
              </T>
              <T size={16} color={colors.muted} style={{ lineHeight: 24 }}>
                {s.text}
              </T>
            </View>
          </View>
        ))}
      </ScrollView>

      <View style={{ paddingHorizontal: 24, gap: 18, width: '100%', maxWidth: 480, alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', gap: 6, justifyContent: 'center' }} accessibilityLabel={`${index + 1}. sayfa / ${SLIDES.length}`}>
          {SLIDES.map((_, i) => (
            <Pressable key={i} onPress={() => go(i)} hitSlop={6} accessibilityRole="button" accessibilityLabel={`${i + 1}. sayfa`}>
              <View style={{ width: i === index ? 24 : 8, height: 8, borderRadius: 4, backgroundColor: i === index ? colors.red : colors.borderStrong }} />
            </Pressable>
          ))}
        </View>
        <Button label={last ? 'Başlayalım' : 'Devam'} icon="arrow" onPress={() => (last ? finish() : go(index + 1))} />
      </View>
    </View>
  );
}
