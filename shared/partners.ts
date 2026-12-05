/**
 * İş ortağı siteleri ve reklam alanları — TEK DOĞRU KAYNAK.
 *
 * Hem sunucu (SSR içeriği, llms.txt) hem istemci buradan okur.
 * Yeni ortak eklemek için yalnızca bu listeye satır eklenir.
 *
 * SEO NOTU: ticari yönlendirme bağlantıları rel="sponsored" taşır (Google'ın
 * ücretli/ortaklık bağlantıları için istediği değer). Kendi sitelerimize giden
 * tanıtım bağlantıları da bu kapsamdadır; aksi hâlde bağlantı şeması sayılabilir.
 */
export type Partner = {
  id: string;
  name: string;
  url: string;
  /** Kısa tanıtım — kartlarda görünür */
  description: string;
  /** Düğme metni */
  cta: string;
  /** Marka rengi */
  color: string;
  /** Hangi bağlamda gösterilsin */
  contexts: PartnerContext[];
};

export type PartnerContext =
  | "internet"      // ev interneti / mobil sayfaları
  | "genel";        // her yerde

export const PARTNERS: Partner[] = [
  {
    id: "internetbasvuru",
    name: "internetbasvuru.com",
    url: "https://www.internetbasvuru.com",
    description:
      "Manavgat ve çevresinde ev interneti başvurusu: altyapı sorgusu ve kurulum için internetbasvuru.com.",
    cta: "Başvuruya git",
    color: "#0097a7",
    contexts: ["internet"],
  },
  {
    id: "gespaenerji",
    name: "GESPA Enerji",
    url: "https://www.gespaenerji.com",
    description:
      "Çatınıza güneş enerjisi santrali kurarak elektrik faturanızı düşürün. Anahtar teslim GES kurulumu ve ücretsiz keşif.",
    cta: "Güneş enerjisini keşfet",
    color: "#f59e0b",
    contexts: ["genel"],
  },
  {
    // Kardeş site; adres görevde verildiği biçimde (alan adı kökü).
    // contexts boş: eski byContext listelerine girmez, yalnız pickHouseAd seçer.
    id: "solaranaliz",
    name: "solaranaliz.tr",
    url: "https://solaranaliz.tr",
    description: "Güneş enerjisi yatırımını değerlendirmek isteyenler için analiz sitesi.",
    cta: "solaranaliz.tr'ye git",
    color: "#ea580c",
    contexts: [],
  },
  {
    // Tanıtım metni shared/site.ts SISTER_SITES'taki satıra sadık kalır;
    // sitenin ne sattığı hakkında orada yazandan fazlası İDDİA EDİLMEZ.
    id: "goksoylar",
    name: "Göksoylar",
    url: "https://www.goksoylar.com.tr",
    description: "Güneş enerji sistemleri · Manavgat.",
    cta: "Göksoylar'ı ziyaret et",
    color: "#15803d",
    contexts: [],
  },
];

export const byContext = (ctx: PartnerContext) =>
  PARTNERS.filter((p) => p.contexts.includes(ctx) || p.contexts.includes("genel"));

export const byId = (id: string) => PARTNERS.find((p) => p.id === id);

/** Dış bağlantılarda kullanılacak rel değeri */
export const PARTNER_REL = "sponsored noopener noreferrer";

/**
 * Reklam alanları.
 *
 * Şu an harici reklam ağı bağlı değil; alanlar iş ortağı kartlarıyla
 * doldurulur. AdSense vb. bağlanacaksa `network` alanı doldurulur ve
 * AdSlot bileşeni script'i o zaman yükler. Alan yükseklikleri SABİTTİR —
 * reklam geç yüklendiğinde sayfa zıplamaz (CLS = 0).
 */
export type AdPlacement = {
  id: string;
  /** Rezerve edilen alan (px) — CLS'i önler */
  height: { mobile: number; desktop: number };
  context: PartnerContext;
};

export const AD_PLACEMENTS: Record<string, AdPlacement> = {
  sonucAlti: { id: "sonuc-alti", height: { mobile: 280, desktop: 200 }, context: "internet" },
  yanPanel: { id: "yan-panel", height: { mobile: 280, desktop: 320 }, context: "genel" },
  icerikArasi: { id: "icerik-arasi", height: { mobile: 280, desktop: 200 }, context: "genel" },
};

/**
 * Reklam alanı adları (utm_content / data-ad-slot) — TEK KAYNAK.
 * Aynı konumdaki aynı reklam SSR'da ve istemcide AYNI adı kullanır; iki tarafta
 * farklı ad = farklı hedef URL (sunucu ↔ tarayıcı bağlantı farkı).
 *  - sonucAlti:   liste / açılış sayfalarında sonuçların altı
 *  - icerikArasi: ana sayfada içerik arası
 *  - icerikAlti:  detay, fiyat özeti, karşılaştırma, geçmiş ve araç sayfalarının sonu
 */
export const AD_SLOT = {
  sonucAlti: AD_PLACEMENTS.sonucAlti.id,
  icerikArasi: AD_PLACEMENTS.icerikArasi.id,
  icerikAlti: "icerik-alti",
} as const;

// ─── UTM ve bağlama göre TEK reklam seçimi ───────────────────────────────────

/**
 * Kendi sitelerimize giden bağlantıya UTM ekler (hedef sitenin analitiğinde
 * hangi sayfa/alanın trafik getirdiği görülsün).
 *   utm_source=tarifesec · utm_medium=house_ad · utm_campaign=<sayfa türü> ·
 *   utm_content=<alan>
 * Mevcut sorgu dizesi ve # parçası korunur; iki kez çağrılırsa sonuç aynıdır.
 */
export function withUtm(url: string, campaign: string, content: string): string {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return url;
  }
  u.searchParams.set("utm_source", "tarifesec");
  u.searchParams.set("utm_medium", "house_ad");
  u.searchParams.set("utm_campaign", campaign);
  u.searchParams.set("utm_content", content);
  return u.toString();
}

export type HouseAdPick = {
  id: string;
  name: string;
  tagline: string;
  cta: string;
  href: string;
};

/** Türkçe karakter ve büyük/küçük harf duyarsız karşılaştırma için sadeleştirir. */
export function foldTr(s: string): string {
  return s
    .replace(/[İI]/g, "i")
    .replace(/ı/g, "i")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

/**
 * Anahtar kelime → ortak eşlemesi. SIRA ÖNEMLİDİR: ilk eşleşen kazanır.
 *  - `on`: sözcük BAŞI eşleşmesi ("fatura" → "faturasi", "faturaniz")
 *  - `tam`: sözcüğün TAMAMI ("hat" → "hata" ile karışmasın)
 * Kelimeler foldTr() biçiminde (ASCII, küçük harf) yazılır.
 */
const KEYWORD_RULES: { partner: string; on: string[]; tam?: string[] }[] = [
  {
    partner: "internetbasvuru",
    on: ["superbox", "antalya", "manavgat", "yazlik", "altyapisiz", "kablosuz"],
  },
  {
    partner: "goksoylar",
    on: ["mobil", "telefon", "numara", "faturasiz", "faturali"],
    tam: ["hat", "hatti", "hatlar", "hatlari", "hatli", "5g", "gsm"],
  },
  { partner: "gespaenerji", on: ["elektrik", "gunes", "solar"], tam: ["ges"] },
  {
    partner: "solaranaliz",
    on: ["fatura", "tasarruf"],
    // "zam" sözcük başı aranırsa "zaman" ile karışır
    tam: ["zam", "zammi", "zamli", "zamlar", "zamlari"],
  },
];

/**
 * Anahtar kelime eşleşmezse sayfa türüne göre SABİT varsayılan.
 * Yeni sayfa türü eklemek = buraya satır; listede olmayan tür DEFAULT_PARTNER alır.
 */
export const PAGE_DEFAULTS: Record<string, string> = {
  anasayfa: "gespaenerji",
  "paket-liste": "internetbasvuru",
  "paket-detay": "internetbasvuru",
  // Yol ipucu ("/mobil-tarifeler/…") zaten goksoylar'a eşleşir; ipucu yoksa da aynı kalsın
  "tarife-detay": "goksoylar",
  landing: "internetbasvuru",
  "hiz-testi": "internetbasvuru",
  "mobil-liste": "goksoylar",
  blog: "solaranaliz",
  "blog-yazi": "solaranaliz",
  arac: "solaranaliz",
};
const DEFAULT_PARTNER = "gespaenerji";

function matchPartner(text: string): string | null {
  const words = foldTr(text).split(/[^a-z0-9]+/).filter(Boolean);
  if (!words.length) return null;
  for (const rule of KEYWORD_RULES) {
    const hit = words.some(
      (w) => rule.on.some((k) => w.startsWith(k)) || (rule.tam?.includes(w) ?? false)
    );
    if (hit) return rule.partner;
  }
  return null;
}

/**
 * Bağlama göre TEK reklam. Deterministiktir (rastgelelik, saat, tarayıcı
 * bilgisi yok): sunucu ve istemci aynı girdiyle aynı sonucu verir.
 * href UTM'lidir: utm_campaign = pageType, utm_content = slot.
 */
export function pickHouseAd(
  pageType: string,
  slot: string,
  hints?: { text?: string }
): HouseAdPick | null {
  const id =
    (hints?.text ? matchPartner(hints.text) : null) ?? PAGE_DEFAULTS[pageType] ?? DEFAULT_PARTNER;
  const p = byId(id);
  if (!p) return null;
  return {
    id: p.id,
    name: p.name,
    tagline: p.description,
    cta: p.cta,
    href: withUtm(p.url, pageType, slot),
  };
}
