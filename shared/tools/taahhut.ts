/**
 * "Taahhüt bitince ne öderim?" aracı — saf hesap + sayfa metni.
 *
 * İstemci (client/src/pages/araclar/TaahhutBitince.tsx) ve sunucu
 * (server/seo/tools.ts) metni BURADAN okur; iki tarafta farklı metin olmaz.
 *
 * HUKUKİ İDDİA YOK: yalnız kullanıcının girdiği iki fiyatın farkı hesaplanır.
 * "Taahhüt bitince fiyat şuna döner" gibi genelleme YAZILMAZ; taahhütsüz
 * fiyatı kullanıcı kendi faturasından/taahhütnamesinden girer.
 *
 * Para yardımcıları (kuruş yuvarlama, tutar okuma/yazma) da bu dosyadadır ve
 * shared/tools/cayma.ts buradan alır — yuvarlama TEK yerde.
 */

// ── Para yardımcıları ───────────────────────────────────────────────────────

/** TL → tam sayı kuruş. Tüm ara hesap kuruşla yapılır (0,1 + 0,2 sorunu yok). */
export const kurus = (tl: number): number => Math.round(Number((tl * 100).toFixed(4)));

/** Tam sayı kuruş → TL (en çok 2 ondalık) */
export const kurustanTl = (k: number): number => Math.round(k) / 100;

/** TL tutarını 2 ondalığa yuvarlar */
export const yuvarla = (tl: number): number => kurustanTl(kurus(tl));

/** "1.234,50 ₺" */
export const tlYaz = (tl: number): string =>
  `${tl.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺`;

/**
 * Form alanındaki tutarı okur. Türkçe yazım esastır: "1.250,50" = 1250,5;
 * "1.250" = 1250 (nokta + tam 3 hane = binlik). "449.90" gibi noktalı ondalık
 * da kabul edilir. Boş ya da okunamayan metin → null.
 */
export function tutarOku(metin: string): number | null {
  let s = String(metin ?? "").replace(/[\s₺]|TL/gi, "");
  if (!s) return null;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Üst sınırlar: yazım hatasını (fazladan sıfır) yakalamak için */
export const AZAMI_AYLIK_TL = 1_000_000;
export const AZAMI_AY = 120;

export type Sonuc<T> = { ok: true; deger: T } | { ok: false; hatalar: string[] };

export const gecerliTutar = (n: unknown): n is number =>
  typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= AZAMI_AYLIK_TL;

// ── Hesap ───────────────────────────────────────────────────────────────────

export type TaahhutGirdi = {
  /** Şu an ödenen kampanyalı (taahhütlü) aylık fiyat, TL */
  kampanyaliAylik: number;
  /** Sözleşmede/faturada yazan taahhütsüz (tarife/liste) aylık fiyat, TL */
  taahhutsuzAylik: number;
  /** Taahhüdün bitmesine kalan ay (isteğe bağlı; 0 = bitti) */
  kalanAy?: number | null;
  /** Karşılaştırmak için başka bir teklifin aylık fiyatı (isteğe bağlı) */
  alternatifAylik?: number | null;
};

export type TaahhutSonuc = {
  /** taahhütsüz − kampanyalı (negatif olabilir: fiyat düşüyorsa) */
  aylikFark: number;
  /** Farkın kampanyalı fiyata oranı, % (kampanyalı 0 ise null) */
  artisYuzde: number | null;
  /** aylikFark × 12 */
  yillikEkMaliyet: number;
  /** taahhütsüz × 12 */
  yillikTaahhutsuzToplam: number;
  /** Taahhüt bitene kadar kampanyalı fiyatla ödenecek toplam (kalanAy verildiyse) */
  bitiseKadarOdenecek: number | null;
  /** Alternatif teklif verildiyse: taahhütsüz devam etmeye göre fark */
  alternatif: { aylikTasarruf: number; yillikTasarruf: number } | null;
};

/** Sabit dönem: "12 aylık ek maliyet" */
export const DONEM_AY = 12;

export function taahhutBitince(g: TaahhutGirdi): Sonuc<TaahhutSonuc> {
  const hatalar: string[] = [];
  if (!gecerliTutar(g.kampanyaliAylik)) hatalar.push("Kampanyalı aylık fiyat 0 ya da daha büyük bir tutar olmalı.");
  if (!gecerliTutar(g.taahhutsuzAylik)) hatalar.push("Taahhütsüz aylık fiyat 0 ya da daha büyük bir tutar olmalı.");

  const kalan = g.kalanAy ?? null;
  if (kalan !== null && !(Number.isInteger(kalan) && kalan >= 0 && kalan <= AZAMI_AY))
    hatalar.push(`Kalan ay 0 ile ${AZAMI_AY} arasında tam sayı olmalı.`);

  const alt = g.alternatifAylik ?? null;
  if (alt !== null && !gecerliTutar(alt)) hatalar.push("Diğer teklifin aylık fiyatı 0 ya da daha büyük bir tutar olmalı.");

  if (hatalar.length) return { ok: false, hatalar };

  const k = kurus(g.kampanyaliAylik);
  const t = kurus(g.taahhutsuzAylik);
  const fark = t - k;

  return {
    ok: true,
    deger: {
      aylikFark: kurustanTl(fark),
      artisYuzde: k > 0 ? Math.round((fark / k) * 1000) / 10 : null,
      yillikEkMaliyet: kurustanTl(fark * DONEM_AY),
      yillikTaahhutsuzToplam: kurustanTl(t * DONEM_AY),
      bitiseKadarOdenecek: kalan === null ? null : kurustanTl(k * kalan),
      alternatif:
        alt === null
          ? null
          : {
              aylikTasarruf: kurustanTl(t - kurus(alt)),
              yillikTasarruf: kurustanTl((t - kurus(alt)) * DONEM_AY),
            },
    },
  };
}

// ── Sayfa metni (istemci + SSR ortak) ───────────────────────────────────────

/** Bu araç yayında mı? Saf aritmetik; hukuki iddia içermez. */
export const TAAHHUT_YAYINDA = true;

/** Elle tutulan içerik tarihi (sitemap lastmod) */
export const ARAC_ICERIK_TARIHI = "2026-12-05";

export const ARAC_UYARI =
  "Bu hesaplama bilgilendirme amaçlıdır; kesin tutar için operatörünüzün fatura/taahhütname bilgisi esastır.";

export type AracSss = { q: string; a: string };
export type AracBaglanti = { href: string; metin: string; aciklama: string };

export const TAAHHUT_SAYFA = {
  path: "/taahhut-bitince-ne-oderim",
  tool: "taahhut-bitince",
  title: "Taahhüt Bitince Ne Öderim? Fatura Farkı Hesaplama",
  description:
    "Taahhüdünüz bitince faturanız ne kadar artar? Kampanyalı ve taahhütsüz fiyatı girin; aylık farkı ve 12 aylık ek maliyeti anında görün.",
  h1: "Taahhüt Bitince Ne Öderim?",
  giris:
    "Ev interneti ve mobil tarifelerde kampanyalı fiyat çoğunlukla taahhüt süresiyle sınırlıdır. " +
    "Taahhüt bittiğinde ödeyeceğiniz tutar, sözleşmenizde ya da faturanızda yazan taahhütsüz fiyata göre değişebilir. " +
    "Bu araç, kendi girdiğiniz iki fiyat arasındaki farkı ve bunun 12 aylık karşılığını hesaplar.",
  gizlilik: "Girdiğiniz rakamlar yalnız tarayıcınızda hesaplanır; sunucuya gönderilmez ve saklanmaz.",
  formulBaslik: "Nasıl hesaplanır?",
  formul: [
    "Aylık fark = taahhütsüz aylık fiyat − kampanyalı aylık fiyat.",
    "12 aylık ek maliyet = aylık fark × 12.",
    "Artış oranı = aylık fark ÷ kampanyalı aylık fiyat.",
    "Başka bir teklif girerseniz: 12 aylık tasarruf = (taahhütsüz aylık fiyat − teklifin aylık fiyatı) × 12.",
  ],
  nereden:
    "Taahhütsüz fiyatı nereden bulurum? Taahhütnamenizde, abonelik sözleşmenizde ya da faturanızda " +
    "\"taahhütsüz fiyat\", \"tarife ücreti\" veya \"indirimsiz fiyat\" olarak yazar; bulamazsanız operatörünüzün " +
    "müşteri hizmetlerinden yazılı olarak isteyebilirsiniz. Bu sayfa herhangi bir operatörün fiyatını varsaymaz.",
  secenekBaslik: "Taahhüt bitince ne yapabilirim?",
  secenekler: [
    {
      href: "/paket-karsilastir",
      metin: "Yeniden taahhüt vermeden önce paketleri karşılaştırın",
      aciklama:
        "Mevcut operatörünüzün yeni taahhüt teklifini diğer operatörlerin güncel paketleriyle yan yana görün.",
    },
    {
      href: "/internet/en-ucuz",
      metin: "Operatör değiştirmeyi düşünüyorsanız en uygun fiyatlı paketlere bakın",
      aciklama: "Fiyat farkı büyükse başka bir operatörün teklifi daha uygun olabilir; altyapı uygunluğunu adresinizde sorgulayın.",
    },
    {
      href: "/internet/taahhutsuz",
      metin: "Taahhütsüz devam etmek istiyorsanız taahhütsüz paketleri inceleyin",
      aciklama: "Taahhüt vermek istemiyorsanız, baştan taahhütsüz satılan paketlerin fiyatlarıyla karşılaştırın.",
    },
  ] satisfies AracBaglanti[],
  sss: [
    {
      q: "Taahhüt bitince faturam kendiliğinden artar mı?",
      a: "Bu, sözleşmenize bağlıdır. Taahhüt sonrası uygulanacak fiyat taahhütnamenizde ya da faturanızda yazar; bu araç o fiyatı sizin girdiğiniz şekliyle kullanır ve herhangi bir operatör için varsayım yapmaz.",
    },
    {
      q: "Taahhütsüz fiyatı nereden öğrenirim?",
      a: "Taahhütnamenizde, abonelik sözleşmenizde ya da faturanızda taahhütsüz fiyat, tarife ücreti veya indirimsiz fiyat olarak yer alır. Bulamazsanız operatörünüzden yazılı olarak isteyebilirsiniz.",
    },
    {
      q: "12 aylık ek maliyet nasıl hesaplanıyor?",
      a: "Taahhütsüz aylık fiyattan kampanyalı aylık fiyat çıkarılır ve sonuç 12 ile çarpılır. Fiyatların 12 ay boyunca değişmediği varsayılır; zam ya da tarife değişikliği hesaba katılmaz.",
    },
    {
      q: "Girdiğim rakamlar kaydediliyor mu?",
      a: "Hayır. Hesaplama tarayıcınızda yapılır; girdiğiniz rakamlar sunucuya gönderilmez ve saklanmaz.",
    },
  ] satisfies AracSss[],
} as const;

/**
 * /internet/taahhutsuz açılış sayfasındaki tek cümlelik araç bağlantısı.
 * Sunucu (content.ts landingContent) ve istemci (Landing.tsx) AYNI sabiti basar.
 * Yalnız TAAHHUT_YAYINDA açıkken gösterilir.
 */
export const TAAHHUT_LANDING_LINK = {
  landingPath: "/internet/taahhutsuz",
  once: "Taahhüdünüz bitmek üzereyse, taahhüt sonrası faturanızı ",
  metin: "taahhüt bitince ne öderim hesaplama",
  sonra: " aracıyla görebilirsiniz.",
} as const;
