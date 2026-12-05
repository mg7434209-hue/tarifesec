/**
 * Operatör sayfalarından yapılandırılmış paket kaydı çıkarımı.
 *
 * TASARIM KURALI — konuma göre eşleştirme YOK.
 * Eski sürüm `prices[i]` ile `dbPackages[i]`'yi eşleştiriyordu; sayfaya bir
 * kampanya kutusu eklendiğinde tüm fiyatlar kayıyor ve yanlış fiyat emin
 * biçimde yayınlanıyordu. Artık her kayıt kendi HIZ bilgisini taşır ve
 * veritabanı satırıyla hız üzerinden eşleşir. Hız okunamıyorsa kayıt atılır.
 */

export type ScrapedPackage = {
  /** Mbps — veritabanı eşleşmesinin anahtarı */
  speed: number;
  /** Aylık ₺ */
  price: number;
  /** Ham metin — günlük/hata ayıklama için */
  raw?: string;
};

const MIN_PRICE = 100;
const MAX_PRICE = 10_000;
const MIN_SPEED = 1;
const MAX_SPEED = 10_000;

const toInt = (s: string) => parseInt(s.replace(/[^\d]/g, ""), 10);

/**
 * Türkçe yazılmış fiyat: "949,90 TL" · "1.145,00 ₺" · "950 TL" · "1.350TL".
 * Binlik ayırıcı nokta, kuruş ayırıcı virgül ("949.90" yazımı da tanınır).
 * Baştaki (?<![\d.,]) koruması sayının ORTASINDAN eşleşmeyi engeller: eski
 * ifade "949,90 TL"de yalnız "90 TL"yi görüyor, 100'ün altında diye eliyordu.
 */
const PRICE_RE = /(?<![\d.,])(\d{1,3}(?:\.\d{3})+|\d{2,5})(?:[.,](\d{1,2}))?(?!\d)\s*(?:TL|₺)/gi;

/** Tam lira + kuruş → en yakın tam lira (949,90 → 950; seed verisiyle aynı kural). */
const toLira = (whole: string, kurus?: string) => {
  const lira = parseInt(whole.replace(/\./g, ""), 10);
  const k = kurus ? parseInt(kurus.padEnd(2, "0"), 10) : 0;
  return Math.round(lira + k / 100);
};

/** Metindeki fiyatları sırasıyla döndürür (aralık süzgeci uygulanmaz). */
export function parsePrices(text: string): number[] {
  return [...text.matchAll(PRICE_RE)].map((m) => toLira(m[1], m[2])).filter(Number.isFinite);
}

/** JSON-LD fiyat alanı: sayı, "949.90" ya da "949,90" / "1.145,00" olabilir. */
function ldPrice(v: unknown): number {
  if (typeof v === "number") return v;
  if (typeof v !== "string") return NaN;
  const t = v.trim();
  if (/^\d+(\.\d+)?$/.test(t)) return Number(t);
  // Türkçe yazım: binlik nokta, kuruş virgül
  if (/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+,\d{1,2}$/.test(t)) return Number(t.replace(/\./g, "").replace(",", "."));
  return NaN;
}

const plausible = (r: ScrapedPackage) =>
  Number.isFinite(r.speed) && Number.isFinite(r.price) &&
  r.speed >= MIN_SPEED && r.speed <= MAX_SPEED &&
  r.price >= MIN_PRICE && r.price <= MAX_PRICE;

/** Aynı hız birden çok kez geçtiyse ve fiyatlar çelişiyorsa ikisini de at. */
function dedupe(records: ScrapedPackage[]): ScrapedPackage[] {
  const bySpeed = new Map<number, ScrapedPackage[]>();
  for (const r of records) {
    if (!bySpeed.has(r.speed)) bySpeed.set(r.speed, []);
    bySpeed.get(r.speed)!.push(r);
  }

  const out: ScrapedPackage[] = [];
  for (const [speed, list] of bySpeed) {
    const prices = [...new Set(list.map((l) => l.price))];
    if (prices.length === 1) out.push({ speed, price: prices[0], raw: list[0].raw });
    // çelişkili fiyat → belirsiz, atla
  }
  return out;
}

/**
 * Hız ve fiyatı AYNI metin bloğu içinde arayan genel çıkarıcı.
 *
 * Sayfa yapıları değiştiği için tek bir seçiciye bağlanmak yerine, "…Mbps…"
 * ve "…TL/₺…" ifadelerinin birbirine yakın geçtiği pencereleri tarar.
 * Yakınlık penceresi dar tutulur; aksi hâlde alakasız sayılar eşleşir.
 */
export function extractByProximity(html: string, windowChars = 400): ScrapedPackage[] {
  // Etiketleri boşluğa çevir, metni sadeleştir
  const text = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ");

  const speedRe = /(\d{1,4})\s*(?:mbps|mbit|mb\/s)/gi;
  const records: ScrapedPackage[] = [];

  for (const m of text.matchAll(speedRe)) {
    const speed = toInt(m[1]);
    const start = m.index ?? 0;
    const slice = text.slice(start, start + windowChars);

    // Penceredeki ilk makul fiyat
    const priceMatch = parsePrices(slice).find((p) => p >= MIN_PRICE && p <= MAX_PRICE);

    if (priceMatch !== undefined) {
      records.push({ speed, price: priceMatch, raw: slice.slice(0, 120).trim() });
    }
  }

  return dedupe(records.filter(plausible));
}

/**
 * Yapılandırılmış veri çıkarıcı — sayfa JSON-LD veya data-* öznitelikleri
 * taşıyorsa bu çok daha güvenilirdir; önce bu denenir.
 */
export function extractFromJsonLd(html: string): ScrapedPackage[] {
  const records: ScrapedPackage[] = [];
  const blocks = [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)];

  for (const b of blocks) {
    let data: unknown;
    try {
      data = JSON.parse(b[1].trim());
    } catch {
      continue;
    }

    const walk = (node: any): void => {
      if (!node || typeof node !== "object") return;
      if (Array.isArray(node)) return node.forEach(walk);

      const price = ldPrice(node?.offers?.price ?? node?.offers?.lowPrice ?? node?.price);
      const nameish = `${node?.name ?? ""} ${node?.description ?? ""}`;
      const speedMatch = nameish.match(/(\d{1,4})\s*(?:mbps|mbit)/i);

      if (Number.isFinite(price) && speedMatch) {
        records.push({ speed: toInt(speedMatch[1]), price: Math.round(price), raw: nameish.slice(0, 120) });
      }

      for (const v of Object.values(node)) walk(v);
    };

    walk(data);
  }

  return dedupe(records.filter(plausible));
}

/** Önce JSON-LD, boşsa yakınlık taraması. */
export function extractPackages(html: string): ScrapedPackage[] {
  const structured = extractFromJsonLd(html);
  if (structured.length) return structured;
  return extractByProximity(html);
}

/**
 * Birden çok sayfadan çıkan kayıtları birleştirir. Aynı hız farklı sayfalarda
 * FARKLI fiyatla geçiyorsa (ör. taahhütlü ve taahhütsüz sayfa) hangisinin
 * veritabanındaki satıra ait olduğu bilinemez → o hız tümden atlanır.
 */
export function mergeScraped(lists: ScrapedPackage[][]): ScrapedPackage[] {
  return dedupe(lists.flat().filter(plausible));
}
