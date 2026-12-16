/**
 * Tek seferlik VERİ güncellemeleri — kaynaklı fiyat düzeltmeleri.
 *
 * Başlangıç verisi (seed-data.ts) yalnızca BOŞ tabloya yazılır; canlı
 * veritabanındaki eski fiyatları düzeltmez. Bu liste, doğrulanmış değerleri
 * açılışta (server/bootstrap.ts) bir kez uygular:
 *
 *  - Her kayıt `id` ile settings tablosuna işlenir → ikinci kez uygulanmaz.
 *  - GÜVENLİK: satırın şu anki fiyatı `expectPrice` değilse DOKUNULMAZ
 *    (admin elle düzeltmiş ya da tarama güncellemiş demektir); günlüğe yazılır.
 *  - Yalnızca KAYNAĞI olan değer yazılır (`source`). Doğrulanamayan kayıt
 *    tahmini fiyatla bırakılmaz: `set: { isActive: false }` ile yayından kalkar.
 *  - `replaces: true` → satır artık BAŞKA bir ürünü temsil ediyor (operatör
 *    eski paketi satıştan kaldırdı). "Fiyat arttı/düştü" rozeti ve üstü çizili
 *    eski fiyat gösterilmez; farklı ürünü kıyaslamak yanıltıcı olurdu.
 *
 * DOĞRULAMA TARİHİ ("Son kontrol" etiketi → last_verified_at):
 *  - `set` kaydında `verifiedAt: "YYYY-MM-DD"` verilirse o satırın doğrulama
 *    tarihi de yazılır (satır zaten güncelse de yazılır).
 *  - Fiyat DEĞİŞMEDİYSE toplu doğrulama kaydı eklenir (`verify`): eşleşen
 *    AKTİF satırların yalnız last_verified_at'i yazılır; fiyat, rozet ve
 *    updatedAt'e dokunulmaz (sitemap lastmod şişmez). Örnek:
 *      { id: "2026-12-07-dogrulama", verify: { table: "all" },
 *        verifiedAt: "2026-12-07", source: "resmi sayfalar — değişiklik yok" }
 *    O turda doğrulanaMAYAN satırlar `exclude` ile dışarıda bırakılır.
 *  - `set.campaignEndsAt: "YYYY-MM-DD"` → satırdaki fiyat kampanya fiyatıdır
 *    ve o gün (dahil) bitiyor; tarih geçince satır listelerden gizlenir
 *    (shared/campaign.ts). `null` tarihi temizler.
 *
 * 3 GÜNDE BİR güncelleme rutini bu dosyaya yeni `id`'li kayıtlar ekler.
 * `match` + `expectPrice` her zaman seed-data.ts'teki GÜNCEL değerlerle
 * yazılır; uygulanan düzeltme seed-data.ts'e de işlenir (yeni kurulum güncel
 * başlasın). Eski kayıtları silmeyin.
 */
export type PackageSet = Partial<{
  name: string;
  type: string;
  downloadSpeed: number;
  uploadSpeed: number | null;
  priceMonthly: number;
  priceNoCommitment: number | null;
  commitmentMonths: number;
  dataLimit: string;
  modemIncluded: boolean;
  features: string[];
  officialUrl: string;
  isActive: boolean;
  /** "YYYY-MM-DD" (bitiş günü dahil) ya da temizlemek için null */
  campaignEndsAt: string | null;
}>;

export type MobileSet = Partial<{
  name: string;
  gbLimit: number | null;
  minuteLimit: number | null;
  smsLimit: number | null;
  priceMonthly: number;
  isContract: boolean;
  features: string[];
  officialUrl: string;
  isActive: boolean;
  /** "YYYY-MM-DD" (bitiş günü dahil) ya da temizlemek için null */
  campaignEndsAt: string | null;
}>;

type Base = {
  id: string;
  /** Satır yalnızca bu fiyattaysa güncellenir */
  expectPrice: number;
  replaces?: boolean;
  /** Fiyatın resmi kaynakta doğrulandığı gün, "YYYY-MM-DD" (isteğe bağlı) */
  verifiedAt?: string;
  /** Kaynak ve doğrulama tarihi — kod incelemesi için */
  source: string;
};

export type SetUpdate =
  | (Base & {
      table: "packages";
      match: { operatorSlug: string; name: string };
      set: PackageSet;
    })
  | (Base & {
      table: "mobile";
      match: { operatorSlug: string; name: string };
      set: MobileSet;
    });

/**
 * Fiyat değiştirmeyen toplu "doğrulandı" kaydı: eşleşen AKTİF satırların
 * last_verified_at'ini `verifiedAt` gününe taşır (geriye almaz).
 */
export type VerifyUpdate = {
  id: string;
  verify: {
    table: "packages" | "mobile" | "all";
    /** Yalnız bu operatör; verilmezse tablodaki tüm aktif satırlar */
    operatorSlug?: string;
    /** O turda doğrulanamayan satırlar */
    exclude?: { operatorSlug: string; name: string }[];
  };
  /** "YYYY-MM-DD" */
  verifiedAt: string;
  source: string;
};

export type DataUpdate = SetUpdate | VerifyUpdate;

export const isVerifyUpdate = (u: DataUpdate): u is VerifyUpdate => "verify" in u;

const SO_ONLINE = "superonline.net 'Online'a Özel Fiber Hızları Kampanyası' (12 ay, modem dahil) — doğrulama 01.10.2026";
const SB_5G = "superonline.net 'Superbox 5G Evinde Kampanyası' (12 ay, Wi-Fi 7 modem) — doğrulama 01.10.2026";
const TT_12AY =
  "bireysel.turktelekom.com.tr 'Online'da 12 Ay Avantaj Kampanyası' (19.06–31.12.2026, 12 ay, modem dahil değil) — doğrulama 01.10.2026";
const TC_ULTRA = "turkcell.com.tr '5G Ultra Dijital' yeni müşteri/numara taşıma, 12 ay sabit fiyat, 1000 dk — doğrulama 01.10.2026";
const VF_ONLINE = "vodafone.com.tr '5G Online Plus' faturalı, 12 fatura dönemi, 1000 dk + 250 SMS — doğrulama 01.10.2026";
const UNVERIFIED =
  "01.10.2026: güncel fiyat resmi kaynaktan doğrulanamadı (çelişkili/eski kaynaklar) — tahmini fiyat yayınlamamak için yayından kaldırıldı";

export const DATA_UPDATES: DataUpdate[] = [
  // ── 01.10.2026 — ilk tur ────────────────────────────────────────────────
  {
    id: "2026-10-01-turknet-100",
    table: "packages",
    match: { operatorSlug: "turknet", name: "TurkNet 100 Mbps" },
    expectPrice: 609,
    set: {
      // Liste fiyatı 949,90 ₺; fiyat sütunu tam sayı olduğu için 950
      priceMonthly: 950,
      priceNoCommitment: 950,
      commitmentMonths: 0,
      uploadSpeed: 20,
      features: [
        "Taahhütsüz",
        "Liste fiyatı 949,90 ₺/ay",
        "Yeni aboneliğe ilk 3 ay 749,90 ₺ (kampanya 31.10.2026'ya kadar)",
      ],
      officialUrl: "https://www.turk.net/",
    },
    source:
      "TurkNet 19.06.2026 zammı (gzt.com, yenisafak.com, webtekno.com) + turk.net/hiz-isteyene-turknet-kampanyasi — doğrulama 01.10.2026",
  },
  {
    id: "2026-10-01-superonline-fiber-100",
    table: "packages",
    match: { operatorSlug: "superonline", name: "Fiber 100 Mbps" },
    expectPrice: 699,
    set: {
      priceMonthly: 950,
      priceNoCommitment: null,
      commitmentMonths: 12,
      uploadSpeed: null,
      features: ["Online'a özel kampanya", "Modem dahil", "Ücretsiz kurulum", "YouTube Premium"],
      officialUrl: "https://www.superonline.net/ev-interneti/100-mbps",
    },
    source: SO_ONLINE,
  },
  {
    id: "2026-10-01-superonline-fiber-250-to-1000",
    table: "packages",
    match: { operatorSlug: "superonline", name: "Fiber 250 Mbps" },
    expectPrice: 849,
    replaces: true,
    set: {
      name: "Fiber 1000 Mbps",
      downloadSpeed: 1000,
      uploadSpeed: null,
      priceMonthly: 950,
      priceNoCommitment: null,
      commitmentMonths: 12,
      features: ["Online'a özel kampanya", "Modem dahil", "Ücretsiz kurulum", "YouTube Premium"],
      officialUrl: "https://www.superonline.net/ev-interneti/1000-mbps",
    },
    source: SO_ONLINE + " (250 Mbps paketi artık satılmıyor)",
  },
  {
    id: "2026-10-01-superonline-fiber-500",
    table: "packages",
    match: { operatorSlug: "superonline", name: "Fiber 500 Mbps" },
    expectPrice: 1099,
    set: {
      priceMonthly: 950,
      // "Taahhütsüz Fiberde Süper Teklif — 500 Mbps'ye kadar 1050 TL/ay"
      priceNoCommitment: 1050,
      commitmentMonths: 12,
      uploadSpeed: null,
      features: ["Fiber Hızları Kampanyası", "Modem dahil", "Ücretsiz kurulum"],
      officialUrl: "https://www.superonline.net/ev-interneti/500-mbps-ye-kadar",
    },
    source: SO_ONLINE + " + superonline.net/ev-interneti/taahhutsuz (1050 TL/ay)",
  },
  {
    id: "2026-10-01-superbox-25-to-5g-250gb",
    table: "packages",
    match: { operatorSlug: "superonline", name: "Superbox 25 Mbps" },
    expectPrice: 549,
    replaces: true,
    set: {
      name: "Superbox 5G Evinde 250 GB",
      type: "kablosuz",
      downloadSpeed: 0, // 5G: sabit hız yok, kapsamaya bağlı (shared/format.ts)
      uploadSpeed: null,
      priceMonthly: 790,
      priceNoCommitment: null,
      commitmentMonths: 12,
      dataLimit: "250 GB",
      features: ["5G", "Wi-Fi 7 modem", "Kurulum gerektirmez"],
      officialUrl: "https://www.superonline.net/ev-interneti/superbox",
    },
    source: SB_5G + " (4.5G Superbox 25 Mbps satıştan kalktı)",
  },
  {
    id: "2026-10-01-superbox-50-to-5g-500gb",
    table: "packages",
    match: { operatorSlug: "superonline", name: "Superbox 50 Mbps" },
    expectPrice: 699,
    replaces: true,
    set: {
      name: "Superbox 5G Evinde 500 GB",
      type: "kablosuz",
      downloadSpeed: 0,
      uploadSpeed: null,
      priceMonthly: 900,
      priceNoCommitment: null,
      commitmentMonths: 12,
      dataLimit: "500 GB",
      features: ["5G", "Wi-Fi 7 modem", "Kurulum gerektirmez"],
      officialUrl: "https://www.superonline.net/ev-interneti/superbox",
    },
    source: SB_5G + " (4.5G Superbox 50 Mbps satıştan kalktı)",
  },
  {
    id: "2026-10-01-tt-fiber-100",
    table: "packages",
    match: { operatorSlug: "turk-telekom", name: "Fiber 100 Mbps" },
    expectPrice: 659,
    set: {
      priceMonthly: 1145,
      priceNoCommitment: null,
      commitmentMonths: 12,
      uploadSpeed: null,
      modemIncluded: false,
      features: ["Online'da 12 Ay Avantaj Kampanyası", "Ücretsiz kurulum", "Kampanya 31.12.2026'ya kadar"],
      officialUrl:
        "https://bireysel.turktelekom.com.tr/evde-internet/yeni-musteri-kampanyalari/onlineda-12-ay-avantaj-kampanyasi-100-mbps",
    },
    source: TT_12AY,
  },
  {
    id: "2026-10-01-tt-fiber-250-to-500",
    table: "packages",
    match: { operatorSlug: "turk-telekom", name: "Fiber 250 Mbps" },
    expectPrice: 819,
    replaces: true,
    set: {
      name: "Fiber 500 Mbps",
      downloadSpeed: 500,
      uploadSpeed: null,
      priceMonthly: 1000,
      priceNoCommitment: null,
      commitmentMonths: 12,
      modemIncluded: false,
      features: ["Online'da 12 Ay Avantaj Kampanyası", "Ücretsiz kurulum", "Kampanya 31.12.2026'ya kadar"],
      officialUrl:
        "https://bireysel.turktelekom.com.tr/evde-internet/yeni-musteri-kampanyalari/onlineda-12-ay-avantaj-kampanyasi-500-mbps",
    },
    source: TT_12AY + " (kampanyada 500 Mbps, 100 Mbps'ten ucuz listeleniyor)",
  },
  {
    id: "2026-10-01-vodafone-ev-100-off",
    table: "packages",
    match: { operatorSlug: "vodafone", name: "Vodafone Ev 100 Mbps" },
    expectPrice: 679,
    set: { isActive: false },
    source: UNVERIFIED + " (Vodafone Evde Fiber için 499 / 799 / 1.039 TL gibi çelişkili değerler)",
  },

  // ── 04.10.2026 — ikinci tur: yayından kaldırılanlar geri açıldı ─────────
  {
    id: "2026-10-04-vodafone-ev-to-fiber-200",
    table: "packages",
    match: { operatorSlug: "vodafone", name: "Vodafone Ev 100 Mbps" },
    // 01.10'da isActive:false yapıldı; fiyat sütunu eski değerde kaldı
    expectPrice: 679,
    replaces: true,
    set: {
      name: "Vodafone Fiber 200",
      type: "fiber",
      downloadSpeed: 200,
      uploadSpeed: null,
      priceMonthly: 889,
      priceNoCommitment: null,
      commitmentMonths: 12,
      dataLimit: "Limitsiz",
      modemIncluded: true,
      features: ["12 ay sabit fiyat", "Wi-Fi 6 modem dahil", "Ücretsiz kurulum", "Vodafone mobil müşterisine 120 ₺ indirim"],
      officialUrl: "https://www.vodafone.com.tr/net/fiber-internet",
      isActive: true,
    },
    source: "vodafone.com.tr/net/fiber-internet — Fiber 200, Wi-Fi 6 modem, 889 TL/ay, 12 ay sabit fiyat — doğrulama 04.10.2026",
  },

  // ── Mobil ────────────────────────────────────────────────────────────────
  ...(
    [
      ["Rahat 6 GB", 449, "5G Ultra Dijital 5 GB", 5, 400],
      ["Rahat 12 GB", 599, "5G Ultra Dijital 15 GB", 15, 500],
      ["Rahat 20 GB", 749, "5G Ultra Dijital 25 GB", 25, 600],
      ["Sınırsız S", 999, "5G Ultra Dijital 40 GB", 40, 720],
    ] as const
  ).map(
    ([old, oldPrice, name, gb, price]): DataUpdate => ({
      id: `2026-10-01-turkcell-${gb}gb`,
      table: "mobile",
      match: { operatorSlug: "turkcell", name: old },
      expectPrice: oldPrice,
      replaces: true,
      set: {
        name,
        gbLimit: gb,
        minuteLimit: 1000,
        priceMonthly: price,
        isContract: true,
        features: ["5G", "12 ay sabit fiyat", "Yeni hat / numara taşıma"],
        officialUrl: "https://www.turkcell.com.tr/turkcellli-olmak/paket-secimi",
      },
      source: TC_ULTRA,
    })
  ),
  ...(
    [
      ["Freedom M", 479, "5G Online Plus 20 GB", 20, 465],
      ["Freedom L", 649, "5G Online Plus 30 GB", 30, 565],
      ["Red XL", 1099, "5G Online Plus 50 GB", 50, 685],
    ] as const
  ).map(
    ([old, oldPrice, name, gb, price]): DataUpdate => ({
      id: `2026-10-01-vodafone-${gb}gb`,
      table: "mobile",
      match: { operatorSlug: "vodafone", name: old },
      expectPrice: oldPrice,
      replaces: true,
      set: {
        name,
        gbLimit: gb,
        minuteLimit: 1000,
        smsLimit: 250,
        priceMonthly: price,
        isContract: true,
        features: ["5G", "1000 dk + 250 SMS", "12 fatura dönemi", "Online'a özel"],
        officialUrl: "https://www.vodafone.com.tr/tarifeler/faturali-tarifeler",
      },
      source: VF_ONLINE,
    })
  ),
  ...(
    [
      ["Avantaj 8 GB", 429],
      ["Avantaj 15 GB", 569],
      ["Sınırsız Avantaj", 899],
    ] as const
  ).map(
    ([old, oldPrice]): DataUpdate => ({
      id: `2026-10-01-tt-mobil-off-${old.toLowerCase().replace(/\s+/g, "-")}`,
      table: "mobile",
      match: { operatorSlug: "turk-telekom", name: old },
      expectPrice: oldPrice,
      set: { isActive: false },
      source: UNVERIFIED + " (Türk Telekom mobil için 205–1.100 TL arası çelişkili değerler)",
    })
  ),
  ...(
    [
      ["Avantaj 8 GB", 429, "Yeni Dijital Lider 10 GB", 10, 365],
      ["Avantaj 15 GB", 569, "Yeni Dijital Lider 20 GB", 20, 465],
      ["Sınırsız Avantaj", 899, "Yeni Dijital Lider 40 GB", 40, 685],
    ] as const
  ).map(
    ([old, oldPrice, name, gb, price]): DataUpdate => ({
      id: `2026-10-04-tt-mobil-${gb}gb`,
      table: "mobile",
      match: { operatorSlug: "turk-telekom", name: old },
      // 01.10'da isActive:false yapıldı; fiyat sütunu eski değerde kaldı
      expectPrice: oldPrice,
      replaces: true,
      set: {
        name,
        gbLimit: gb,
        minuteLimit: 1000,
        smsLimit: 250,
        priceMonthly: price,
        isContract: true,
        features: ["12 ay taahhüt", "1000 dk + 250 SMS", "Online'a özel"],
        officialUrl: "https://bireysel.turktelekom.com.tr/mobil/yeni-musteri-tarife-ve-paketleri/faturali-tarifeler",
        isActive: true,
      },
      source:
        "bireysel.turktelekom.com.tr 'Yeni Dijital Lider' faturalı tarifeler (taahhütlü; 10 GB 365, 20 GB 465, 40 GB 685 TL) — doğrulama 04.10.2026",
    })
  ),
  // ── 10.10.2026 ─────────────────────────────────────────────────────────
  {
    id: "2026-10-10-superonline-500-taahhutsuz",
    table: "packages",
    match: { operatorSlug: "superonline", name: "Fiber 500 Mbps" },
    expectPrice: 950,
    // 12 aylık 950 TL kampanyasının süresi dolmuş görünüyor (sayfa tarihi 1 Mart
    // 2026); güncel ve doğrulanabilir teklif taahhütsüz paket — farklı koşul,
    // "fiyat arttı" rozeti gösterilmez.
    replaces: true,
    set: {
      priceMonthly: 1350,
      priceNoCommitment: 1350,
      commitmentMonths: 0,
      modemIncluded: true,
      features: ["Taahhütsüz", "500 Mbps'ye kadar", "Modem dahil"],
      officialUrl: "https://www.superonline.net/ev-interneti/taahhutsuz",
    },
    source:
      "superonline.net/ev-interneti/taahhutsuz — 'Taahhütsüz Fiberde Süper Teklif' 500 Mbps'ye kadar 1350 TL/ay, modem dahil — doğrulama 10.10.2026",
  },
  {
    id: "2026-10-10-tt-fiber-100-modem",
    table: "packages",
    match: { operatorSlug: "turk-telekom", name: "Fiber 100 Mbps" },
    expectPrice: 1145,
    set: {
      features: [
        "Online'da 12 Ay Avantaj Kampanyası",
        "Ücretsiz kurulum",
        "Kampanya 31.12.2026'ya kadar",
        "Modem ücrete dahil değil (fiberde 85 ₺/ay)",
      ],
    },
    source:
      "bireysel.turktelekom.com.tr Online'da 12 Ay Avantaj 100 Mbps — 1.145 TL/ay, fiber hatta modem 85 TL/ay — doğrulama 10.10.2026",
  },
  // ── 13.10.2026 ─────────────────────────────────────────────────────────
  {
    id: "2026-10-13-tt-fiber-500-off",
    table: "packages",
    match: { operatorSlug: "turk-telekom", name: "Fiber 500 Mbps" },
    expectPrice: 1000,
    set: { isActive: false },
    source:
      "13.10.2026: Türk Telekom'un kendi sayfaları çelişiyor — 'Online'da 12 Ay Avantaj 500 Mbps' sayfası 1.000 TL, " +
      "daha yeni (19.06.2026) 100 Mbps kampanya sayfasının paket tablosu 500 Mbps için 1.380 TL. Doğrulanana kadar yayından kaldırıldı.",
  },
  // ── 16.10.2026 ─────────────────────────────────────────────────────────
  {
    id: "2026-10-16-tt-fiber-500-on",
    table: "packages",
    match: { operatorSlug: "turk-telekom", name: "Fiber 500 Mbps" },
    expectPrice: 1000,
    set: {
      isActive: true,
      features: [
        "Online'da 12 Ay Avantaj Kampanyası",
        "Kampanya 31.12.2026'ya kadar",
        "Bağlantı ücreti fiyata dahil",
        "Modem ücrete dahil değil",
      ],
    },
    source:
      "bireysel.turktelekom.com.tr/evde-internet/yeni-musteri-kampanyalari/onlineda-12-ay-avantaj-kampanyasi-500-mbps — " +
      "Kampanya Fiyatı (1-12 Ay) 1.000 TL, 31.12.2026'ya kadar; 13.10'daki 1.380 TL tablo değeri kampanyasız liste fiyatı — doğrulama 16.10.2026",
  },
  {
    id: "2026-10-16-superonline-500-ucret-notu",
    table: "packages",
    match: { operatorSlug: "superonline", name: "Fiber 500 Mbps" },
    expectPrice: 1350,
    set: {
      features: [
        "Taahhütsüz",
        "500 Mbps'ye kadar",
        "Modem dahil",
        "Yeni abonelikte 12 ay boyunca aylık 150 ₺ kurulum/aktivasyon taksidi",
        "Teklif 01.01.2027'ye kadar",
      ],
    },
    source:
      "superonline.net/ev-interneti/fiber-internet/taahhutsuz-fiberde-super-teklif/500-mbps-ye-kadar — 1350 TL/ay, 01.01.2027'ye kadar; " +
      "yeni aktivasyonda kurulum+aktivasyon 12 ay taksitle aylık 150 TL — doğrulama 16.10.2026",
  },
  {
    id: "2026-10-16-turkcell-40gb-ad",
    table: "mobile",
    match: { operatorSlug: "turkcell", name: "5G Ultra Dijital 40 GB" },
    expectPrice: 720,
    // Ad değişti: yeni kurulumda eski adlı satır yoktur, uyarı basılmasın
    replaces: true,
    set: { name: "5G Dijital 40 GB", minuteLimit: 2000 },
    source:
      "turkcell.com.tr/turkcellli-olmak/paket-secimi — '5G Dijital 40 GB' 720 TL/ay, 2.000 dk (önceki ad ve dakika hatalıydı) — doğrulama 16.10.2026",
  },
  // ── 31.10.2026 ─────────────────────────────────────────────────────────
  {
    id: "2026-10-31-turknet-kampanya-bitti",
    table: "packages",
    match: { operatorSlug: "turknet", name: "TurkNet 100 Mbps" },
    expectPrice: 950,
    set: { features: ["Taahhütsüz", "Liste fiyatı 949,90 ₺/ay"] },
    source:
      "turk.net/hiz-isteyene-turknet-kampanyasi — 'ilk 3 ay 749,90 TL' kampanyası 01.09–31.10.2026 arası yeni aboneliklerde geçerliydi; " +
      "uzatma duyurusu yok, kampanya notu kaldırıldı. Liste fiyatı 949,90 TL değişmedi — doğrulama 31.10.2026",
  },
  // ── 05.12.2026 ─────────────────────────────────────────────────────────
  // Fiyat değişikliği yok. Operatör siteleri bulut ortamından açılamadı; değerler
  // resmi sayfaların arama motoru alıntılarından okundu (alan adı kısıtlı arama).
  // Kapsam dışı (doğrulanamadı, "henüz doğrulanmadı" kalır):
  //  - Superonline Fiber 1000 Mbps: resmi sayfalar çelişiyor (kampanya sayfaları
  //    950 TL, superonline.net/ev-interneti/1000-mbps "ilk 6 ay 1050 TL").
  //  - Türk Telekom Fiber 500 Mbps: kampanya sayfası 1.000 TL, yeni müşteri
  //    kampanya listesi aynı kampanya adıyla 1.450 TL; bitiş tarihi okunamadı.
  {
    id: "2026-12-05-dogrulama",
    verify: {
      table: "all",
      exclude: [
        { operatorSlug: "superonline", name: "Fiber 1000 Mbps" },
        { operatorSlug: "turk-telekom", name: "Fiber 500 Mbps" },
      ],
    },
    verifiedAt: "2026-12-05",
    source:
      "Resmi sayfaların arama alıntıları, 05.12.2026 — değişiklik yok. " +
      "superonline.net/ev-interneti/online-a-ozel + /fiber-internet/fiber-ile-hiz-soleni-kampanyasi/100-mbps (100 Mbps 950 TL, 01.01.2027'ye kadar); " +
      "superonline.net/ev-interneti/fiber-internet/taahhutsuz-fiberde-super-teklif/500-mbps-ye-kadar (1350 TL, 01.01.2027'ye kadar); " +
      "turkcell.com.tr/kampanyalar/ev-interneti-kampanyalari/superbox/superbox-5g-evinde-250-gb (575+215 = 790 TL) ve -500-gb (900 TL), Aralık 2026 sonuna kadar; " +
      "bireysel.turktelekom.com.tr/…/onlineda-12-ay-avantaj-kampanyasi-100-mbps (1.145 TL, 19.06–31.12.2026); " +
      "turk.net/tarifelerimiz (949,90 TL, taahhütsüz); vodafone.com.tr (Vodafone Fiber 200, 889 TL/ay, 12 ay sabit); " +
      "turkcell.com.tr/paket-ve-tarifeler/yeni-musteri-paketleri/5g-ultra-dijital-{5,15,25}-gb (400/500/600 TL) + /turkcellli-olmak/paket-secimi (5G Dijital 40 GB 720 TL); " +
      "vodafone.com.tr/tarifeler/faturali-tarifeler (5G Online Plus 20/30/50 GB: 465/565/685 TL); " +
      "bireysel.turktelekom.com.tr/…/faturali-tarifeler/yeni-dijital-lider-{10,20,40}gb (365/465/685 TL)",
  },
  // ── 07.12.2026 ─────────────────────────────────────────────────────────
  // Fiyat değişikliği yok. Operatör siteleri bulut ortamından yine açılamadı
  // (DNS engeli); değerler resmi sayfaların arama motoru alıntılarından okundu
  // (alan adı kısıtlı arama), sayfalar doğrudan görülmedi.
  // 16 satır doğrulandı, 2 satır kapsam dışı (doğrulanamadı):
  //  - Superonline Fiber 1000 Mbps: kampanya sayfası alıntısı
  //    (…/onlinea-ozel-fiber-hizlari-kampanyasi/1000-mbps) 950 TL/ay, 12 ay,
  //    01.01.2027'ye kadar; hız sayfasındaki "ilk 6 ay 1050 TL"nin TV+/HBO Max
  //    paketli ayrı kampanyaya ait olduğu yalnız arama özetine dayanıyor, sayfa
  //    görülmedi — temkinli kalındı.
  //  - Türk Telekom Fiber 500 Mbps: kampanya sayfası 1.000 TL (1-12 ay,
  //    08.01–31.12.2026), ancak yeni müşteri kampanya listesi alıntılarında aynı
  //    kampanya adıyla farklı tutarlar (880 / 935 / 1.095 / 1.145 / 1.590 TL)
  //    görünüyor; hangi karta ait oldukları okunamadı.
  {
    id: "2026-12-07-dogrulama",
    verify: {
      table: "all",
      exclude: [
        { operatorSlug: "superonline", name: "Fiber 1000 Mbps" },
        { operatorSlug: "turk-telekom", name: "Fiber 500 Mbps" },
      ],
    },
    verifiedAt: "2026-12-07",
    source:
      "Resmi sayfaların arama alıntıları, 07.12.2026 — değişiklik yok. " +
      "superonline.net/ev-interneti/fiber-internet/fiber-ile-hiz-soleni-kampanyasi/100-mbps (100 Mbps 950 TL, 01.01.2027'ye kadar); " +
      "superonline.net/ev-interneti/fiber-internet/taahhutsuz-fiberde-super-teklif/500-mbps-ye-kadar (1350 TL, 01.01.2027'ye kadar); " +
      "turkcell.com.tr/kampanyalar/ev-interneti-kampanyalari/superbox/superbox-5g-evinde-250-gb (790 TL) ve -500-gb (900 TL), 31.12.2026'ya kadar; " +
      "bireysel.turktelekom.com.tr/…/onlineda-12-ay-avantaj-kampanyasi-100-mbps (1.145 TL, 12 ay taahhüt); " +
      "turk.net/tarifelerimiz + /fiber-internet (Fiber 100 / Gigafiber 100: 949,90 TL, taahhütsüz); " +
      "vodafone.com.tr/net/fiber-internet + /net/ev-internet-paketi-fiyatlari (Vodafone Fiber 200, 889 TL/ay, 12 ay sabit); " +
      "turkcell.com.tr/paket-ve-tarifeler/yeni-musteri-paketleri/5g-ultra-dijital-{5,15,25}-gb (400/500/600 TL) + /turkcellli-olmak/paket-secimi (5G Dijital 40 GB 720 TL); " +
      "vodafone.com.tr/tarifeler/faturali-tarifeler (5G Online Plus 20/30/50 GB: 465/565/685 TL); " +
      "bireysel.turktelekom.com.tr/…/faturali-tarifeler/yeni-dijital-lider-{10,20,40}gb (365/465/685 TL)",
  },
  // ── 10.12.2026 ─────────────────────────────────────────────────────────
  // Fiyat değişikliği yok. Operatör siteleri bulut ortamından yine açılamadı
  // (DNS: superonline.net, turk.net, bireysel.turktelekom.com.tr çözülmüyor);
  // değerler resmi sayfaların arama motoru alıntılarından okundu (alan adı
  // kısıtlı arama), sayfalar doğrudan görülmedi.
  // 16 satır doğrulandı, 2 satır kapsam dışı (çelişki resmi sayfanın kendi
  // metninden netleşmedi):
  //  - Superonline Fiber 1000 Mbps: kampanya sayfaları (…/onlinea-ozel-fiber-
  //    hizlari-kampanyasi/1000-mbps ve …/fiberde-1000-mbps-mega-firsat-
  //    kampanyasi/1000-mbps) 950 TL/ay, 12 ay, 01.01.2027'ye kadar; ancak
  //    superonline.net/ev-interneti/1000-mbps alıntısında "İlk 6 ay 1050 TL/Ay"
  //    hâlâ geçiyor ve hangi pakete ait olduğu alıntıdan tek anlamlı okunamıyor.
  //  - Türk Telekom Fiber 500 Mbps: kampanya detay sayfası "12 ay taahhütlü
  //    olup, aylık 1.000 TL'dir"; yeni müşteri kampanya listesi alıntılarında
  //    aynı kampanya adıyla 880 TL (ve 935 / 1.145 TL) görünüyor.
  {
    id: "2026-12-10-dogrulama",
    verify: {
      table: "all",
      exclude: [
        { operatorSlug: "superonline", name: "Fiber 1000 Mbps" },
        { operatorSlug: "turk-telekom", name: "Fiber 500 Mbps" },
      ],
    },
    verifiedAt: "2026-12-10",
    source:
      "Resmi sayfaların arama alıntıları, 10.12.2026 — değişiklik yok. " +
      "superonline.net/ev-interneti/fiber-internet/fiber-ile-hiz-soleni-kampanyasi/100-mbps (100 Mbps 950 TL, 12 ay, 01.01.2027'ye kadar); " +
      "superonline.net/ev-interneti/fiber-internet/taahhutsuz-fiberde-super-teklif/500-mbps-ye-kadar (1350 TL, taahhütsüz, 01.01.2027'ye kadar); " +
      "turkcell.com.tr/kampanyalar/ev-interneti-kampanyalari/superbox/superbox-5g-evinde-250-gb (790 TL) ve -500-gb (900 TL), 31.12.2026'ya kadar; " +
      "bireysel.turktelekom.com.tr/…/onlineda-12-ay-avantaj-kampanyasi-100-mbps (1.145 TL, 12 ay taahhüt, 31.12.2026'ya kadar); " +
      "turk.net/evde-internet + /tarifelerimiz (Fiber 100 / Gigafiber 100: 949,90 TL, taahhütsüz); " +
      "vodafone.com.tr/net/ev-internet-paketi-fiyatlari + /net/fiber-internet (Vodafone Fiber 200, 889 TL/ay, 12 ay sabit); " +
      "turkcell.com.tr/paket-ve-tarifeler/yeni-musteri-paketleri/5g-ultra-dijital-{5,15,25}-gb (400/500/600 TL) + /turkcellli-olmak/paket-secimi (5G Dijital 40 GB 720 TL, 2000 dk); " +
      "vodafone.com.tr/tarifeler/faturali-tarifeler (5G Online Plus 20/30/50 GB: 465/565/685 TL); " +
      "bireysel.turktelekom.com.tr/…/faturali-tarifeler/yeni-dijital-lider-{10,20,40}gb (365/465/685 TL)",
  },
  // ── 13.12.2026 ─────────────────────────────────────────────────────────
  // Fiyat değişikliği yok. Operatör siteleri bulut ortamından yine açılamadı
  // (DNS: superonline.net, turk.net, bireysel.turktelekom.com.tr, vodafone.com.tr,
  // turkcell.com.tr çözülmüyor); değerler resmi sayfaların arama motoru
  // alıntılarından okundu (alan adı kısıtlı arama), sayfalar doğrudan görülmedi.
  // 16 satır doğrulandı, 2 satır kapsam dışı (çelişki resmi sayfanın kendi
  // metninden netleşmedi):
  //  - Superonline Fiber 1000 Mbps: kampanya sayfaları (…/12-ay ve …/fiberde-
  //    1000-mbps-mega-firsat-kampanyasi/1000-mbps) 950 TL/ay, 01.01.2027'ye
  //    kadar; "İlk 6 ay 1050 / sonraki 6 ay 1150 TL" alıntılarda TV+'lı
  //    kampanyalara bağlanıyor ama hangi hız kademesine ait olduğu sayfalar
  //    arasında çelişkili okunuyor (1000 Mbps kategori sayfasında "Evde TV+
  //    Keyfi - 100 Mbps" altında) — yalnız arama özeti, temkinli kalındı.
  //  - Türk Telekom Fiber 500 Mbps: kampanya detay sayfası "12 ay taahhütlü
  //    olup, aylık 1.000 TL'dir" (08.01–31.12.2026); aynı sayfanın alıntısında
  //    aynı paket için ayrıca "₺900,00" fiyat bloğu, başka sayfanın kenar
  //    listesinde aynı kampanya adıyla 1.450 TL görünüyor.
  // Not: vodafone.com.tr'de Fiber 200 için 939 TL de geçiyor; alıntıya göre bu
  // Wi-Fi 7 modemli ayrı kampanya ("Dijitale Özel Fiber 200 Wi-Fi 7 Fırsat"),
  // sitedeki Wi-Fi 6 modemli satır 889 TL.
  {
    id: "2026-12-13-dogrulama",
    verify: {
      table: "all",
      exclude: [
        { operatorSlug: "superonline", name: "Fiber 1000 Mbps" },
        { operatorSlug: "turk-telekom", name: "Fiber 500 Mbps" },
      ],
    },
    verifiedAt: "2026-12-13",
    source:
      "Resmi sayfaların arama alıntıları, 13.12.2026 — değişiklik yok. " +
      "superonline.net/ev-interneti/fiber-internet/fiber-ile-hiz-soleni-kampanyasi/100-mbps + /ev-interneti/12-ay (100 Mbps 950 TL, 12 ay, 01.01.2027'ye kadar); " +
      "superonline.net/ev-interneti/fiber-internet/taahhutsuz-fiberde-super-teklif/500-mbps-ye-kadar (1350 TL, taahhütsüz, 01.01.2027'ye kadar); " +
      "turkcell.com.tr/kampanyalar/ev-interneti-kampanyalari/superbox/superbox-5g-evinde-250-gb (790 TL) ve -500-gb (900 TL), 31.12.2026'ya kadar; " +
      "bireysel.turktelekom.com.tr/…/onlineda-12-ay-avantaj-kampanyasi-100-mbps (1.145 TL, 12 ay taahhüt); " +
      "turk.net/evde-internet + /tarifelerimiz (Fiber 100 / Gigafiber 100: 949,90 TL, taahhütsüz); " +
      "vodafone.com.tr/net/ev-internet-paketi-fiyatlari + /net/fiber-internet (Vodafone Fiber 200, Wi-Fi 6 modem, 889 TL/ay, 12 ay sabit); " +
      "turkcell.com.tr/paket-ve-tarifeler/yeni-musteri-paketleri/5g-ultra-dijital-{5,15,25}-gb (400/500/600 TL) + /turkcellli-olmak/paket-secimi (5G Dijital 40 GB 720 TL, 2000 dk); " +
      "vodafone.com.tr/tarifeler/faturali-tarifeler (5G Online Plus 20/30/50 GB: 465/565/685 TL); " +
      "bireysel.turktelekom.com.tr/…/faturali-tarifeler (Yeni Dijital Lider 10/20 GB: 365/465 TL) + /yeni-dijital-lider-40gb (685 TL)",
  },
  // ── 16.12.2026 ─────────────────────────────────────────────────────────
  // Fiyat değişikliği yok. Operatör siteleri bulut ortamından yine açılamadı
  // (oturumun ağ izin listesi: superonline.net, turk.net,
  // bireysel.turktelekom.com.tr, vodafone.com.tr, turkcell.com.tr reddediliyor);
  // değerler resmi sayfaların arama motoru alıntılarından okundu (alan adı
  // kısıtlı arama), sayfalar doğrudan görülmedi.
  // 16 satır doğrulandı, 2 satır kapsam dışı (çelişki resmi sayfanın kendi
  // metninden netleşmedi):
  //  - Superonline Fiber 1000 Mbps: kampanya sayfaları (…/onlinea-ozel-fiber-
  //    hizlari-kampanyasi/1000-mbps ve …/fiberde-1000-mbps-mega-firsat-
  //    kampanyasi/1000-mbps) 950 TL/ay, 12 ay, 01.01.2027'ye kadar. Bu turda
  //    "İlk 6 ay 1050 TL" yalnız localhost.superonline.net kopyasında (HBO Max'li
  //    kampanya) çıktı; ancak superonline.net/ev-interneti/1000-mbps alıntısında
  //    tarihsiz "Sonraki 12 ay 1200 TL/Ay" geçiyor, hangi karta ait olduğu
  //    okunamadı — yalnız arama özeti, temkinli kalındı.
  //  - Türk Telekom Fiber 500 Mbps: kampanya detay sayfası "12 ay taahhütlü
  //    olup, aylık 1.000 TL" (tabloda ₺1.000,00; 31.12.2026'ya kadar); aynı
  //    sayfanın alıntısında "₺900,00 500 Mbps" parçası, kampanya listesinde aynı
  //    kampanya adıyla 1.450 TL ve 935 TL ("Türk Telekom'a geçenlere 800 TL
  //    indirim") görünüyor.
  // Not: Türk Telekom kampanya listesindeki 1.235 TL, alıntıya göre 200 Mbps
  // paketine ait (100 Mbps 1.145 TL). Sitedeki kampanyaların çoğu 31.12.2026 /
  // 01.01.2027'de bitiyor — sonraki tur öncelikli.
  {
    id: "2026-12-16-dogrulama",
    verify: {
      table: "all",
      exclude: [
        { operatorSlug: "superonline", name: "Fiber 1000 Mbps" },
        { operatorSlug: "turk-telekom", name: "Fiber 500 Mbps" },
      ],
    },
    verifiedAt: "2026-12-16",
    source:
      "Resmi sayfaların arama alıntıları, 16.12.2026 — değişiklik yok. " +
      "superonline.net/ev-interneti/fiber-internet/onlinea-ozel-fiber-hizlari-kampanyasi/100-mbps + /ev-interneti/online-a-ozel (100 Mbps 950 TL, 12 ay, 01.01.2027'ye kadar); " +
      "superonline.net/ev-interneti/fiber-internet/taahhutsuz-fiberde-super-teklif/500-mbps-ye-kadar (1350 TL, taahhütsüz, 01.01.2027'ye kadar); " +
      "turkcell.com.tr/kampanyalar/ev-interneti-kampanyalari/superbox/superbox-5g-evinde-250-gb (790 TL) ve -500-gb (900 TL), 31.12.2026'ya kadar; " +
      "bireysel.turktelekom.com.tr/…/onlineda-12-ay-avantaj-kampanyasi-100-mbps (1.145 TL, 12 ay taahhüt, 19.06–31.12.2026); " +
      "turk.net/tarifelerimiz + /evde-internet (Fiber 100 / Gigafiber 100: 949,90 TL, taahhütsüz); " +
      "vodafone.com.tr/net/ev-internet-paketi-fiyatlari + /net/fiber-internet (Vodafone Fiber 200, Wi-Fi 6 modem, 889 TL/ay, 12 ay sabit); " +
      "turkcell.com.tr/turkcellli-olmak/paket-secimi (5G Ultra Dijital 5/15/25 GB: 400/500/600 TL; 5G Dijital 40 GB 720 TL, 2000 dk) + /paket-ve-tarifeler/yeni-musteri-paketleri/5g-ultra-dijital-15-gb (500 TL); " +
      "vodafone.com.tr/tarifeler/faturali-tarifeler (5G Online Plus 20/30/50 GB: 465/565/685 TL); " +
      "bireysel.turktelekom.com.tr/…/faturali-tarifeler/yeni-dijital-lider-{10,20,40}gb (365/465/685 TL)",
  },
];
