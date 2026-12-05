/**
 * Veriden üretilen sayfaların veri kaynağı.
 *
 * Paket/tarife listeleri server/seo/data.ts'ten (isActive + kampanya kuralları
 * uygulanmış, önbellekli), fiyat geçmişi server/priceHistory.ts'ten gelir.
 * Geçmiş sorguları burada 5 dakika önbelleklenir (botlar DB'yi yormasın);
 * hata önbelleğe alınmaz; son iyi değer varsa o döner, yoksa DataUnavailable
 * fırlatılır (boş liste 'kayıt yok' demektir).
 *
 * `sources` nesnesi testlerde sahte veriyle değiştirilebilir (DB gerekmez);
 * değiştirdikten sonra __resetPageCaches() çağrılır.
 */
import { getPackages, getMobile, onInvalidate, dbConfigured, DataUnavailable, type Pkg, type Mobile } from "../data";
import { historyFor, historyForOperator, type PriceTable } from "../../priceHistory";
import type { PriceHistoryRow } from "../../../drizzle/schema";
import { isRealChange, operatorSummaries, type PriceEvent } from "../../../shared/pages";
import { validOperatorSlug } from "../../../shared/slug";

export const sources = {
  packages: (): Promise<Pkg[]> => getPackages(),
  mobile: (): Promise<Mobile[]> => getMobile(),
  itemHistory: (table: PriceTable, id: number): Promise<PriceHistoryRow[]> => historyFor(table, id),
  operatorHistory: (slug: string): Promise<PriceHistoryRow[]> => historyForOperator(slug, { limit: 500 }),
};

const TTL = 5 * 60 * 1000;
const MAX_KEYS = 500;
const cache = new Map<string, { value: PriceHistoryRow[]; expires: number }>();

export function __resetPageCaches(): void {
  cache.clear();
}

// Yönetim panelinden fiyat değişince (data.ts invalidateData) geçmiş de yeniden
// okunur. Değer silinmez, yalnız süresi doldurulur: o an veritabanı hatası
// olursa son iyi değer kullanılabilsin.
onInvalidate(() => {
  for (const hit of cache.values()) hit.expires = 0;
});

async function cached(key: string, fn: () => Promise<PriceHistoryRow[]>): Promise<PriceHistoryRow[]> {
  const hit = cache.get(key);
  if (hit && Date.now() < hit.expires) return hit.value;
  try {
    const value = await fn();
    if (cache.size >= MAX_KEYS) cache.clear();
    cache.set(key, { value, expires: Date.now() + TTL });
    return value;
  } catch (err) {
    console.warn(`[sayfalar] fiyat geçmişi okunamadı (${key}):`, (err as Error).message.split("\n")[0]);
    if (hit) return hit.value; // son bilinen iyi veri
    if (!dbConfigured()) return [];
    // "Kayıt yok" değil "okunamadı": sayfa 404 yerine 503 döner (render.ts)
    throw new DataUnavailable(`fiyat geçmişi (${key})`, err);
  }
}

/** Tek satırın geçmişi — eskiden yeniye */
export const itemHistory = (table: PriceTable, id: number) =>
  cached(`${table}:${id}`, () => sources.itemHistory(table, id));

/**
 * Operatörün YAYINDAKİ (aktif) satırlarına ait fiyat olayları — yeniden eskiye.
 * Pasif/kaldırılmış satırların geçmişi sayfaya ve API'ye çıkmaz.
 */
export async function operatorEvents(slug: string): Promise<PriceHistoryRow[]> {
  if (!validOperatorSlug(slug)) return [];
  const [pkgs, mob, events] = await Promise.all([
    sources.packages(),
    sources.mobile(),
    cached(`op:${slug}`, () => sources.operatorHistory(slug)),
  ]);
  const active = {
    packages: new Set(pkgs.filter((p) => p.operatorSlug === slug).map((p) => p.id)),
    mobile: new Set(mob.filter((t) => t.operatorSlug === slug).map((t) => t.id)),
  };
  return events.filter((e) => (e.itemTable === "packages" ? active.packages : e.itemTable === "mobile" ? active.mobile : null)?.has(e.itemId));
}

/** Yayındaki satırı olan tüm operatörler (ev interneti + mobil) */
export async function allOperators(): Promise<{ slug: string; name: string }[]> {
  const [pkgs, mob] = await Promise.all([sources.packages(), sources.mobile()]);
  const by = new Map<string, string>();
  for (const r of [...pkgs, ...mob]) if (validOperatorSlug(r.operatorSlug) && !by.has(r.operatorSlug)) by.set(r.operatorSlug, r.operator);
  return [...by.entries()].map(([slug, name]) => ({ slug, name })).sort((a, b) => a.slug.localeCompare(b.slug));
}

/**
 * Fiyat geçmişi sayfası YAYINDA olan operatörler: en az bir GERÇEK fiyat
 * değişimi kaydı olanlar (yalnız başlangıç kaydı = ince içerik → sayfa yok).
 */
export async function liveHistoryOperators(): Promise<{ slug: string; name: string; lastChange: Date }[]> {
  const out: { slug: string; name: string; lastChange: Date }[] = [];
  for (const op of await allOperators()) {
    const real = (await operatorEvents(op.slug)).filter((e) => isRealChange(e as PriceEvent));
    if (real.length) out.push({ ...op, lastChange: new Date(real[0].changedAt) });
  }
  return out;
}

export { operatorSummaries };
export type { Pkg, Mobile };
