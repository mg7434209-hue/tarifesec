/**
 * /ev-interneti-fiyatlari — tek adres, her ay kendiliğinden güncellenen özet.
 * Başlıktaki ay/yıl Europe/Istanbul'a göre üretilir; tüm sayılar veriden.
 * İstemci karşılığı: client/src/pages/EvInternetiFiyatlari.tsx
 */
import { registerRoute, baseJsonLd, type RouteResult } from "../render";
import * as ld from "../jsonld";
import { SITE } from "../meta";
import { esc } from "../util";
import { houseAdBlock } from "../content";
import { lastChanged } from "../data";
import {
  PRICES_PATH, checkedLabel, freshnessText, fullName, operatorSummaries, pathIndex, pkgLine, pricesMeta,
  pricesRelated, pricesSummary, speedTiers, tl,
} from "../../../shared/pages";
import { sources, liveHistoryOperators, type Pkg } from "./sources";
import { crumbsNav, link, linksList, table, type Cell } from "./html";

export function pricesPage(pkgs: Pkg[], liveHistory: { slug: string; name: string }[], now = new Date()): RouteResult {
  const canonical = `${SITE}${PRICES_PATH}`;
  const meta = pricesMeta(pkgs, now);
  const ops = operatorSummaries(pkgs);
  const tiers = speedTiers(pkgs);
  const paths = pathIndex("internet", pkgs);
  const to = (p: Pkg, text: string): Cell => (paths.has(p.id) ? link(paths.get(p.id)!, text) : text);
  const sorted = [...pkgs].sort((a, b) => a.priceMonthly - b.priceMonthly || a.id - b.id);

  const html = `${crumbsNav([{ name: "Ev İnterneti", path: "/paket-karsilastir" }, { name: "Ev İnterneti Fiyatları" }])}
<h1>${esc(meta.h1)}</h1>
<p>${esc(pricesSummary(pkgs, now))}</p>
<p><small>${esc(freshnessText(pkgs))} Fiyatlar aylık ve KDV dahildir.</small></p>
<section><h2>Operatöre göre en düşük ve en yüksek aylık ücret</h2>
${table(
  "Operatör bazında ev interneti fiyat aralığı",
  ["Operatör", "Paket sayısı", "En düşük", "En yüksek", "En ucuz paket"],
  ops.map((o) => [o.name, String(o.count), tl(o.min), tl(o.max), to(o.cheapest, fullName(o.name, o.cheapest.name))])
)}</section>
<section><h2>Hız kademesine göre en düşük fiyat</h2>
${table(
  "Hız kademesi ve operatöre göre en düşük aylık ücret",
  ["Hız", ...ops.map((o) => o.name)],
  tiers.map((t) => [t.label, ...ops.map((o): Cell => (t.cells[o.slug] ? to(t.cells[o.slug], tl(t.cells[o.slug].priceMonthly)) : "—"))])
)}
<p><small>Her hücre, operatörün o hız kademesinde listelenen en ucuz paketinin aylık ücretidir. “—”, operatörün o kademede listelenen paketi olmadığını gösterir.</small></p></section>
<section><h2>Tüm paketler (ucuzdan pahalıya)</h2>
<ol>${sorted
    .map(
      (p) =>
        `<li>${
          paths.has(p.id)
            ? `<a href="${esc(paths.get(p.id))}">${esc(fullName(p.operator, p.name))}</a>`
            : esc(fullName(p.operator, p.name))
        } — ${esc(pkgLine(p))} · <small>${esc(checkedLabel(p))}</small></li>`
    )
    .join("")}</ol></section>
${linksList("Karşılaştırmalar ve fiyat geçmişi", pricesRelated(pkgs, liveHistory))}
${houseAdBlock("paket-liste", PRICES_PATH)}`;

  return {
    meta: { title: meta.title, description: meta.description, canonical },
    jsonld: [
      ...baseJsonLd(),
      ld.webPage({
        url: canonical,
        name: meta.title,
        description: meta.description,
        type: "CollectionPage",
        dateModified: lastChanged(pkgs),
        mainEntityId: `${canonical}#list`,
      }),
      ld.breadcrumbs(
        [{ name: "Ev İnterneti", path: "/paket-karsilastir" }, { name: "Ev İnterneti Fiyatları", path: PRICES_PATH }],
        canonical
      ),
      ld.linkList({
        url: canonical,
        name: meta.h1,
        items: sorted.filter((p) => paths.has(p.id)).map((p) => ({ name: fullName(p.operator, p.name), path: paths.get(p.id)! })),
      }),
    ],
    html,
  };
}

registerRoute<true>({
  name: "ev-interneti-fiyatlari",
  match: (pathname) => (pathname === PRICES_PATH ? true : null),
  async render() {
    const pkgs = await sources.packages();
    if (!pkgs.length) return null; // veri yok → 404 (ince içerik yayınlanmaz)
    return pricesPage(pkgs, await liveHistoryOperators());
  },
});
