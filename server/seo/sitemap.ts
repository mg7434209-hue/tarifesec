/**
 * Site haritası girdileri — sitemap.xml ve IndexNow bildirimi AYNI listeyi
 * kullanır.
 *
 * lastmod KURALI: yalnız GERÇEK değişim tarihi yazılır (paket/tarife/yazı
 * güncellemesi ya da elle tutulan kurumsal/yasal metin tarihi). Tarih
 * bilinmiyorsa <lastmod> HİÇ yazılmaz — eskiden bu durumda sabit bir tarihe
 * düşülüyordu; yanlış tarih, Google'ın sitenin bütün lastmod değerlerine
 * güvenmeyi bırakmasına yol açar.
 *
 * YENİ SAYFA TİPİ (paket detay, karşılaştırma…) bu dosyaya satır EKLEMEZ;
 * kendi modülünden kayıt yapar:
 *
 *   import { registerSitemapSource } from "./seo/sitemap";
 *   registerSitemapSource(async () =>
 *     (await getPackages()).map((p) => ({
 *       path: `/paket/${p.slug}`,
 *       lastmod: p.updatedAt,        // Date | "YYYY-AA-GG" | boş (bilinmiyorsa)
 *       changefreq: "daily",         // isteğe bağlı, varsayılan "weekly"
 *       priority: "0.7",             // isteğe bağlı, varsayılan "0.6"
 *     }))
 *   );
 *
 * Kaynak hata fırlatırsa yalnız o kaynağın satırları düşer; sitemap bozulmaz.
 * Listeye yalnız 200 dönen, indekslenebilir sayfalar yazılmalıdır.
 */
import { SITE, ROUTES } from "./meta";
import { getPosts, getPackages, getMobile, liveLandings, lastChanged, DataUnavailable } from "./data";
import { LANDINGS } from "../../shared/landings";
import { SITE_INFO } from "../../shared/site";

export type SitemapEntry = { loc: string; lastmod?: string; changefreq: string; priority: string };

export type SitemapSourceEntry = {
  /** "/" ile başlayan site içi yol */
  path: string;
  lastmod?: Date | string | null;
  changefreq?: string;
  priority?: string;
};
export type SitemapSource = () => Promise<SitemapSourceEntry[]> | SitemapSourceEntry[];

const sources: SitemapSource[] = [];

export function registerSitemapSource(fn: SitemapSource): void {
  if (!sources.includes(fn)) sources.push(fn);
}

/** Yalnız testler: kayıtlı kaynak dizisi (deneme kaynağını geri çıkarmak için) */
export const sitemapSourcesForTests = (): SitemapSource[] => sources;

const day = (d: Date | string | null | undefined): string | undefined => {
  if (!d) return undefined;
  const t = new Date(d);
  return Number.isFinite(t.getTime()) ? t.toISOString().slice(0, 10) : undefined;
};

/**
 * lastmod üst sınırı: min(tarih, bugün). "YYYY-AA-GG" metinleri sözlük sırasıyla
 * karşılaştırılır; bugün UTC günüdür (day() ile aynı ölçü).
 */
export function capLastmod(lastmod: string | undefined, now: Date = new Date()): string | undefined {
  if (!lastmod) return lastmod;
  const today = now.toISOString().slice(0, 10);
  return lastmod.slice(0, 10) > today ? today : lastmod;
}

export async function sitemapEntries(): Promise<SitemapEntry[]> {
  const [posts, pkgs, mob, live] = await Promise.all([getPosts(), getPackages(), getMobile(), liveLandings()]);

  const pkgDate = day(lastChanged(pkgs));
  const mobDate = day(lastChanged(mob));
  const newest = [pkgDate, mobDate].filter(Boolean).sort().pop();

  // Listede olmayan rota (ör. /hiz-testi) için bilinen bir değişim tarihi yok
  const routeDate: Record<string, string | undefined> = {
    "/": newest,
    "/paket-karsilastir": pkgDate,
    "/mobil-tarifeler": mobDate,
    "/blog": day(lastChanged(posts)),
    "/hakkimizda": SITE_INFO.contentUpdatedAt,
    "/iletisim": SITE_INFO.contentUpdatedAt,
    "/kvkk": SITE_INFO.legalUpdatedAt,
    "/gizlilik": SITE_INFO.legalUpdatedAt,
    "/cerez-politikasi": SITE_INFO.legalUpdatedAt,
  };

  const out: SitemapEntry[] = [
    // Yazı yokken /blog noindex'tir (render.ts) — haritaya da girmez
    ...ROUTES.filter((r) => r.path !== "/blog" || posts.length > 0).map((r) => ({
      loc: `${SITE}${r.path}`,
      lastmod: routeDate[r.path],
      changefreq: r.changefreq,
      priority: r.priority,
    })),
    // Yalnızca verisi olan açılış sayfaları — boş olanlar 404 döner
    ...LANDINGS.filter((l) => live.has(l.path)).map((l) => ({
      loc: `${SITE}${l.path}`,
      lastmod: l.kind === "internet" ? pkgDate : mobDate,
      changefreq: "daily",
      priority: "0.8",
    })),
    ...posts.map((p) => ({
      loc: `${SITE}/blog/${p.slug}`,
      lastmod: day(p.updatedAt),
      changefreq: "monthly",
      priority: "0.6",
    })),
  ];

  const seen = new Set(out.map((e) => e.loc));
  for (const src of sources) {
    try {
      for (const e of await src()) {
        if (typeof e?.path !== "string" || !e.path.startsWith("/")) continue;
        const loc = `${SITE}${e.path}`;
        if (seen.has(loc)) continue;
        seen.add(loc);
        out.push({
          loc,
          lastmod: day(e.lastmod),
          changefreq: e.changefreq ?? "weekly",
          priority: e.priority ?? "0.6",
        });
      }
    } catch (err) {
      // Veritabanı okunamıyorsa EKSİK sitemap yayınlanmaz (rota 503 döner)
      if (err instanceof DataUnavailable) throw err;
      console.warn("[sitemap] kaynak atlandı:", (err as Error).message);
    }
  }

  // lastmod GELECEKTE olamaz: elle tutulan tarih ileri yazılmışsa bugüne çekilir
  return out.map((e) => ({ ...e, lastmod: capLastmod(e.lastmod) }));
}
