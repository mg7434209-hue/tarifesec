/**
 * Cayma bedeli hesaplama aracı — saf hesap + sayfa metni.
 *
 * YAYIN DURUMU: KAPALI (CAYMA_YAYINDA = false).
 * Çekirdek kural BİRİNCİL KAYNAKTAN DOĞRULANAMADI: 4 Ara 2026 oturumunda
 * mevzuat.gov.tr ve resmigazete.gov.tr ağ izin listesi dışındaydı. Kural
 * yalnız ikincil kaynaklara (hukuk bürosu yazıları, arama özeti) dayanıyor
 * ve madde numarası kaynaklar arasında ÇELİŞİYOR (m.12/5 mi, m.16 mı).
 * Ayrıntı ve açılış koşulları: docs/taslak/araclar-kaynaklar.md.
 *
 * Açmak için: KAYNAK.dogrulandi = true + KAYNAK.madde doldur + aşağıdaki
 * [DOĞRULA] notlarını resmî metinle karşılaştır + CAYMA_YAYINDA = true.
 * tests/araclar.test.ts, kaynak doğrulanmadan bayrağın açılmasını düşürür.
 */
import { kurus, kurustanTl, gecerliTutar, AZAMI_AY, type Sonuc, type AracSss } from "./taahhut";

export const CAYMA_YAYINDA: boolean = false;

/** Mevzuat künyesi — sayfadaki kaynak satırı buradan basılır */
export const KAYNAK: {
  ad: string;
  resmiGazete: string;
  madde: string | null;
  url: string;
  dogrulandi: boolean;
} = {
  ad: "Elektronik Haberleşme Sektörüne İlişkin Tüketici Hakları Yönetmeliği (BTK)",
  // RG tarih/sayısı iki ikincil kaynakta (aile.gov.tr mevzuat sayfası, arama
  // sonucundaki resmigazete.gov.tr adresi 20171028-11) aynı; birincil metin
  // açılamadı. [DOĞRULA]
  resmiGazete: "28/10/2017 tarihli ve 30224 sayılı Resmî Gazete",
  // [DOĞRULA] "Taahhütlü abonelikler" maddesinin numarası ve fıkrası. İkincil
  // kaynaklar çelişiyor; doğrulanana dek null kalır ve sayfa YAYINLANMAZ.
  madde: null,
  url: "https://www.resmigazete.gov.tr/eskiler/2017/10/20171028-11.htm",
  dogrulandi: false,
};

export type CaymaGirdi = {
  /** Toplam taahhüt süresi, ay */
  taahhutAy: number;
  /** Fesih tarihine kadar faturalanan ay sayısı */
  kullanilanAy: number;
  /** Taahhüt kapsamında ödenen kampanyalı aylık fiyat, TL */
  kampanyaliAylik: number;
  /** Taahhütsüz (indirimsiz/tarife) aylık fiyat, TL — indirim = fark */
  taahhutsuzAylik: number;
  /** Taahhüt kapsamında sağlanan cihaz/modem/kurulum vb. faydanın toplam bedeli, TL */
  cihazFayda?: number | null;
  /** Bu faydanın bugüne kadar aboneden tahsil edilen kısmı, TL */
  cihazTahsilEdilen?: number | null;
};

export type CaymaSonuc = {
  kalanAy: number;
  aylikIndirim: number;
  /** aylık indirim × kullanılan ay */
  indirimToplam: number;
  /** cihaz faydası − tahsil edilen */
  cihazKalan: number;
  /** (a) Bugüne kadar sağlanan indirim/cihaz/fayda bedellerinin tahsil edilmemiş kısmı */
  saglananFayda: number;
  /** (b) Kalan aylar için tahsil edilecek, henüz tahakkuk etmemiş bedel toplamı */
  kalanBedel: number;
  /** (c) min(a, b) */
  caymaBedeli: number;
  /** Hangi kol belirleyici oldu */
  belirleyen: "fayda" | "kalan" | "esit";
};

/**
 * KURAL [DOĞRULA — ikincil kaynak]: taahhüt süresi dolmadan fesihte aboneden
 * istenebilecek tutar, fesih tarihine kadar sağlanan indirim, cihaz veya
 * diğer faydaların bedellerinin tahsil edilmemiş kısmıyla sınırlıdır (a);
 * taahhüt sonuna kadar tahsil edilecek bedellerin henüz tahakkuk etmemiş
 * kısmının toplamı (b) bundan düşükse abone lehine olan (düşük) tutar alınır.
 *
 * (b)'nin kapsamı [DOĞRULA]: burada yalnız kalan ay × kampanyalı aylık fiyat
 * alınır. Kalan cihaz taksitlerinin (b)'ye girip girmediği resmî metinden
 * teyit edilmelidir; cihaz bedelinin tahsil edilmemiş kısmı (a)'dadır.
 *
 * Ödenmemiş geçmiş faturalar cayma bedeli DEĞİLDİR; hesaba girmez.
 */
export function caymaBedeli(g: CaymaGirdi): Sonuc<CaymaSonuc> {
  const hatalar: string[] = [];
  const tamAy = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n);

  if (!tamAy(g.taahhutAy) || g.taahhutAy < 1 || g.taahhutAy > AZAMI_AY)
    hatalar.push(`Taahhüt süresi 1 ile ${AZAMI_AY} ay arasında tam sayı olmalı.`);
  if (!tamAy(g.kullanilanAy) || g.kullanilanAy < 0)
    hatalar.push("Kullanılan ay 0 ya da daha büyük bir tam sayı olmalı.");
  else if (tamAy(g.taahhutAy) && g.kullanilanAy > g.taahhutAy)
    hatalar.push("Kullanılan ay taahhüt süresinden büyük olamaz.");

  if (!gecerliTutar(g.kampanyaliAylik)) hatalar.push("Kampanyalı aylık fiyat 0 ya da daha büyük bir tutar olmalı.");
  if (!gecerliTutar(g.taahhutsuzAylik)) hatalar.push("Taahhütsüz aylık fiyat 0 ya da daha büyük bir tutar olmalı.");
  else if (gecerliTutar(g.kampanyaliAylik) && g.taahhutsuzAylik < g.kampanyaliAylik)
    hatalar.push("Taahhütsüz aylık fiyat kampanyalı fiyattan düşük olamaz (indirim negatif çıkar).");

  const fayda = g.cihazFayda ?? 0;
  const tahsil = g.cihazTahsilEdilen ?? 0;
  if (!gecerliTutar(fayda)) hatalar.push("Cihaz/fayda bedeli 0 ya da daha büyük bir tutar olmalı.");
  if (!gecerliTutar(tahsil)) hatalar.push("Tahsil edilen cihaz/fayda tutarı 0 ya da daha büyük bir tutar olmalı.");
  else if (gecerliTutar(fayda) && tahsil > fayda)
    hatalar.push("Tahsil edilen tutar cihaz/fayda bedelinden büyük olamaz.");

  if (hatalar.length) return { ok: false, hatalar };

  const kalanAy = g.taahhutAy - g.kullanilanAy;
  const k = kurus(g.kampanyaliAylik);
  const aylikIndirim = kurus(g.taahhutsuzAylik) - k;
  const indirimToplam = aylikIndirim * g.kullanilanAy;
  const cihazKalan = kurus(fayda) - kurus(tahsil);
  const a = indirimToplam + cihazKalan;
  const b = k * kalanAy;
  const c = Math.min(a, b);

  return {
    ok: true,
    deger: {
      kalanAy,
      aylikIndirim: kurustanTl(aylikIndirim),
      indirimToplam: kurustanTl(indirimToplam),
      cihazKalan: kurustanTl(cihazKalan),
      saglananFayda: kurustanTl(a),
      kalanBedel: kurustanTl(b),
      caymaBedeli: kurustanTl(c),
      belirleyen: a === b ? "esit" : a < b ? "fayda" : "kalan",
    },
  };
}

// ── Sayfa metni (istemci + SSR ortak) ───────────────────────────────────────
// Metindeki hukuki cümleler [DOĞRULA] kapsamındadır; yayından önce resmî
// metinle karşılaştırılmalıdır. Operatöre özel tutar/oran YAZILMAZ.

export const CAYMA_SAYFA = {
  path: "/cayma-bedeli-hesaplama",
  tool: "cayma-bedeli",
  title: "Cayma Bedeli Hesaplama: Taahhüdü Bozarsam Ne Öderim?",
  description:
    "Ev interneti ya da mobil taahhüdünüzü erken bozarsanız ödeyeceğiniz cayma bedelini kendi sözleşme rakamlarınızla, adım adım hesaplayın.",
  h1: "Cayma Bedeli Hesaplama",
  giris:
    "Taahhütlü ev interneti ya da mobil aboneliğinizi süresi dolmadan sonlandırırsanız operatör sizden cayma bedeli isteyebilir. " +
    "Bu araç, kendi sözleşmenizdeki rakamlarla bu bedelin üst sınırını adım adım hesaplar.",
  gizlilik: "Girdiğiniz rakamlar yalnız tarayıcınızda hesaplanır; sunucuya gönderilmez ve saklanmaz.",
  formulBaslik: "Nasıl hesaplanır?",
  formul: [
    "(a) Bugüne kadar sağlanan fayda = (taahhütsüz aylık fiyat − kampanyalı aylık fiyat) × kullanılan ay + cihaz/modem/kurulum için sağlanan faydanın henüz tahsil edilmemiş kısmı.",
    "(b) Kalan ayların bedeli = kalan ay × kampanyalı aylık fiyat.",
    "(c) Cayma bedeli = (a) ile (b)'den düşük olan. Operatör bu ikisinden hangisi daha azsa onu isteyebilir.",
    "Ödenmemiş geçmiş faturalarınız cayma bedeli değildir; ayrıca tahsil edilir ve bu hesaba dahil edilmez.",
  ],
  sss: [
    {
      q: "Cayma bedeli nasıl hesaplanır?",
      a: "Fesih tarihine kadar size sağlanan indirim, cihaz ve benzeri faydaların tahsil edilmemiş kısmı toplanır; bu tutar, taahhüdün kalan ayları için ödeyecek olduğunuz bedelin toplamıyla karşılaştırılır. İkisinden düşük olan tutar istenebilir.",
    },
    {
      q: "Taahhüdün son aylarında cayma bedeli neden düşer?",
      a: "Çünkü kalan ayların bedeli azalır. Sağlanan indirim toplamı büyümüş olsa bile, kalan aylar için ödenecek tutar daha düşükse o tutar esas alınır.",
    },
    {
      q: "Cihaz ya da modem kampanyasıyla aldıysam ne olur?",
      a: "Taahhüt kapsamında verilen cihazın bedelinin henüz ödemediğiniz kısmı sağlanan faydaya eklenir. Cihaz bedelini ve bugüne kadar ödediğiniz kısmı taahhütnamenizden ya da faturanızdan girebilirsiniz.",
    },
    {
      q: "Hesaplanan tutar kesin mi?",
      a: "Hayır. Sonuç, girdiğiniz rakamlara dayanan bir üst sınır tahminidir. Kesin tutar için operatörünüzün fatura ve taahhütname bilgisi esastır; farklı bir tutar istenirse dökümünü yazılı olarak isteyebilirsiniz.",
    },
  ] satisfies AracSss[],
} as const;
