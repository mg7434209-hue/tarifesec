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

/** Veritabanı okunamadığında (DataUnavailable) istemciye söylenen bekleme süresi — SSR ve API ortak */
export const RETRY_AFTER_SECONDS = 120;

export type Pkg = typeof packages.$inferSelect;
export type Mobile = typeof mobileTariffs.$inferSelect;
export type Post = typeof blogPosts.$inferSelect;

/**
 * Veritabanı ERİŞİLEMİYOR ve gösterilecek son iyi veri de yok.
 *
 * "Kayıt yok" (boş liste / null) ile KARIŞTIRILMAZ: kayıt yoksa sayfa 404
 * döner; veritabanı hatasında render.ts bunu 503 + Retry-After'a çevirir
 * (noindex yok) ve /sitemap.xml eksik liste yayınlamak yerine 503 döner.
 * Aksi hâlde kısa bir kesinti, yazıların dizinden düşmesine yol açardı.
 */
export class DataUnavailable extends Error {
  constructor(label: string, cause?: unknown) {
    super(`veri okunamadı: ${label}`);
    this.name = "DataUnavailable";
    if (cause !== undefined) (this as any).cause = cause;
  }
}

/**
 * DATABASE_URL hiç tanımlı değilse bu geçici bir kesinti değil, kurulum
 * eksiğidir (ve testler veritabanısız çalışır): eski davranış korunur,
 * listeler boş döner. Tanımlıyken sorgu hatası DataUnavailable'dır.
 */
export const dbConfigured = () => Boolean(process.env.DATABASE_URL);

const invalidators: (() => void)[] = [];

/** Önbelleğini invalidateData() ile birlikte boşaltmak isteyen modüller kaydolur */
export function onInvalidate(fn: () => void): void {
  if (!invalidators.includes(fn)) invalidators.push(fn);
}

/**
 * Yönetim panelinden fiyat/satır değişince çağrılır: liste ve fiyat geçmişi
 * önbellekleri SÜRESİ DOLMUŞ sayılır, bir sonraki istek veritabanından okur
 * (istemci yeni fiyatı gösterirken SSR 5 dakika eskisini göstermesin).
 * Son iyi değer silinmez — o anda veritabanı hatası olursa yine o kullanılır.
 */
export function invalidateData(): void {
  for (const fn of invalidators) {
    try {
      fn();
    } catch {
      /* önbellek temizliği yanıtı bozmasın */
    }
  }
}

export type CachedList<T> = (() => Promise<T[]>) & {
  /** Son başarılı değer (süresi dolmuş olabilir) ya da null */
  peek(): T[] | null;
  /**
   * Son iyi değeri elle yazar (süresi DOLMUŞ olarak: sıradaki okuma yine
   * veritabanını dener). Testler için; null önbelleği boşaltır.
   */
  prime(rows: T[] | null): void;
};

/**
 * Liste önbelleği.
 *
 * Yalnız BAŞARILI sonuç saklanır. Hatada: varsa SON İYİ değer döner (süresi
 * dolmuş olsa da); hiç yoksa DataUnavailable fırlatılır — boş liste DÖNMEZ
 * (boş liste "kayıt yok" demektir ve 404 + küçülmüş sitemap üretir).
 * Eşzamanlı istekler tek sorguyu paylaşır (inflight).
 */
export function cachedList<T>(label: string, fn: () => Promise<T[]>, ttlMs: number): CachedList<T> {
  let value: T[] | null = null;
  let expires = 0;
  let inflight: Promise<T[]> | null = null;

  const get = async (): Promise<T[]> => {
    if (value !== null && Date.now() < expires) return value;
    if (inflight) return inflight;

    inflight = fn()
      .then((v) => {
        value = v;
        expires = Date.now() + ttlMs;
        return v;
      })
      .catch((err) => {
        console.warn(`[seo] ${label} okunamadı (önbelleğe alınmadı):`, String((err as Error)?.message ?? err).split("\n")[0]);
        if (value !== null) return value; // son bilinen iyi veri
        if (!dbConfigured()) return [];
        throw new DataUnavailable(label, err);
      })
      .finally(() => {
        inflight = null;
      });

    return inflight;
  };

  onInvalidate(() => {
    expires = 0;
  });
  return Object.assign(get, {
    peek: () => value,
    prime: (rows: T[] | null) => {
      value = rows;
      expires = 0;
    },
  });
}

// Kampanya kuralları okuma anında uygulanır (shared/campaign.ts): açık bitişi
// geçmiş satır gizlenir, süresi geçmiş kampanya cümlesi features'tan çıkar.
// /api/packages ve /api/mobile ile AYNI kural ve AYNI sıra (fiyat artan, eşitlikte
// id) — bot ve kullanıcı aynı listeyi aynı sırada görür.
export const getPackages = cachedList<Pkg>(
  "paketler",
  async () =>
    applyCampaignRules(
      await db
        .select()
        .from(packages)
        .where(eq(packages.isActive, true))
        .orderBy(asc(packages.priceMonthly), asc(packages.id))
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
        .orderBy(asc(mobileTariffs.priceMonthly), asc(mobileTariffs.id))
    ),
  TTL
);

export const getPosts = cachedList<Post>(
  "rehber yazıları",
  () => db.select().from(blogPosts).where(eq(blogPosts.isPublished, true)).orderBy(desc(blogPosts.createdAt)),
  TTL
);

/**
 * Tek yazı. null = yazı GERÇEKTEN yok (404). Sorgu hatasında son iyi yazı
 * listesine bakılır; orada da yoksa DataUnavailable (503) — "bulunamadı" değil.
 */
export async function getPostBySlug(
  slug: string,
  query: (slug: string) => Promise<Post | undefined> = async (s) =>
    (await db.select().from(blogPosts).where(eq(blogPosts.slug, s)))[0]
): Promise<Post | null> {
  try {
    return (await query(slug)) ?? null;
  } catch (err) {
    const known = getPosts.peek();
    if (known) return known.find((p) => p.slug === slug) ?? null;
    if (!dbConfigured()) return null;
    throw new DataUnavailable("rehber yazısı", err);
  }
}

/** Sayfa metinlerinde kullanılan özetler — shared/copy.ts (istemciyle ortak) */
export { summarize, summarizeMobile } from "../../shared/copy";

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
