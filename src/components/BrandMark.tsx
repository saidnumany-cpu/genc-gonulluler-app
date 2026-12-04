import Svg, { Circle, Path } from 'react-native-svg';

/**
 * Genç Gönüllüler amblemi ("ü"): iki nokta iki insanı, alttaki yay onları saran kolu anlatır.
 * Çizim 58 × 68,5 birimlik sıkı bir kutuya oturur; `size` amblemin yüksekliğidir.
 * Ölçüler ve kullanım kuralları kurumsal kimlik kılavuzundadır.
 */
export function BrandMark({ size = 24, color = '#D7192B', label }: { size?: number; color?: string; label?: string }) {
  return (
    <Svg
      width={(size * 58) / 68.5}
      height={size}
      viewBox="21 16.5 58 68.5"
      accessibilityLabel={label}
      accessible={Boolean(label)}
      importantForAccessibility={label ? 'yes' : 'no-hide-descendants'}
    >
      <Circle cx={34} cy={24} r={7.5} fill={color} />
      <Circle cx={66} cy={24} r={7.5} fill={color} />
      <Path d="M26 44V56A24 24 0 0 0 74 56V44" stroke={color} strokeWidth={10} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

/** Amblemin SVG metni; HTML'den üretilen belgeler (ör. PDF gönüllülük belgesi) için. */
export function brandMarkSvg(size: number, color = '#FFFFFF') {
  const w = ((size * 58) / 68.5).toFixed(1);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${size}" viewBox="21 16.5 58 68.5" aria-hidden="true"><circle cx="34" cy="24" r="7.5" fill="${color}"/><circle cx="66" cy="24" r="7.5" fill="${color}"/><path d="M26 44V56A24 24 0 0 0 74 56V44" stroke="${color}" stroke-width="10" stroke-linecap="round" fill="none"/></svg>`;
}
