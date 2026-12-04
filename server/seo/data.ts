/**
 * Sunucu tarafı SEO içeriği için veri katmanı.
 * Sonuçlar önbelleklenir; botlar DB'yi yormaz.
 */
import { db } from "../../drizzle/db";
import { packages, mobileTariffs, blogPosts } from "../../drizzle/schema";
import { eq, asc, desc } from "drizzle-orm";
import { LANDINGS, filterPackages, filterMobile, type Landing } from "../../shared/landings";
import { applyCampaignRules } from "../../shared/campaign";

const TTL = 5 * 60 * 1000;

export type Pkg = typeof packages.$inferSelect;
export type Mobile = typeof mobileTariffs.$inferSelect;
export type Post = typeof blogPosts.$inferSelect;

/**
 * Liste önbelleği — util.ts memoize'ın hatayı da saklayan sürümünün yerine.
 *
 * Eskiden sorgu `catch { return [] }` ile sarılıydı ve BOŞ sonuç 5 dakika
 * önbellekte kalıyordu: açılıştaki tek bir veritabanı hatası (ör. tablo
 * henüz oluşmamış) 5 dakika boyunca boş sayfa + boş sitemap demekti.
 * Artık yalnız BAŞARILI sonuç saklanır; hatada varsa son iyi değer, yoksa
 * boş liste döner ve bir sonraki istek yeniden dener. Eşzamanlı istekler tek
 * sorguyu paylaşır (inflight), hata hâlinde de DB'ye yüklenilmez.
 */
function cachedList<T>(label: string, fn: () => Promise<T[]>, ttlMs: number) {
  let value: T[] | null = null;
  let expires = 0;
  let inflight: Promise<T[]> | null = null;

  return async (): Promise<T[]> => {
    if (value !== null && Date.now() < expires) return value;
    if (inflight) return inflight;

    inflight = fn()
      .then((v) => {
        value = v;
        expires = Date.now() + ttlMs;
        return v;
      })
      .catch((err) => {
        console.warn(`[seo] ${label} okunamadı (önbelleğe alınmadı):`, (err as Error).message.split("\n")[0]);
        return value ?? [];
      })
      .finally(() => {
        inflight = null;
      });

    return inflight;
  };
}

// Kampanya kuralları okuma anında uygulanır (shared/campaign.ts): açık bitişi
// geçmiş satır gizlenir, süresi geçmiş kampanya cümlesi features'tan çıkar.
// /api/packages ve /api/mobile ile AYNI kural — bot ve kullanıcı aynı listeyi görür.
export const getPackages = cachedList<Pkg>(
  "paketler",
  async () =>
    applyCampaignRules(
      await db.select().from(packages).where(eq(packages.isActive, true)).orderBy(asc(packages.priceMonthly))
    ),
  TTL
);

export const getMobile = cachedList<Mobile>(
  "mobil tarifeler",
  async () =>
    applyCampaignRules(
      await db
        .select()
        .from(mobileTariffs)
        .where(eq(mobileTariffs.isActive, true))
        .orderBy(asc(mobileTariffs.priceMonthly))
    ),
  TTL
);

export const getPosts = cachedList<Post>(
  "rehber yazıları",
  () => db.select().from(blogPosts).where(eq(blogPosts.isPublished, true)).orderBy(desc(blogPosts.createdAt)),
  TTL
);

export async function getPostBySlug(slug: string): Promise<Post | null> {
  try {
    const [row] = await db.select().from(blogPosts).where(eq(blogPosts.slug, slug));
    return row ?? null;
  } catch {
    return null;
  }
}

/** Sayfa metinlerinde kullanılan özetler */
export function summarize(pkgs: Pkg[]) {
  if (!pkgs.length) return null;
  const prices = pkgs.map((p) => p.priceMonthly);
  const speeds = pkgs.map((p) => p.downloadSpeed);
  const operators = [...new Set(pkgs.map((p) => p.operator))];
  return {
    count: pkgs.length,
    minPrice: Math.min(...prices),
    maxPrice: Math.max(...prices),
    maxSpeed: Math.max(...speeds),
    operators,
    cheapest: pkgs.reduce((a, b) => (a.priceMonthly <= b.priceMonthly ? a : b)),
  };
}

export function summarizeMobile(rows: Mobile[]) {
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

/** Açılış sayfasının listesi — istemcideki Landing.tsx ile AYNI süzgeç */
export async function landingRows(l: Landing): Promise<(Pkg | Mobile)[]> {
  return l.kind === "internet" ? filterPackages(l, await getPackages()) : filterMobile(l, await getMobile());
}

/**
 * Verisi olan açılış sayfaları. Boş sayfa 404 döner; ona iç bağlantı ve
 * sitemap satırı verilmez.
 */
export async function liveLandings(): Promise<Set<string>> {
  const [pkgs, mob] = await Promise.all([getPackages(), getMobile()]);
  return new Set(
    LANDINGS.filter((l) =>
      l.kind === "internet" ? filterPackages(l, pkgs).length > 0 : filterMobile(l, mob).length > 0
    ).map((l) => l.path)
  );
}

/** Kayıtların GERÇEK son değişim zamanı (fiyat güncellemesi / tarama) */
export function lastChanged(rows: { updatedAt: Date | string; lastScrapedAt?: Date | string | null }[]): Date | null {
  let max = 0;
  for (const r of rows) {
    for (const d of [r.updatedAt, r.lastScrapedAt]) {
      const t = d ? new Date(d).getTime() : 0;
      if (Number.isFinite(t) && t > max) max = t;
    }
  }
  return max ? new Date(max) : null;
}
