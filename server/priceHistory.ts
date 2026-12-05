/**
 * Fiyat geçmişi — price_history tablosunun TEK yazarı ve okuyucusu.
 *
 * Her fiyat değişimi (tarayıcı, data-updates, admin) bir satır ekler; satır
 * silinmez/güncellenmez. Tablo server/bootstrap.ts ensureCoreTables'ta
 * oluşturulur. Geçmişi olmayan satırlar açılışta mevcut fiyatla bir
 * 'baslangic' kaydı alır (seedPriceHistory).
 *
 * recordPrice HATA FIRLATMAZ: geçmiş yazılamadı diye fiyat güncellemesi ya da
 * admin isteği başarısız olmamalı.
 */
import { db } from "../drizzle/db";
import { priceHistory, type PriceHistoryRow } from "../drizzle/schema";
import { and, asc, desc, eq, sql } from "drizzle-orm";

export type PriceTable = "packages" | "mobile";
export type PriceSource = "scraper" | "data-update" | "admin" | "baslangic";

export type PriceEvent = {
  table: PriceTable;
  itemId: number;
  operatorSlug: string;
  name: string;
  price: number;
  /** Aynı ürünün önceki fiyatı; ilk kayıt ya da ürün değiştiyse null */
  previousPrice?: number | null;
  source: PriceSource;
  /** Verilmezse şimdi */
  changedAt?: Date;
};

/**
 * Fiyat değişince satıra yazılacak rozet alanları — admin uçları
 * (/api/admin/package|mobile) ve genel PUT uçları (/api/packages|mobile/:id)
 * AYNI kuralı kullanır. Fiyat verilmemişse, geçersizse ya da AYNIYSA null:
 * alanlara dokunulmaz ve price_history kaydı yazılmaz.
 */
export function priceChangeFields(
  currentPrice: number,
  nextPrice: unknown
): { previousPrice: number; priceChanged: true; priceChangeDirection: "up" | "down" } | null {
  if (nextPrice == null || nextPrice === "") return null;
  const next = Number(nextPrice);
  if (!Number.isFinite(next) || !Number.isFinite(currentPrice) || next === currentPrice) return null;
  return { previousPrice: currentPrice, priceChanged: true, priceChangeDirection: next > currentPrice ? "up" : "down" };
}

/** Fiyat olayını yazar. Başarısızsa günlüğe yazar ve false döner; fırlatmaz. */
export async function recordPrice(e: PriceEvent): Promise<boolean> {
  try {
    if (!Number.isFinite(e.itemId) || !Number.isFinite(e.price)) return false;
    await db.insert(priceHistory).values({
      itemTable: e.table,
      itemId: e.itemId,
      operatorSlug: e.operatorSlug,
      name: e.name,
      price: Math.round(e.price),
      previousPrice: e.previousPrice == null ? null : Math.round(e.previousPrice),
      source: e.source,
      ...(e.changedAt ? { changedAt: e.changedAt } : {}),
    });
    return true;
  } catch (err) {
    console.error(`[fiyat-gecmisi] yazılamadı (${e.table}#${e.itemId}):`, (err as Error).message);
    return false;
  }
}

/** Tek bir paketin/tarifenin geçmişi — eskiden yeniye. */
export async function historyFor(table: PriceTable, id: number): Promise<PriceHistoryRow[]> {
  return db
    .select()
    .from(priceHistory)
    .where(and(eq(priceHistory.itemTable, table), eq(priceHistory.itemId, id)))
    .orderBy(asc(priceHistory.changedAt), asc(priceHistory.id));
}

/**
 * Bir operatörün tüm fiyat olayları — yeniden eskiye. `table` verilirse yalnız
 * o tablo (ev interneti / mobil). `limit` varsayılanı 200.
 */
export async function historyForOperator(
  operatorSlug: string,
  opts: { table?: PriceTable; limit?: number } = {}
): Promise<PriceHistoryRow[]> {
  const where = opts.table
    ? and(eq(priceHistory.operatorSlug, operatorSlug), eq(priceHistory.itemTable, opts.table))
    : eq(priceHistory.operatorSlug, operatorSlug);
  return db
    .select()
    .from(priceHistory)
    .where(where)
    .orderBy(desc(priceHistory.changedAt), desc(priceHistory.id))
    .limit(Math.max(1, Math.min(opts.limit ?? 200, 1000)));
}

/**
 * Geçmişi HİÇ olmayan aktif satırlara mevcut fiyatla 'baslangic' kaydı ekler
 * (changed_at = satırın updated_at'i). İdempotent: ikinci çalıştırmada
 * eklenecek satır kalmaz. Eklenen kayıt sayısını döndürür.
 */
export async function seedPriceHistory(): Promise<number> {
  const count = (r: any) => Number(r?.rowCount ?? 0);
  const a = await db.execute(sql`
    INSERT INTO "price_history" ("item_table", "item_id", "operator_slug", "name", "price", "previous_price", "source", "changed_at")
    SELECT 'packages', p."id", p."operator_slug", p."name", p."price_monthly", NULL, 'baslangic', p."updated_at"
    FROM "packages" p
    WHERE p."is_active" = true
      AND NOT EXISTS (SELECT 1 FROM "price_history" h WHERE h."item_table" = 'packages' AND h."item_id" = p."id")`);
  const b = await db.execute(sql`
    INSERT INTO "price_history" ("item_table", "item_id", "operator_slug", "name", "price", "previous_price", "source", "changed_at")
    SELECT 'mobile', m."id", m."operator_slug", m."name", m."price_monthly", NULL, 'baslangic', m."updated_at"
    FROM "mobile_tariffs" m
    WHERE m."is_active" = true
      AND NOT EXISTS (SELECT 1 FROM "price_history" h WHERE h."item_table" = 'mobile' AND h."item_id" = m."id")`);
  return count(a) + count(b);
}
