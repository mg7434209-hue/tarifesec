/**
 * Veriden üretilen sayfa tipleri — sunucu (server/seo/pages) ve istemci
 * (client/src/pages) AYNI saf fonksiyonları kullanır; bot ile kullanıcı aynı
 * metni ve aynı rakamı görür.
 *
 *   /internet/{operatör}/{paket}          paket detay
 *   /mobil-tarifeler/{operatör}/{tarife}  tarife detay
 *   /ev-interneti-fiyatlari               aylık fiyat özeti
 *   /fiyat-gecmisi/{operatör}             kayıtlı fiyat değişimleri
 *   /karsilastir/{a}-vs-{b}               iki operatörün ev interneti karşılaştırması
 *
 * KURAL: Buradaki her sayı satırdan gelir. `features` metninden rakam
 * çıkarılıp hesaba KATILMAZ. Verisi olmayan sayfa üretilmez (404).
 */
import { slugIndex, validOperatorSlug } from "./slug";
import { speedText, speedTextLong } from "./format";
import { checkedAt, checkedLabel } from "./freshness";
import { campaignEndOf } from "./campaign";

export const SITE_SUFFIX = " | tarifesec.net.tr";
export const PRICES_PATH = "/ev-interneti-fiyatlari";

type Stamp = Date | string | null;

export type PkgRow = {
  id: number;
  operator: string;
  operatorSlug: string;
  type: string;
  name: string;
  downloadSpeed: number;
  uploadSpeed?: number | null;
  priceMonthly: number;
  priceNoCommitment?: number | null;
  commitmentMonths?: number | null;
  dataLimit?: string | null;
  modemIncluded?: boolean | null;
  installationFee?: number | null;
  features?: string | null;
  affiliateUrl?: string | null;
  officialUrl?: string | null;
  campaignEndsAt?: Stamp;
  lastScrapedAt?: Stamp;
  lastVerifiedAt?: Stamp;
  updatedAt?: Stamp;
  createdAt?: Stamp;
};

export type MobileRow = {
  id: number;
  operator: string;
  operatorSlug: string;
  name: string;
  gbLimit?: number | null;
  minuteLimit?: number | null;
  smsLimit?: number | null;
  priceMonthly: number;
  isContract?: boolean | null;
  features?: string | null;
  affiliateUrl?: string | null;
  officialUrl?: string | null;
  campaignEndsAt?: Stamp;
  lastScrapedAt?: Stamp;
  lastVerifiedAt?: Stamp;
  updatedAt?: Stamp;
  createdAt?: Stamp;
};

/** price_history satırı (JSON'dan gelirse tarih metindir) */
export type PriceEvent = {
  id: number;
  itemTable: string;
  itemId: number;
  operatorSlug: string;
  name: string;
  price: number;
  previousPrice: number | null;
  source: string;
  changedAt: Date | string;
};

// ── Biçim ────────────────────────────────────────────────────────────────────

export const tl = (n: number) => `${Number(n).toLocaleString("tr-TR")} ₺`;

export const fullName = (operator: string, name: string) => {
  const op = operator.trim();
  const nm = name.trim();
  return nm.toLocaleLowerCase("tr").startsWith(op.toLocaleLowerCase("tr")) ? nm : `${op} ${nm}`;
};

/** Gün, sunucu (UTC) ve tarayıcıda aynı çıksın diye Türkiye saatine sabitlenir */
export const trDate = (d: Date | string) =>
  new Date(d).toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul" });

/** "Aralık 2026" — Europe/Istanbul */
export const monthLabel = (now: Date = new Date()) => {
  const s = now.toLocaleDateString("tr-TR", { month: "long", year: "numeric", timeZone: "Europe/Istanbul" });
  return s.charAt(0).toLocaleUpperCase("tr") + s.slice(1);
};

export const typeLabel = (type: string) =>
  type === "fiber" ? "Fiber" : type === "kablosuz" ? "Kablosuz" : type === "adsl" ? "ADSL/VDSL" : type;

export function featuresOf(raw: unknown): string[] {
  if (typeof raw !== "string" || !raw.trim()) return [];
  try {
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

/** Başlık 75 karakteri aşmasın: sırayla dener, hiçbiri sığmazsa adı keser. */
function fitTitle(name: string, tails: string[]): string {
  for (const t of tails) if ((name + t).length <= 75) return name + t;
  const last = tails[tails.length - 1] ?? "";
  return name.slice(0, Math.max(1, 74 - last.length)).trimEnd() + "…" + last;
}

/** Açıklama 170 karakteri aşmasın (sözcük sınırında kesilir). */
function fitDesc(s: string): string {
  if (s.length <= 170) return s;
  return s.slice(0, 168).replace(/\s+\S*$/, "") + "…";
}

// ── Adresler ─────────────────────────────────────────────────────────────────

export type ItemKind = "internet" | "mobil";

export const kindBase = (kind: ItemKind) => (kind === "internet" ? "/internet" : "/mobil-tarifeler");

/** id → detay sayfası yolu. `rows` tablonun TAM yayındaki listesi olmalı. */
export function pathIndex(
  kind: ItemKind,
  rows: { id: number; operator: string; operatorSlug: string; name: string }[]
): Map<number, string> {
  const out = new Map<number, string>();
  const idx = slugIndex(rows);
  for (const r of rows) {
    const slug = idx.get(r.id);
    if (slug) out.set(r.id, `${kindBase(kind)}/${r.operatorSlug}/${slug}`);
  }
  return out;
}

/**
 * Ana sayfadaki "Öne çıkan paketler" — en ucuz N paket. Sunucu (homeContent)
 * ve istemci (Home.tsx) AYNI işlevi çağırır; eşit fiyatta sıra id ile sabitlenir
 * (API ve SSR sorgularının sıralaması farklı olduğu için burada yeniden sıralanır).
 */
export function homeFeatured<T extends { id: number; priceMonthly: number }>(pkgs: T[], n = 6): T[] {
  return [...pkgs].sort((a, b) => a.priceMonthly - b.priceMonthly || a.id - b.id).slice(0, n);
}

export function findByPath<T extends { id: number; operator: string; operatorSlug: string; name: string }>(
  kind: ItemKind,
  rows: T[],
  operatorSlug: string,
  slug: string
): T | null {
  const want = `${kindBase(kind)}/${operatorSlug}/${slug}`;
  const idx = pathIndex(kind, rows);
  return rows.find((r) => idx.get(r.id) === want) ?? null;
}

export const historyPath = (operatorSlug: string) => `/fiyat-gecmisi/${operatorSlug}`;

/** Kanonik sıra: slug alfabetik (a < b) */
export function comparePath(a: string, b: string): string {
  const [x, y] = a < b ? [a, b] : [b, a];
  return `/karsilastir/${x}-vs-${y}`;
}

/**
 * "turk-telekom-vs-turknet" → { a, b }. Operatör yolunda tire olabildiği için
 * ayrıştırma "-vs-" üzerinden, bilinen operatör listesine göre yapılır.
 * `canonical` false ise sıra terstir (kanonik adrese yönlendirilir).
 */
export function parseCompare(
  pair: string,
  operatorSlugs: Iterable<string>
): { a: string; b: string; canonical: boolean } | null {
  const known = new Set(operatorSlugs);
  for (let i = pair.indexOf("-vs-"); i >= 0; i = pair.indexOf("-vs-", i + 1)) {
    const a = pair.slice(0, i);
    const b = pair.slice(i + 4);
    if (a !== b && known.has(a) && known.has(b)) return { a, b, canonical: a < b };
  }
  return null;
}

// ── Paket / tarife detay ─────────────────────────────────────────────────────

export const COST_NOTE =
  "Toplam maliyet = aylık ücret × taahhüt süresi + (kayıtlıysa) kurulum ücreti. Aylık ücretin taahhüt boyunca değişmediği varsayılır; " +
  "özellikler bölümünde anılan taksit, aktivasyon, modem ve ek hizmet bedelleri ile taahhüt sonrası fiyat hesaba dahil değildir.";

export const YEAR_NOTE =
  "12 aylık tutar = aylık ücret × 12. Ücretin 12 ay boyunca değişmediği varsayılır; kullanım aşımı ve ek paketler dahil değildir.";

/** Taahhüt boyunca toplam — taahhüt yoksa null */
export function commitmentCost(p: PkgRow): { months: number; installation: number; total: number } | null {
  const months = Number(p.commitmentMonths ?? 0);
  if (!Number.isFinite(months) || months <= 0) return null;
  const fee = Number(p.installationFee ?? 0);
  const installation = Number.isFinite(fee) && fee > 0 ? fee : 0;
  return { months, installation, total: p.priceMonthly * months + installation };
}

export type Fact = { label: string; value: string };

export function pkgFacts(p: PkgRow, now: Date = new Date()): Fact[] {
  const cost = commitmentCost(p);
  const end = campaignEndOf(p, now);
  const nc = p.priceNoCommitment ?? 0;
  const facts: (Fact | null)[] = [
    { label: "Aylık ücret", value: `${tl(p.priceMonthly)} (KDV dahil)` },
    { label: "Bağlantı türü", value: typeLabel(p.type) },
    { label: "İndirme hızı", value: speedText(p.downloadSpeed) },
    p.uploadSpeed ? { label: "Yükleme hızı", value: `${p.uploadSpeed} Mbps` } : null,
    { label: "Kota", value: p.dataLimit ?? "Limitsiz" },
    { label: "Taahhüt süresi", value: cost ? `${cost.months} ay` : "Taahhütsüz" },
    cost
      ? {
          label: "Taahhüt boyunca toplam maliyet",
          value: `${tl(cost.total)} (${cost.months} × ${tl(p.priceMonthly)}${
            cost.installation ? ` + ${tl(cost.installation)} kurulum` : ""
          })`,
        }
      : null,
    nc > 0 && cost
      ? {
          label: "Taahhütsüz aylık ücret",
          value: `${tl(nc)}${nc > p.priceMonthly ? ` (taahhütlüden ${tl(nc - p.priceMonthly)} fazla)` : ""}`,
        }
      : null,
    cost && cost.installation ? { label: "Kurulum ücreti", value: tl(cost.installation) } : null,
    p.modemIncluded == null ? null : { label: "Modem", value: p.modemIncluded ? "Dahil" : "Dahil değil" },
    end ? { label: "Kampanya bitişi", value: trDate(end) } : null,
  ];
  return facts.filter(Boolean) as Fact[];
}

export function mobileFacts(t: MobileRow, now: Date = new Date()): Fact[] {
  const end = campaignEndOf(t, now);
  const facts: (Fact | null)[] = [
    { label: "Aylık ücret", value: `${tl(t.priceMonthly)} (KDV dahil)` },
    { label: "İnternet", value: t.gbLimit ? `${t.gbLimit} GB` : "Sınırsız" },
    { label: "Dakika", value: t.minuteLimit ? `${t.minuteLimit} dakika` : "Sınırsız" },
    t.smsLimit ? { label: "SMS", value: `${t.smsLimit} SMS` } : null,
    { label: "Hat türü", value: t.isContract ? "Faturalı" : "Faturasız" },
    { label: "12 aylık toplam", value: `${tl(t.priceMonthly * 12)} (12 × ${tl(t.priceMonthly)})` },
    end ? { label: "Kampanya bitişi", value: trDate(end) } : null,
  ];
  return facts.filter(Boolean) as Fact[];
}

export function pkgIntro(p: PkgRow): string {
  const cost = commitmentCost(p);
  return (
    `${fullName(p.operator, p.name)}, ${p.operator} tarafından sunulan ${typeLabel(p.type)} ev interneti paketidir. ` +
    `Aylık ücreti ${tl(p.priceMonthly)}; ${speedTextLong(p.downloadSpeed)}, ${p.dataLimit ?? "Limitsiz"} kullanım` +
    (cost
      ? `, ${cost.months} ay taahhüt. Taahhüt süresince ödenecek toplam tutar ${tl(cost.total)}.`
      : ", taahhütsüz.")
  );
}

export function mobileIntro(t: MobileRow): string {
  return (
    `${fullName(t.operator, t.name)}, ${t.operator} ${t.isContract ? "faturalı" : "faturasız"} mobil hat tarifesidir. ` +
    `Aylık ücreti ${tl(t.priceMonthly)}; ${t.gbLimit ? `${t.gbLimit} GB internet` : "sınırsız internet"}, ` +
    `${t.minuteLimit ? `${t.minuteLimit} dakika` : "sınırsız dakika"}. 12 ayda toplam ${tl(t.priceMonthly * 12)}.`
  );
}

/**
 * Aynı operatörde AYNI adı taşıyan başka satır varsa başlık/H1 yinelenmesin
 * diye ada ayırt edici bir ek getirir ("… (24 ay taahhüt)"). Ekler sırayla
 * denenir; kardeşler arasında tekil olan ilk ek seçilir, hiçbiri tekil
 * değilse id sırasındaki yeri yazılır. Ad tekilse ek yoktur.
 */
function distinctName<T extends { id: number; operator: string; operatorSlug: string; name: string }>(
  row: T,
  all: T[],
  tags: ((r: T) => string)[]
): string {
  const name = fullName(row.operator, row.name);
  const key = (r: T) => r.name.trim().toLocaleLowerCase("tr");
  const same = all.filter((r) => r.operatorSlug === row.operatorSlug && key(r) === key(row));
  if (same.length < 2 || !same.some((r) => r.id === row.id)) return name;
  for (const tag of tags) {
    const mine = tag(row);
    if (same.filter((r) => tag(r) === mine).length === 1) return `${name} (${mine})`;
  }
  const order = same.map((r) => r.id).sort((a, b) => a - b).indexOf(row.id) + 1;
  return `${name} (${order}. seçenek)`;
}

const commitTag = (p: PkgRow) => (commitmentCost(p) ? `${p.commitmentMonths} ay taahhüt` : "taahhütsüz");

export const pkgDisplayName = (p: PkgRow, all: PkgRow[] = [p]) =>
  distinctName(p, all, [commitTag, (r) => `${tl(r.priceMonthly)}/ay`, (r) => `${commitTag(r)}, ${tl(r.priceMonthly)}/ay`]);

export const mobileDisplayName = (t: MobileRow, all: MobileRow[] = [t]) =>
  distinctName(t, all, [
    (r) => (r.isContract ? "faturalı" : "faturasız"),
    (r) => (r.gbLimit ? `${r.gbLimit} GB` : "sınırsız internet"),
    (r) => `${tl(r.priceMonthly)}/ay`,
  ]);

/** `all`: tablonun tam listesi (aynı adlı kardeş satırları ayırt etmek için) */
export function pkgMeta(p: PkgRow, all: PkgRow[] = [p]) {
  const name = pkgDisplayName(p, all);
  const cost = commitmentCost(p);
  return {
    h1: `${name}: Fiyat, Taahhüt ve Toplam Maliyet`,
    title: fitTitle(name, [` Fiyatı ve Toplam Maliyeti${SITE_SUFFIX}`, ` Fiyatı${SITE_SUFFIX}`, SITE_SUFFIX]),
    description: fitDesc(
      `${name}: aylık ${tl(p.priceMonthly)}, ${speedText(p.downloadSpeed)}, ${
        cost ? `${cost.months} ay taahhüt, toplam ${tl(cost.total)}` : "taahhütsüz"
      }. Özellikler, fiyat geçmişi, benzer paketler ve son kontrol tarihi.`
    ),
  };
}

export function mobileMeta(t: MobileRow, all: MobileRow[] = [t]) {
  const name = mobileDisplayName(t, all);
  return {
    h1: `${name}: Fiyat ve Tarife Özellikleri`,
    title: fitTitle(name, [` Tarifesi: Fiyat ve Özellikler${SITE_SUFFIX}`, ` Fiyatı${SITE_SUFFIX}`, SITE_SUFFIX]),
    description: fitDesc(
      `${name}: aylık ${tl(t.priceMonthly)}, ${t.gbLimit ? `${t.gbLimit} GB` : "sınırsız"} internet, ${
        t.isContract ? "faturalı" : "faturasız"
      } hat. 12 aylık toplam, fiyat geçmişi, benzer tarifeler ve son kontrol tarihi.`
    ),
  };
}

/** Aynı tür + yakın hız (sonra yakın fiyat) — en çok `n` paket */
export function similarPackages<T extends PkgRow>(p: T, all: T[], n = 4): T[] {
  return all
    .filter((x) => x.id !== p.id)
    .sort(
      (a, b) =>
        Number(a.type !== p.type) - Number(b.type !== p.type) ||
        Math.abs(a.downloadSpeed - p.downloadSpeed) - Math.abs(b.downloadSpeed - p.downloadSpeed) ||
        Math.abs(a.priceMonthly - p.priceMonthly) - Math.abs(b.priceMonthly - p.priceMonthly) ||
        a.id - b.id
    )
    .slice(0, n);
}

/** Aynı hat türü + yakın GB (sonra yakın fiyat) — en çok `n` tarife */
export function similarMobile<T extends MobileRow>(t: T, all: T[], n = 4): T[] {
  const gb = (x: MobileRow) => x.gbLimit ?? 1000; // sınırsız = en üst kademe
  return all
    .filter((x) => x.id !== t.id)
    .sort(
      (a, b) =>
        Number(Boolean(a.isContract) !== Boolean(t.isContract)) - Number(Boolean(b.isContract) !== Boolean(t.isContract)) ||
        Math.abs(gb(a) - gb(t)) - Math.abs(gb(b) - gb(t)) ||
        Math.abs(a.priceMonthly - t.priceMonthly) - Math.abs(b.priceMonthly - t.priceMonthly) ||
        a.id - b.id
    )
    .slice(0, n);
}

export const pkgLine = (p: PkgRow) =>
  `${tl(p.priceMonthly)}/ay · ${speedText(p.downloadSpeed)} · ${
    commitmentCost(p) ? `${p.commitmentMonths} ay taahhüt` : "taahhütsüz"
  }`;

export const mobileLine = (t: MobileRow) =>
  `${tl(t.priceMonthly)}/ay · ${t.gbLimit ? `${t.gbLimit} GB` : "sınırsız internet"} · ${
    t.isContract ? "faturalı" : "faturasız"
  }`;

// ── Fiyat geçmişi ────────────────────────────────────────────────────────────

/**
 * GERÇEK fiyat değişimi: başlangıç kaydı değil ve önceki fiyat biliniyor ve
 * farklı. (Yeni eklenen satırın ilk kaydı da değişim sayılmaz.)
 */
export const isRealChange = (e: PriceEvent) =>
  e.source !== "baslangic" && e.previousPrice != null && e.previousPrice !== e.price;

export type HistoryLine = { date: string; kind: string; price: string; previous: string; diff: string };

export function historyLine(e: PriceEvent): HistoryLine {
  const real = isRealChange(e);
  const d = real ? e.price - (e.previousPrice as number) : 0;
  return {
    date: trDate(e.changedAt),
    kind: real ? (d > 0 ? "Zam" : "İndirim") : e.source === "baslangic" ? "Kayıt başlangıcı" : "İlk kayıt",
    price: tl(e.price),
    previous: real ? tl(e.previousPrice as number) : "—",
    diff: real ? `${d > 0 ? "+" : "−"}${tl(Math.abs(d))}` : "—",
  };
}

/** Yalnız başlangıç kaydı varsa dürüst tek cümle ("değişmedi" iddiası yok) */
export function historyStartText(events: PriceEvent[]): string | null {
  if (!events.length || events.some(isRealChange)) return null;
  const first = events[0];
  return `Fiyat kaydı başlangıcı: ${trDate(first.changedAt)} — ${tl(first.price)}/ay. Fiyat takibi bu tarihte başladı; daha önceki fiyatlar kayıtlı değildir.`;
}

export function historyMeta(operatorName: string, changeCount: number) {
  return {
    h1: `${operatorName} Fiyat Geçmişi`,
    title: fitTitle(`${operatorName} Fiyat Geçmişi`, [` — Kayıtlı Fiyat Değişimleri${SITE_SUFFIX}`, SITE_SUFFIX]),
    description: fitDesc(
      `${operatorName} ev interneti paketleri ve mobil tarifelerinde kayda geçen ${changeCount} fiyat değişimi: tarih, eski fiyat, yeni fiyat ve fark. Yalnız kayıtlı veriye dayanır.`
    ),
  };
}

// ── Operatör özetleri (ev interneti) ─────────────────────────────────────────

export type OperatorSummary<T extends PkgRow = PkgRow> = {
  slug: string;
  name: string;
  list: T[];
  count: number;
  min: number;
  max: number;
  cheapest: T;
  maxSpeed: number;
  commitments: number[];
  modemCount: number;
};

/** Operatör bazında özet — ada göre sıralı. Geçersiz operatör yolu atlanır. */
export function operatorSummaries<T extends PkgRow>(pkgs: T[]): OperatorSummary<T>[] {
  const by = new Map<string, T[]>();
  for (const p of pkgs) {
    if (!validOperatorSlug(p.operatorSlug)) continue;
    if (!by.has(p.operatorSlug)) by.set(p.operatorSlug, []);
    by.get(p.operatorSlug)!.push(p);
  }
  return [...by.entries()]
    .map(([slug, rows]) => {
      const list = [...rows].sort((a, b) => a.priceMonthly - b.priceMonthly || a.id - b.id);
      const prices = list.map((p) => p.priceMonthly);
      return {
        slug,
        name: list[0].operator,
        list,
        count: list.length,
        min: Math.min(...prices),
        max: Math.max(...prices),
        cheapest: list[0],
        maxSpeed: Math.max(...list.map((p) => p.downloadSpeed)),
        commitments: [...new Set(list.map((p) => commitmentCost(p)?.months ?? 0))].sort((a, b) => a - b),
        modemCount: list.filter((p) => p.modemIncluded).length,
      };
    })
    .sort((a, b) => a.slug.localeCompare(b.slug));
}

export type SpeedTier<T extends PkgRow = PkgRow> = {
  speed: number;
  label: string;
  /** operatör yolu → o kademedeki en ucuz paket */
  cells: Record<string, T>;
};

/** Hız kademesi × operatör: her hücre o kademedeki en ucuz paket. 0 (hız kapsamaya bağlı) sonda. */
export function speedTiers<T extends PkgRow>(pkgs: T[]): SpeedTier<T>[] {
  const tiers = new Map<number, Record<string, T>>();
  for (const p of pkgs) {
    if (!validOperatorSlug(p.operatorSlug)) continue;
    const speed = p.downloadSpeed > 0 ? p.downloadSpeed : 0;
    if (!tiers.has(speed)) tiers.set(speed, {});
    const cells = tiers.get(speed)!;
    const cur = cells[p.operatorSlug];
    if (!cur || p.priceMonthly < cur.priceMonthly || (p.priceMonthly === cur.priceMonthly && p.id < cur.id)) {
      cells[p.operatorSlug] = p;
    }
  }
  return [...tiers.entries()]
    .sort(([a], [b]) => (a === 0 ? 1 : b === 0 ? -1 : a - b))
    .map(([speed, cells]) => ({ speed, label: speed > 0 ? `${speed} Mbps` : "Kablosuz (hız kapsamaya bağlı)", cells }));
}

/** Listedeki en yeni "son kontrol" tarihi */
export function newestCheck(rows: Parameters<typeof checkedAt>[0][]): Date | null {
  let max = 0;
  for (const r of rows) {
    const d = checkedAt(r);
    if (d && d.getTime() > max) max = d.getTime();
  }
  return max ? new Date(max) : null;
}

export const checkedText = (rows: Parameters<typeof checkedAt>[0][]) => {
  const d = newestCheck(rows);
  return d
    ? `Fiyatlar son olarak ${trDate(d)} tarihinde kontrol edildi. Kesin fiyat için operatörün resmi sayfası esastır.`
    : "Fiyatlar henüz yeniden doğrulanmadı; başvuru öncesi operatörün resmi sayfasından kontrol edin.";
};

// ── /ev-interneti-fiyatlari ──────────────────────────────────────────────────

export function pricesMeta(pkgs: PkgRow[], now: Date = new Date()) {
  const ops = operatorSummaries(pkgs);
  const month = monthLabel(now);
  const min = Math.min(...pkgs.map((p) => p.priceMonthly));
  const max = Math.max(...pkgs.map((p) => p.priceMonthly));
  return {
    h1: `Ev İnterneti Fiyatları — ${month}`,
    title: `Ev İnterneti Fiyatları ${month} — Güncel Liste${SITE_SUFFIX}`,
    description: fitDesc(
      `${month} ev interneti fiyatları: ${ops.length} operatör, ${pkgs.length} paket, aylık ${tl(min)} – ${tl(
        max
      )}. Operatöre ve hız kademesine göre en düşük fiyatlar, son kontrol tarihiyle.`
    ),
  };
}

export function pricesSummary(pkgs: PkgRow[], now: Date = new Date()): string {
  const ops = operatorSummaries(pkgs);
  const cheapest = pkgs.reduce((a, b) => (a.priceMonthly <= b.priceMonthly ? a : b));
  const max = Math.max(...pkgs.map((p) => p.priceMonthly));
  return (
    `${monthLabel(now)} listesinde ${ops.length} operatörün ${pkgs.length} ev interneti paketi yer alıyor. ` +
    `Aylık ücretler ${tl(cheapest.priceMonthly)} ile ${tl(max)} arasında; en düşük fiyatlı paket ` +
    `${fullName(cheapest.operator, cheapest.name)} (${tl(cheapest.priceMonthly)}/ay, ${speedText(cheapest.downloadSpeed)}).`
  );
}

// ── /karsilastir/{a}-vs-{b} ──────────────────────────────────────────────────

/** Yayınlanan karşılaştırma çiftleri (kanonik sırada) */
export function comparePairs(pkgs: PkgRow[]): [string, string][] {
  const slugs = operatorSummaries(pkgs).map((o) => o.slug); // alfabetik
  const out: [string, string][] = [];
  for (let i = 0; i < slugs.length; i++) for (let j = i + 1; j < slugs.length; j++) out.push([slugs[i], slugs[j]]);
  return out;
}

export type CompareModel<T extends PkgRow = PkgRow> = {
  a: OperatorSummary<T>;
  b: OperatorSummary<T>;
  tiers: SpeedTier<T>[];
  /** İki tarafta da paketi olan hız kademeleri için tek cümlelik fark */
  shared: string[];
};

export function compareModel<T extends PkgRow>(aSlug: string, bSlug: string, pkgs: T[]): CompareModel<T> | null {
  const ops = operatorSummaries(pkgs);
  const a = ops.find((o) => o.slug === aSlug);
  const b = ops.find((o) => o.slug === bSlug);
  if (!a || !b || a.slug === b.slug) return null;
  const tiers = speedTiers(pkgs.filter((p) => p.operatorSlug === a.slug || p.operatorSlug === b.slug));
  const shared = tiers
    .filter((t) => t.cells[a.slug] && t.cells[b.slug])
    .map((t) => {
      const pa = t.cells[a.slug].priceMonthly;
      const pb = t.cells[b.slug].priceMonthly;
      const head = `${t.label}: ${a.name} ${tl(pa)}/ay, ${b.name} ${tl(pb)}/ay`;
      return pa === pb ? `${head} (aynı fiyat).` : `${head} (fark ${tl(Math.abs(pa - pb))}; düşük olan ${pa < pb ? a.name : b.name}).`;
    });
  return { a, b, tiers, shared };
}

export function compareMeta(m: CompareModel) {
  const pair = `${m.a.name} ve ${m.b.name}`;
  return {
    h1: `${m.a.name} ve ${m.b.name} Ev İnterneti Karşılaştırması`,
    title: fitTitle(`${m.a.name} vs ${m.b.name}`, [` Ev İnterneti Fiyatları${SITE_SUFFIX}`, ` Ev İnterneti${SITE_SUFFIX}`, SITE_SUFFIX]),
    description: fitDesc(
      `${pair} ev interneti paketleri yan yana: en düşük aylık ücret ${tl(m.a.min)} ve ${tl(m.b.min)}. Hız kademesine göre fiyat, taahhüt süresi ve modem bilgisi; yalnız rakamlar.`
    ),
  };
}

const commitText = (o: OperatorSummary) =>
  o.commitments.map((c) => (c ? `${c} ay` : "taahhütsüz")).join(", ");

/** Yan yana özet tablosu — satır: [başlık, A değeri, B değeri] */
export function compareRows(m: CompareModel): [string, string, string][] {
  const col = (f: (o: OperatorSummary) => string): [string, string] => [f(m.a), f(m.b)];
  const cheap = (o: OperatorSummary) => o.cheapest;
  return [
    ["Listelenen paket sayısı", ...col((o) => String(o.count))],
    ["En düşük aylık ücret", ...col((o) => tl(o.min))],
    ["En yüksek aylık ücret", ...col((o) => tl(o.max))],
    ["En ucuz paket", ...col((o) => fullName(o.name, cheap(o).name))],
    ["En ucuz paketin hızı", ...col((o) => speedText(cheap(o).downloadSpeed))],
    [
      "En ucuz paketin taahhüdü",
      ...col((o) => {
        const c = commitmentCost(cheap(o));
        return c ? `${c.months} ay (toplam ${tl(c.total)})` : "Taahhütsüz";
      }),
    ],
    ["En yüksek hız", ...col((o) => (o.maxSpeed > 0 ? `${o.maxSpeed} Mbps` : speedText(0)))],
    ["Taahhüt seçenekleri", ...col(commitText)],
    ["Modem dahil paket", ...col((o) => `${o.modemCount} / ${o.count}`)],
  ];
}

// ── İç bağlantılar (yalnız yayındaki sayfalara) ─────────────────────────────

export type PageLink = { href: string; label: string };

/** Paket detayından: fiyat özeti, operatör karşılaştırmaları, (varsa) fiyat geçmişi */
export function pkgRelated(p: PkgRow, pkgs: PkgRow[], liveHistory: Iterable<string>): PageLink[] {
  const ops = operatorSummaries(pkgs);
  const hist = new Set(liveHistory);
  return [
    { href: PRICES_PATH, label: `Ev interneti fiyatları — ${monthLabel()}` },
    ...ops
      .filter((o) => o.slug !== p.operatorSlug && ops.some((x) => x.slug === p.operatorSlug))
      .map((o) => ({ href: comparePath(p.operatorSlug, o.slug), label: `${p.operator} ve ${o.name} karşılaştırması` })),
    ...(hist.has(p.operatorSlug) ? [{ href: historyPath(p.operatorSlug), label: `${p.operator} fiyat geçmişi` }] : []),
    { href: "/paket-karsilastir", label: "Tüm ev interneti paketleri" },
  ];
}

export function mobileRelated(t: MobileRow, liveHistory: Iterable<string>): PageLink[] {
  const hist = new Set(liveHistory);
  return [
    ...(hist.has(t.operatorSlug) ? [{ href: historyPath(t.operatorSlug), label: `${t.operator} fiyat geçmişi` }] : []),
    { href: "/mobil-tarifeler", label: "Tüm mobil tarifeler" },
  ];
}

const compareLinks = (pkgs: PkgRow[], skip?: string): PageLink[] => {
  const ops = operatorSummaries(pkgs);
  const nm = (slug: string) => ops.find((o) => o.slug === slug)?.name ?? slug;
  return comparePairs(pkgs)
    .map(([a, b]) => ({ href: comparePath(a, b), label: `${nm(a)} ve ${nm(b)} karşılaştırması` }))
    .filter((l) => l.href !== skip);
};

const historyLinks = (live: { slug: string; name: string }[], only?: string[]): PageLink[] =>
  live
    .filter((o) => !only || only.includes(o.slug))
    .map((o) => ({ href: historyPath(o.slug), label: `${o.name} fiyat geçmişi` }));

/** Fiyat özeti sayfasından: tüm karşılaştırmalar + yayındaki fiyat geçmişi sayfaları */
export function pricesRelated(pkgs: PkgRow[], liveHistory: { slug: string; name: string }[]): PageLink[] {
  return [...compareLinks(pkgs), ...historyLinks(liveHistory), { href: "/paket-karsilastir", label: "Tüm ev interneti paketleri (filtreli liste)" }];
}

/** Karşılaştırma sayfasından: fiyat özeti, iki operatörün (varsa) fiyat geçmişi, diğer karşılaştırmalar */
export function compareRelated(m: CompareModel, pkgs: PkgRow[], liveHistory: { slug: string; name: string }[]): PageLink[] {
  return [
    { href: PRICES_PATH, label: `Ev interneti fiyatları — ${monthLabel()}` },
    ...historyLinks(liveHistory, [m.a.slug, m.b.slug]),
    ...compareLinks(pkgs, comparePath(m.a.slug, m.b.slug)),
  ];
}

/** Fiyat geçmişi sayfasından */
export function historyRelated(operatorSlug: string, pkgs: PkgRow[], hasMobile: boolean): PageLink[] {
  const hasNet = pkgs.some((p) => p.operatorSlug === operatorSlug);
  return [
    ...(hasNet ? [{ href: PRICES_PATH, label: `Ev interneti fiyatları — ${monthLabel()}` }] : []),
    ...compareLinks(pkgs).filter((l) => l.href.slice("/karsilastir/".length).split("-vs-").includes(operatorSlug)),
    ...(hasNet ? [{ href: "/paket-karsilastir", label: "Tüm ev interneti paketleri" }] : []),
    ...(hasMobile ? [{ href: "/mobil-tarifeler", label: "Tüm mobil tarifeler" }] : []),
  ];
}

/** Resmi kaynak bağlantısı yalnız http(s) ise gösterilir */
export const officialLink = (row: { officialUrl?: string | null }) =>
  row.officialUrl && /^https?:\/\//i.test(row.officialUrl) ? row.officialUrl : null;

export const OFFICIAL_REL = "nofollow noopener";

export { checkedLabel, speedText };
