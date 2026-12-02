import type { Cause } from './types';

/**
 * Kurum rehberi. Görevlerdeki kurum adıyla eşleşir; rehberde olmayan kurumlar
 * (örn. gönüllülerin açtığı görevler) için sayfa yalnızca görevlerden oluşturulur.
 * Kurum adları ve tanıtımlar temsilîdir; gerçek kurumlarla değiştirin.
 */
export interface Org {
  slug: string;
  name: string;
  type: 'Dernek' | 'Vakıf' | 'Kooperatif' | 'Topluluk' | 'Girişim' | 'Kulüp';
  city: string;
  cause: Cause;
  about: string;
  /** Gönüllüden beklediği şeyler, kısa maddeler. */
  needs: string[];
  /** Logo yerine kullanılan renk. */
  color: string;
}

export const ORGS: Org[] = [
  {
    slug: 'anadolu-kadin-uretici-kooperatifi',
    name: 'Anadolu Kadın Üretici Kooperatifi',
    type: 'Kooperatif',
    city: 'Kayseri',
    cause: 'Kadın emeği',
    about: 'Köylerde reçel, salça ve erişte üreten kadınların ürünlerini ortak bir markayla pazara taşıyan üretici kooperatifi.',
    needs: ['Ambalaj ve etiket tasarımı', 'Ürün fotoğrafı', 'Satış ve maliyet tabloları'],
    color: '#C2410C',
  },
  {
    slug: 'patiler-barinak-dernegi',
    name: 'Patiler Barınak Derneği',
    type: 'Dernek',
    city: 'İzmir',
    cause: 'Hayvan hakları',
    about: 'Sokak hayvanlarının tedavisi, kısırlaştırılması ve sahiplendirilmesi için çalışan gönüllü barınak derneği.',
    needs: ['Sahiplendirme ilanları', 'Kış kulübesi yapımı', 'Web sitesi bakımı'],
    color: '#B45309',
  },
  {
    slug: 'koy-okullari-kitap-agi',
    name: 'Köy Okulları Kitap Ağı',
    type: 'Girişim',
    city: 'Van',
    cause: 'Eğitim',
    about: 'Doğu Anadolu’daki köy okullarına kitaplık kuran, okuma etkinlikleri düzenleyen gönüllü ağ.',
    needs: ['Kampanya görselleri', 'Koli paketleme', 'Bağış metinleri'],
    color: '#1D4ED8',
  },
  {
    slug: 'genclik-egitim-vakfi',
    name: 'Gençlik Eğitim Vakfı',
    type: 'Vakıf',
    city: 'Ankara',
    cause: 'Eğitim',
    about: 'Dezavantajlı bölgelerdeki lise ve üniversite öğrencilerine burs, mentorluk ve etüt desteği veren vakıf.',
    needs: ['Online etüt', 'Kariyer sohbetleri', 'Duyuru metinleri'],
    color: '#4338CA',
  },
  {
    slug: 'mahalle-dayanisma-agi',
    name: 'Mahalle Dayanışma Ağı',
    type: 'Topluluk',
    city: 'Hatay',
    cause: 'Afet & dayanışma',
    about: 'Deprem sonrası kurulan, mahalle mahalle afet hazırlığı ve ihtiyaç dağıtımı yapan komşuluk ağı.',
    needs: ['Afet rehberi tasarımı', 'Çeviri', 'Dağıtım günleri'],
    color: '#B91C1C',
  },
  {
    slug: 'paylasan-sofra-gida-bankasi',
    name: 'Paylaşan Sofra Gıda Bankası',
    type: 'Dernek',
    city: 'İstanbul',
    cause: 'Yoksullukla mücadele',
    about: 'Market ve üreticilerden topladığı gıdayı ihtiyaç sahibi ailelere koli olarak ulaştıran gıda bankası.',
    needs: ['Koli hazırlama', 'Stok takibi', 'Bülten ve sosyal medya'],
    color: '#15803D',
  },
  {
    slug: 'yesil-mahalle-girisimi',
    name: 'Yeşil Mahalle Girişimi',
    type: 'Girişim',
    city: 'Bursa',
    cause: 'Çevre',
    about: 'Mahallelerde fidan dikimi, sahil temizliği ve sıfır atık atölyeleri düzenleyen gençlik girişimi.',
    needs: ['Etkinlik gönüllüleri', 'Tanıtım videoları', 'Altyazı'],
    color: '#047857',
  },
  {
    slug: 'gonul-bagi-yasli-destek-dernegi',
    name: 'Gönül Bağı Yaşlı Destek Derneği',
    type: 'Dernek',
    city: 'İstanbul',
    cause: 'Yaşlılar',
    about: 'Huzurevlerinde ve evlerinde yalnız yaşayan yaşlılara ziyaret, sohbet ve dijital beceri desteği sunan dernek.',
    needs: ['Sohbet ve oyun saatleri', 'Telefon kullanım atölyesi', 'Müzik dinletileri'],
    color: '#9D174D',
  },
  {
    slug: 'kapi-komsu-goc-dernegi',
    name: 'Kapı Komşu Göç Derneği',
    type: 'Dernek',
    city: 'Gaziantep',
    cause: 'Mülteci & göçmen',
    about: 'Göçmen ve mülteci ailelerin dil, eğitim ve haklara erişimi için toplum merkezinde çalışan dernek.',
    needs: ['Türkçe okuma saatleri', 'Arapça çeviri', 'Hukuki bilgi notları'],
    color: '#0E7490',
  },
  {
    slug: 'universite-saglik-toplulugu',
    name: 'Üniversite Sağlık Topluluğu',
    type: 'Topluluk',
    city: 'Ankara',
    cause: 'Sağlık',
    about: 'Tıp ve sağlık bilimleri öğrencilerinin kan bağışı kampanyaları ve ilk yardım eğitimleri düzenlediği öğrenci topluluğu.',
    needs: ['Kampanya karşılama', 'İlk yardım sunumları', 'Video kurgu'],
    color: '#BE123C',
  },
  {
    slug: 'gulumseyen-koridorlar-cocuk-dernegi',
    name: 'Gülümseyen Koridorlar Çocuk Derneği',
    type: 'Dernek',
    city: 'İstanbul',
    cause: 'Çocuklar & gençler',
    about: 'Uzun süre hastanede kalan çocuklar için oyun, masal ve sanat saatleri düzenleyen dernek.',
    needs: ['Oyun ve etkinlik', 'Masal okuma', 'Çizim atölyesi'],
    color: '#7C3AED',
  },
  {
    slug: 'sessiz-eller-isaret-dili-toplulugu',
    name: 'Sessiz Eller İşaret Dili Topluluğu',
    type: 'Topluluk',
    city: 'İzmir',
    cause: 'Engelli hakları',
    about: 'İşitme engelli çocuklar ve aileleri için işaret dilinde içerik üreten, farkındalık atölyeleri yapan topluluk.',
    needs: ['İşaret dili videoları', 'Altyazı', 'Görsel tasarım'],
    color: '#0F766E',
  },
  {
    slug: 'mavi-kanat-engelsiz-spor-kulubu',
    name: 'Mavi Kanat Engelsiz Spor Kulübü',
    type: 'Kulüp',
    city: 'İzmir',
    cause: 'Engelli hakları',
    about: 'Engelli gençlerin tekerlekli sandalye basketbolu ve yüzme ile spora katılımını destekleyen amatör kulüp.',
    needs: ['Yardımcı antrenörlük', 'Maç günü organizasyonu', 'Sosyal medya'],
    color: '#0369A1',
  },
];

export const orgSlug = (name: string) =>
  name
    .trim()
    .toLocaleLowerCase('tr-TR')
    .replace(/ç/g, 'c')
    .replace(/ğ/g, 'g')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ş/g, 's')
    .replace(/ü/g, 'u')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const orgBySlug = (slug: string) => ORGS.find((o) => o.slug === slug);
export const orgByName = (name: string) => ORGS.find((o) => o.slug === orgSlug(name));

export const orgInitials = (s: string) =>
  s
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toLocaleUpperCase('tr-TR'))
    .join('');

/** Rehberde olmayan kurumlar için addan türetilmiş sabit bir renk. */
export function orgColor(name: string) {
  const known = orgByName(name);
  if (known) return known.color;
  const pool = ['#475569', '#9333EA', '#0E7490', '#B45309', '#BE185D', '#4D7C0F'];
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return pool[h % pool.length];
}
