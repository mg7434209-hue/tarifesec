/**
 * Veriden üretilen sayfa tipleri — server/index.ts bu modülü bir kez içe
 * aktarır; rotalar (registerRoute) ve sitemap kaynağı burada kaydedilir.
 *
 * Sitemap'e YALNIZ 200 dönen sayfalar girer: verisi olmayan sayfa (paketsiz
 * karşılaştırma, gerçek değişimi olmayan fiyat geçmişi) listede yoktur.
 * lastmod gerçek veri tarihidir (satırın son değişimi / son fiyat değişimi).
 */
import { registerSitemapSource, type SitemapSourceEntry } from "../sitemap";
import { lastChanged } from "../data";
import { PRICES_PATH, comparePairs, comparePath, historyPath, pathIndex } from "../../../shared/pages";
import { sources, liveHistoryOperators } from "./sources";
import "./detail";
import "./prices";
import "./history";
import "./compare";

export async function pageSitemapEntries(): Promise<SitemapSourceEntry[]> {
  const [pkgs, mob, history] = await Promise.all([sources.packages(), sources.mobile(), liveHistoryOperators()]);
  const out: SitemapSourceEntry[] = [];
  const of = (rows: Parameters<typeof lastChanged>[0]) => lastChanged(rows);

  if (pkgs.length) out.push({ path: PRICES_PATH, lastmod: of(pkgs), changefreq: "daily", priority: "0.8" });

  const netPaths = pathIndex("internet", pkgs);
  for (const p of pkgs) {
    const path = netPaths.get(p.id);
    if (path) out.push({ path, lastmod: of([p]), changefreq: "weekly", priority: "0.7" });
  }
  const mobPaths = pathIndex("mobil", mob);
  for (const t of mob) {
    const path = mobPaths.get(t.id);
    if (path) out.push({ path, lastmod: of([t]), changefreq: "weekly", priority: "0.6" });
  }
  for (const [a, b] of comparePairs(pkgs)) {
    out.push({
      path: comparePath(a, b),
      lastmod: of(pkgs.filter((p) => p.operatorSlug === a || p.operatorSlug === b)),
      changefreq: "weekly",
      priority: "0.6",
    });
  }
  for (const o of history) out.push({ path: historyPath(o.slug), lastmod: o.lastChange, changefreq: "weekly", priority: "0.5" });
  return out;
}

registerSitemapSource(pageSitemapEntries);

export { pkgDetail, mobileDetail } from "./detail";
export { pricesPage } from "./prices";
export { historyPage } from "./history";
export { comparePage } from "./compare";
export { sources, __resetPageCaches, liveHistoryOperators, operatorEvents, itemHistory } from "./sources";
