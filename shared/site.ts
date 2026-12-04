/**
 * Site kimlik ve iletişim bilgileri — TEK DOĞRU KAYNAK.
 *
 * KARAR: site ANONİM yayınlanır. Şirket unvanı, adres ve telefon hiçbir
 * sayfaya ve hiçbir yapılandırılmış veriye (JSON-LD) yazılmaz; tek iletişim
 * kanalı e-postadır. Buraya telefon/adres/unvan alanı EKLEMEYİN
 * (tests/seo.test.ts sayfa çıktılarında telefon desenini arar).
 */
export const SITE_INFO = {
  name: "tarifesec.net.tr",
  url: "https://www.tarifesec.net.tr",

  /** Tek iletişim kanalı — KVKK başvuruları da buraya gelir */
  email: "info@tarifesec.net.tr",

  /**
   * Kurumsal sayfaların (hakkımızda, iletişim) son içerik güncellemesi.
   * Elle tutulur: shared/about.ts ya da iletişim metni değişince ilerletin.
   */
  contentUpdatedAt: "2026-09-25",

  /** Yasal metinlerin (shared/legal.ts) son güncellenme tarihi */
  legalUpdatedAt: "2026-12-04",
} as const;

/**
 * Reklamını yaptığımız siteler — TEK DOĞRU KAYNAK (üst şerit ve footer).
 *
 * Bu bağlantılar ziyaretçiye YALNIZ "Reklam" etiketiyle gösterilir; sahiplik
 * bildiren ifade ("grup sitelerimiz" vb.) kullanılmaz. Her bağlantı
 * rel="sponsored noopener" ve UTM taşır (shared/partners.ts → withUtm).
 */
export const SISTER_SITES = [
  {
    id: "gespa",
    name: "GESPA Enerji",
    url: "https://www.gespaenerji.com",
    host: "www.gespaenerji.com",
    tagline: "Güneş enerjisi (GES) kurulumu ve solar ürünler",
  },
  {
    id: "goksoylar",
    name: "Göksoylar",
    url: "https://www.goksoylar.com.tr",
    host: "www.goksoylar.com.tr",
    tagline: "Güneş enerji sistemleri · Manavgat",
  },
] as const;

/** Üst şerit ve footer'daki reklam bağlantılarının rel değeri */
export const SISTER_REL = "sponsored noopener";
