/**
 * Sayfa metinleri — TEK DOĞRU KAYNAK (H1, giriş, veriden hesaplanan özet).
 *
 * Sunucu gövdesi (server/seo/content.ts, render.ts) ve istemci sayfaları
 * (client/src/pages) AYNI sabiti / AYNI saf fonksiyonu kullanır; bot ile
 * kullanıcı farklı başlık ya da farklı giriş cümlesi görmez.
 *
 * KURAL: Operatör adı, bağlantı türü ("fiber", "faturasız"…) ve sayı SABİT
 * yazılmaz; yalnız veride bulunan değerler sayılır. Veri yokken cümle nötr
 * kalır ya da hiç üretilmez.
 */
import { tl, fullName, PRICES_PATH } from "./pages";
import { speedText } from "./format";
import { LANDINGS } from "./landings";
import { LEGAL_DOCS } from "./legal";
import { TAAHHUT_SAYFA, TAAHHUT_YAYINDA } from "./tools/taahhut";

export const SITE_NAME = "tarifesec.net.tr";

/**
 * Bağlantı açıklaması — TEK cümle (ana sayfa, SSS, hakkımızda, llms.txt).
 * Sitede iş ortaklığı/bayi bağlantısı YOKTUR: operatör bağlantısı operatörün
 * resmi sayfasıdır (officialUrl), kendi sitelerimize giden bağlantılar "Reklam"dır.
 */
export const LINKS_NOTE =
  "Operatör bağlantıları operatörün resmi sayfasına gider. Kendi sitelerimize giden bağlantılar 'Reklam' olarak işaretlidir ve sıralamayı etkilemez.";

/** API isteği başarısız olduğunda (ağ / 5xx) gösterilen bildirim — "bulunamadı" DEĞİL */
export const DATA_ERROR_TEXT = "Veriler şu an yüklenemiyor, lütfen biraz sonra yeniden deneyin.";

// ── Başlık soneki ────────────────────────────────────────────────────────────

const TITLE_MAX = 75;

/**
 * Sayfa başlığına site adını ekler. Sonekli hâl 75 karakteri aşıyorsa sonek
 * " | tarifesec" olarak kısalır; o da aşıyorsa sonek yazılmaz.
 */
export function titleWithSite(title: string): string {
  for (const tail of [` | ${SITE_NAME}`, " | tarifesec"]) {
    if ((title + tail).length <= TITLE_MAX) return title + tail;
  }
  return title;
}

// ── Küçük yardımcılar ────────────────────────────────────────────────────────

/** ["a","b","c"] → "a, b ve c" */
export function joinTr(items: string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} ve ${items[items.length - 1]}`;
}

const capFirst = (s: string) => (s ? s.charAt(0).toLocaleUpperCase("tr") + s.slice(1) : s);

const TYPE_ORDER = ["fiber", "kablosuz", "adsl"];
const TYPE_WORD: Record<string, string> = { fiber: "fiber", kablosuz: "kablosuz", adsl: "ADSL/VDSL" };

/** Veride bulunan bağlantı türleri, sabit sırada ("fiber", "kablosuz"…) */
export function packageTypes(pkgs: { type: string }[]): string[] {
  const seen = [...new Set(pkgs.map((p) => p.type).filter(Boolean))];
  return seen.sort((a, b) => {
    const ia = TYPE_ORDER.indexOf(a);
    const ib = TYPE_ORDER.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b);
  });
}

/**
 * İndekslenen sayfaların robots değeri — SSR (server/seo/render.ts) basar;
 * istemci 404'ten çıkarken bu değere döner (client/src/pages/NotFound.tsx).
 */
export const ROBOTS_INDEX = "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";

/** Veride bulunan operatörler (ilk görülme sırası) */
export function operatorsOf<T extends { operator: string; operatorSlug: string }>(rows: T[]): { slug: string; name: string }[] {
  const by = new Map<string, string>();
  for (const r of rows) if (!by.has(r.operatorSlug)) by.set(r.operatorSlug, r.operator);
  return [...by.entries()].map(([slug, name]) => ({ slug, name }));
}

// ── Özetler (eski server/seo/data.ts summarize / summarizeMobile) ───────────

type PkgLike = { operator: string; operatorSlug: string; name: string; type: string; priceMonthly: number; downloadSpeed: number };
type MobLike = { operator: string; operatorSlug: string; name: string; priceMonthly: number; isContract?: boolean | null };

export function summarize<T extends PkgLike>(pkgs: T[]) {
  if (!pkgs.length) return null;
  const prices = pkgs.map((p) => p.priceMonthly);
  const speeds = pkgs.map((p) => p.downloadSpeed);
  return {
    count: pkgs.length,
    minPrice: Math.min(...prices),
    maxPrice: Math.max(...prices),
    maxSpeed: Math.max(...speeds),
    operators: [...new Set(pkgs.map((p) => p.operator))],
    cheapest: pkgs.reduce((a, b) => (a.priceMonthly <= b.priceMonthly ? a : b)),
  };
}

export function summarizeMobile<T extends MobLike>(rows: T[]) {
  if (!rows.length) return null;
  const prices = rows.map((r) => r.priceMonthly);
  return {
    count: rows.length,
    minPrice: Math.min(...prices),
    maxPrice: Math.max(...prices),
    operators: [...new Set(rows.map((r) => r.operator))],
    cheapest: rows.reduce((a, b) => (a.priceMonthly <= b.priceMonthly ? a : b)),
  };
}

// ── Ana sayfa ────────────────────────────────────────────────────────────────

export const HOME = {
  /** H1 iki parça: istemci ikinci parçayı vurgulu yazar; metin aynıdır */
  h1a: "İnternet ve Mobil Tarifelerini",
  h1b: "Tek Yerde Karşılaştırın",
  intro:
    "tarifesec.net.tr, ev interneti paketlerini ve mobil hat tarifelerini bağımsız olarak karşılaştıran ücretsiz bir platformdur. " +
    `Sıralama ücret karşılığı değiştirilmez. ${LINKS_NOTE}`,
  /** Giriş bandı: rozet, iki düğme ve güven satırı — SSR aynı metinleri aynı sırada basar */
  badge: "Bağımsız Karşılaştırma Platformu",
  /** Operatör şeridinin erişilebilir adı (liste verideki operatörlerden) */
  operatorsLabel: "Listelenen operatörler",
  cta: [
    { href: "/paket-karsilastir", label: "Paketi Karşılaştır" },
    { href: "/mobil-tarifeler", label: "Mobil Tarife Bul" },
  ],
  chips: ["Tarafsız Karşılaştırma", "Ücretsiz Araçlar"],
  featuredTitle: "En uygun fiyatlı paketler",
  /** Reklam alanının üstündeki başlık (reklam varken) */
  adTitle: "İlginizi çekebilir",
  /**
   * Hız testi kartı (istemci: HizTestiKart; SSR: aynı başlık + uyarı + bağlantı).
   * Ölçümün kendisi etkileşimlidir, yalnız istemcide çalışır.
   */
  speed: {
    title: "İnternet Hız Testi",
    tag: "ücretsiz · üyeliksiz",
    note: "Test yaklaşık 15 saniye sürer ve veri kullanır; mobil veride dikkatli olun.",
    href: "/hiz-testi",
    linkText: "Ayrıntılı test ve sonuç karşılaştırması",
  },
  /** "Ne yapabilirsiniz?" — dört kutu; SSR ve istemci AYNI başlık, metin, bağlantı ve sıra */
  featuresTitle: "Ne yapabilirsiniz?",
  features: [
    {
      key: "paket",
      title: "Paket Karşılaştırma",
      desc: "Ev interneti paketlerini hıza ve fiyata göre filtrele, yan yana karşılaştır.",
      href: "/paket-karsilastir",
      cta: "Paketi Bul",
    },
    {
      key: "mobil",
      title: "Mobil Tarifeler",
      desc: "Mobil hat tarifelerini GB, dakika ve aylık ücrete göre karşılaştır.",
      href: "/mobil-tarifeler",
      cta: "Tarifeyi Seç",
    },
    {
      key: "hiz",
      title: "Hız Testi",
      desc: "İndirme, yükleme ve ping değerlerini ücretsiz ölç.",
      href: "/hiz-testi",
      cta: "Hızı Test Et",
    },
    {
      key: "rehber",
      title: "Rehber",
      desc: "Taahhüt, altyapı ve paket seçimi üzerine bağımsız rehber yazıları.",
      href: "/blog",
      cta: "Rehberi Oku",
    },
  ],
  /** "Neden tarifesec.net.tr?" bandı — SSR ve istemci aynı başlık ve metin */
  whyTitle: "Neden tarifesec.net.tr?",
  why:
    `Sıralama ücret karşılığı değiştirilmez. ${LINKS_NOTE} ` +
    "Karşılaştırmalar operatörlerin resmi sitelerindeki fiyatlara dayanır.",
  /** Footer'daki kısa tanıtım (Layout.tsx) — "tüm operatörler/tarifeler" iddiası yok */
  footerTagline: "Ev interneti paketlerini ve mobil hat tarifelerini bağımsız olarak karşılaştırın.",
  footerAbout:
    "tarifesec.net.tr, listelediği operatörlerin ev interneti paketlerini ve mobil hat tarifelerini tarafsız biçimde karşılaştıran bağımsız bir platformdur.",
} as const;

export const HOME_H1 = `${HOME.h1a} ${HOME.h1b}`;

/** Güven satırındaki operatör sayısı ("5 Operatör") — veri yokken "" */
export const homeOperatorChip = (n: number) => (n > 0 ? `${n} Operatör` : "");

/** "Şu anda N ev interneti paketi listeleniyor. …" — veri yoksa "" */
export function homePackagesText(pkgs: PkgLike[]): string {
  const s = summarize(pkgs);
  if (!s) return "";
  return (
    `Şu anda ${s.count} ev interneti paketi listeleniyor. Fiyatlar aylık ${tl(s.minPrice)} ile ${tl(s.maxPrice)} arasında` +
    `${s.maxSpeed > 0 ? `, en yüksek hız ${s.maxSpeed} Mbps` : ""}. En uygun paket: ` +
    `${fullName(s.cheapest.operator, s.cheapest.name)} — ${tl(s.cheapest.priceMonthly)}/ay, ${speedText(s.cheapest.downloadSpeed)}.`
  );
}

export function homeMobileText(rows: MobLike[]): string {
  const m = summarizeMobile(rows);
  if (!m) return "";
  return (
    `${m.count} mobil tarife karşılaştırılıyor; aylık ${tl(m.minPrice)} ile ${tl(m.maxPrice)} arasında. ` +
    `En uygun tarife: ${fullName(m.cheapest.operator, m.cheapest.name)} — ${tl(m.cheapest.priceMonthly)}/ay.`
  );
}

// ── Ev interneti listesi ─────────────────────────────────────────────────────

export const PACKAGES_H1 = "Ev İnterneti Paket Karşılaştırma";

/** Giriş cümlesi — yalnız veride bulunan türler sayılır ("Fiber ve kablosuz …") */
export function packagesIntro(pkgs: { type: string }[]): string {
  const types = packageTypes(pkgs).map((t) => TYPE_WORD[t] ?? t);
  const lead = types.length ? `${capFirst(joinTr(types))} ev interneti paketlerini` : "Ev interneti paketlerini";
  return `${lead} aylık ücret, indirme hızı ve taahhüt süresine göre karşılaştırın. Tüm fiyatlar aylık ve KDV dahildir.`;
}

export function packagesSummaryText(pkgs: PkgLike[]): string {
  const s = summarize(pkgs);
  if (!s) return "";
  return (
    `Listede ${s.count} paket ve ${s.operators.length} operatör bulunuyor: ${s.operators.join(", ")}. ` +
    `Fiyat aralığı ${tl(s.minPrice)} – ${tl(s.maxPrice)}${s.maxSpeed > 0 ? `, en yüksek hız ${s.maxSpeed} Mbps` : ""}.`
  );
}

/**
 * "Paket seçerken nelere dikkat etmeli?" — /paket-karsilastir listesinin altı.
 * SSR (content.ts packagesContent) = istemci (PaketKarsilastirma.tsx).
 */
export const PACKAGE_TIPS = {
  title: "Paket seçerken nelere dikkat etmeli?",
  intro: "Aylık ücret tek başına yeterli bir ölçüt değildir. Karar verirken şu başlıkları birlikte değerlendirin:",
  items: [
    { ad: "Altyapı:", once: "Adresinizde fiber yoksa yüksek hızlı paketler kurulamaz; kablosuz seçenekleri değerlendirin." },
    { ad: "Taahhüt süresi:", once: "24 ay taahhüt aylık ücreti düşürür, erken çıkışta cayma bedeli doğurur." },
    { ad: "Taahhütsüz fiyat:", once: "Kısa süreli kullanımda toplam maliyeti hesaplayın." },
    { ad: "Modem ve kurulum:", once: "Modemin ücretsiz olup olmadığını ve kurulum bedelini kontrol edin." },
    {
      ad: "Gerçek hız:",
      once: "Taahhüt edilen hız üst sınırdır; ",
      href: "/hiz-testi",
      metin: "hız testi",
      sonra: " ile mevcut bağlantınızı ölçebilirsiniz.",
    },
  ] as { ad: string; once: string; href?: string; metin?: string; sonra?: string }[],
} as const;

/** Liste üstündeki sonuç sayısı (süzgeçsiz hâli SSR'da da basılır) */
export const packagesFoundText = (n: number) => `${n} paket bulundu`;
export const mobileFoundText = (n: number) => `${n} tarife bulundu`;

/** Liste sayfalarında "özet tablo" bağlantısının öncesindeki metin */
export const PRICES_LINK_LEAD = "Operatöre ve hız kademesine göre özet tablo: ";

/** Liste sırası — API (routes/packages.ts) ve istemci süzgeci AYNI işlevi kullanır; eşitlikte id */
export function sortPackages<T extends { id: number; priceMonthly: number; downloadSpeed: number }>(rows: T[], sort: string): T[] {
  const by =
    sort === "price_desc"
      ? (a: T, b: T) => b.priceMonthly - a.priceMonthly
      : sort === "speed_desc"
      ? (a: T, b: T) => b.downloadSpeed - a.downloadSpeed
      : (a: T, b: T) => a.priceMonthly - b.priceMonthly;
  return [...rows].sort((a, b) => by(a, b) || a.id - b.id);
}

export function sortMobile<T extends { id: number; priceMonthly: number }>(rows: T[], sort: string): T[] {
  const dir = sort === "price_desc" ? -1 : 1;
  return [...rows].sort((a, b) => dir * (a.priceMonthly - b.priceMonthly) || a.id - b.id);
}

/** Hız süzgecinin aday eşikleri (Mbps). Hangilerinin GÖSTERİLECEĞİ veriden çıkar: speedOptions */
const SPEED_STEPS = [25, 50, 100, 250, 500, 1000];

/**
 * Hız süzgeci seçenekleri — VERİDEN. `rows` = diğer süzgeçler (operatör, tür)
 * uygulanmış liste. Bir eşik yalnız en az 1 sonuç veriyorsa VE bir önceki
 * seçenekten ("Tüm Hızlar" dahil) FARKLI bir sonuç kümesi veriyorsa listelenir;
 * böylece boş sonuç veren ya da aynı listeyi tekrarlayan seçenek kalmaz.
 * Hızı bilinmeyen (0 — kapsamaya bağlı) paketler hiçbir eşiğe girmez.
 * Boş dizi = bu bağlamda hız süzgeci anlamsızdır (gösterilmez).
 */
export function speedOptions(rows: { downloadSpeed: number }[]): number[] {
  const out: number[] = [];
  let prev = rows.length;
  for (const step of SPEED_STEPS) {
    const n = rows.filter((r) => r.downloadSpeed >= step).length;
    if (n > 0 && n < prev) {
      out.push(step);
      prev = n;
    }
  }
  return out;
}

// ── Rehber (blog) ────────────────────────────────────────────────────────────

/** /blog başlığı ve girişi — SSR (content.ts blogContent) = istemci (Blog.tsx) */
export const BLOG = {
  h1: "İnternet ve Mobil Tarife Rehberi",
  intro: "Fiber altyapı, taahhüt şartları, numara taşıma ve doğru paket seçimi üzerine bağımsız rehber yazıları.",
  empty: "Henüz yayınlanmış yazı yok.",
} as const;

/** Rehber tarihleri "4 Aralık 2026" — SSR ve istemci aynı biçim, Europe/Istanbul */
export const longDate = (d: Date | string) =>
  new Date(d).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Istanbul" });

// ── Mobil liste ──────────────────────────────────────────────────────────────

export const MOBILE_H1 = "Mobil Hat Tarifeleri Karşılaştırma";

/** Veride bulunan hat türleri: ["faturalı"], ["faturalı","faturasız"]… */
export function contractKinds(rows: { isContract?: boolean | null }[]): string[] {
  return [
    ...(rows.some((r) => r.isContract) ? ["faturalı"] : []),
    ...(rows.some((r) => !r.isContract) ? ["faturasız"] : []),
  ];
}

export function mobileIntro(rows: { isContract?: boolean | null }[]): string {
  const kinds = contractKinds(rows);
  const lead = kinds.length ? `${capFirst(joinTr(kinds))} mobil tarifeleri` : "Mobil tarifeleri";
  return `${lead} aylık ücret, internet (GB) ve dakika bakımından karşılaştırın.`;
}

export function mobileSummaryText(rows: MobLike[]): string {
  const m = summarizeMobile(rows);
  if (!m) return "";
  return `Listede ${m.count} tarife var; aylık ${tl(m.minPrice)} – ${tl(m.maxPrice)} aralığında. Operatörler: ${m.operators.join(", ")}.`;
}

/** Operatörün resmi sayfasına giden bağlantının görünen metni (SSR = istemci) */
export const officialLabel = (operator: string) => `${operator} resmi sayfası`;

// ── Hız testi ────────────────────────────────────────────────────────────────

export const HIZ = {
  h1: "Ücretsiz İnternet Hız Testi",
  intro:
    "İnternet bağlantınızın indirme (download) hızını, yükleme (upload) hızını ve gecikme (ping) değerini tarayıcı üzerinden ölçün. " +
    "Kurulum veya üyelik gerekmez; ölçüm kendi sunucumuz üzerinden yapılır.",
  olcerBaslik: "Test hangi değerleri ölçer?",
  olcer: [
    { ad: "İndirme hızı (Mbps):", metin: "İnternetten cihazınıza veri aktarım hızı. Video izleme ve dosya indirmeyi belirler." },
    { ad: "Yükleme hızı (Mbps):", metin: "Cihazınızdan internete aktarım hızı. Görüntülü görüşme ve bulut yedeklemede önemlidir." },
    { ad: "Ping (ms):", metin: "Sinyalin gidip dönme süresi. Online oyun ve canlı görüşmede düşük olması gerekir." },
  ],
  nasilBaslik: "Ölçüm nasıl yapılıyor?",
  nasil: [
    "Test, kendi sunucumuza 4 paralel bağlantı açar. Tek bağlantıyla yapılan ölçümler yüksek hızlı hatlarda gerçeğin altında çıkar; paralel akış hattın tamamını doldurur.",
    "İlk 0,8 saniye hesaba katılmaz (bağlantı kurulumu ve TCP yavaş başlangıcı). Sonuç, kararlı ölçüm pencerelerinin medyanıdır — anlık zirve değil, sürekli elde edebildiğiniz hız.",
    "En doğru sonuç için kabloyla bağlanın, diğer indirmeleri durdurun ve VPN'i kapatın. Wi-Fi üzerinden yapılan ölçümler mesafe ve duvar sayısına göre düşük çıkabilir.",
  ],
  dusukBaslik: "Sonucunuz beklediğinizden düşükse",
  dusuk: {
    once:
      "Wi-Fi yerine kabloyla bağlanın, arka plandaki indirmeleri durdurun ve testi farklı saatlerde tekrarlayın. " +
      "Ölçüm sürekli olarak paketinizin belirgin altında kalıyorsa operatörünüze arıza kaydı açın. Daha hızlı bir pakete geçmeyi düşünüyorsanız ",
    href: "/paket-karsilastir",
    metin: "ev interneti paketlerini karşılaştırabilirsiniz",
    sonra: ".",
  },
} as const;

// ── İletişim ─────────────────────────────────────────────────────────────────

/** /iletisim — SSR (content.ts contactContent) = istemci (Iletisim.tsx) */
export const CONTACT = {
  h1: "İletişim",
  intro: "Soru, öneri veya kişisel verilerinizle ilgili taleplerinizi bize iletebilirsiniz.",
  emailLabel: "E-posta",
  kvkk: {
    once:
      "Kişisel verilerinizin silinmesini veya düzeltilmesini talep etmek için yukarıdaki e-posta adresine yazmanız yeterlidir. " +
      "Talebiniz en geç 30 gün içinde sonuçlandırılır. Ayrıntılar ",
    href: "/kvkk",
    metin: "KVKK Aydınlatma Metni",
    sonra: "'ndedir.",
  },
} as const;

// ── 404 ──────────────────────────────────────────────────────────────────────

export const NOT_FOUND = {
  title: `Sayfa bulunamadı | ${SITE_NAME}`,
  description: "Aradığınız sayfa bulunamadı.",
  h1: "Sayfa bulunamadı",
  text: "Aradığınız sayfa taşınmış veya silinmiş olabilir.",
  links: [
    { href: "/", label: "Ana sayfa" },
    { href: "/paket-karsilastir", label: "Ev interneti paketleri" },
    { href: "/mobil-tarifeler", label: "Mobil tarifeler" },
    { href: "/hiz-testi", label: "Hız testi" },
  ],
} as const;

// ── Site gezinmesi (istemci footer'ı = SSR gövdesinin sonundaki <nav>) ──────

export const SITE_NAV = [
  { label: "Ana Sayfa", href: "/" },
  { label: "Ev İnterneti", href: "/paket-karsilastir" },
  { label: "Mobil Tarifeler", href: "/mobil-tarifeler" },
  { label: "Hız Testi", href: "/hiz-testi" },
  { label: "Rehber", href: "/blog" },
] as const;

export type NavLink = { href: string; label: string };

/**
 * Footer'daki SİTE İÇİ bağlantılar. Yalnız canlı sayfalar: fiyat özeti paket
 * verisi varken, açılış sayfaları verisi varken, araç yayın bayrağı açıkken.
 */
export function siteLinks(opts: { hasPackages: boolean; live: Set<string> }): NavLink[] {
  return [
    ...SITE_NAV,
    ...(opts.hasPackages ? [{ href: PRICES_PATH, label: "Ev İnterneti Fiyatları" }] : []),
    ...(TAAHHUT_YAYINDA ? [{ href: TAAHHUT_SAYFA.path, label: "Taahhüt Bitince Ne Öderim?" }] : []),
    ...LANDINGS.filter((l) => opts.live.has(l.path)).map((l) => ({ href: l.path, label: l.label })),
    { href: "/hakkimizda", label: "Hakkımızda" },
    { href: "/iletisim", label: "İletişim" },
    ...LEGAL_DOCS.map((d) => ({ href: `/${d.slug}`, label: d.title })),
  ];
}
