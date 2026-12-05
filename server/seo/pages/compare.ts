/**
 * /karsilastir/{a}-vs-{b} — iki OPERATÖRÜN ev interneti karşılaştırması.
 *
 * Yalnız iki tarafta da yayında paket varsa. Kanonik sıra slug alfabetik
 * (a < b); ters sıra kanonik adrese 301 yönlendirilir. Öznel hüküm yok,
 * yalnız veriden gelen rakamlar.
 * İstemci karşılığı: client/src/pages/Karsilastir.tsx
 */
import { registerRoute, baseJsonLd, type RouteResult } from "../render";
import * as ld from "../jsonld";
import { SITE } from "../meta";
import { esc } from "../util";
import { houseAdBlock } from "../content";
import { lastChanged } from "../data";
import {
  checkedLabel, freshnessText, compareMeta, compareModel, comparePath, compareRelated, compareRows, fullName, operatorSummaries,
  parseCompare, pathIndex, pkgLine, tl, type CompareModel,
} from "../../../shared/pages";
import { sources, liveHistoryOperators, type Pkg } from "./sources";
import { crumbsNav, link, linksList, table, type Cell } from "./html";

export function comparePage(m: CompareModel<Pkg>, pkgs: Pkg[], liveHistory: { slug: string; name: string }[]): RouteResult {
  const path = comparePath(m.a.slug, m.b.slug);
  const canonical = `${SITE}${path}`;
  const meta = compareMeta(m);
  const both = [...m.a.list, ...m.b.list];
  const paths = pathIndex("internet", pkgs);
  const to = (p: Pkg, text: string): Cell => (paths.has(p.id) ? link(paths.get(p.id)!, text) : text);
  const crumb = `${m.a.name} ve ${m.b.name}`;

  const list = (o: CompareModel<Pkg>["a"]) =>
    `<section><h3>${esc(o.name)} paketleri</h3><ul>${o.list
      .map(
        (p) =>
          `<li>${
            paths.has(p.id)
              ? `<a href="${esc(paths.get(p.id))}">${esc(fullName(p.operator, p.name))}</a>`
              : esc(fullName(p.operator, p.name))
          } — ${esc(pkgLine(p))} · <small>${esc(checkedLabel(p))}</small></li>`
      )
      .join("")}</ul></section>`;

  const html = `${crumbsNav([{ name: "Ev İnterneti", path: "/paket-karsilastir" }, { name: crumb }])}
<h1>${esc(meta.h1)}</h1>
<p>${esc(m.a.name)} için ${m.a.count}, ${esc(m.b.name)} için ${m.b.count} ev interneti paketi listeleniyor.
En düşük aylık ücret ${esc(m.a.name)} tarafında ${tl(m.a.min)}, ${esc(m.b.name)} tarafında ${tl(m.b.min)}.
Bu sayfa yalnız listelenen fiyat ve koşulları yan yana gösterir; hangisinin uygun olduğu adresinizdeki altyapıya ve kullanımınıza bağlıdır.</p>
<p><small>${esc(freshnessText(both))} Fiyatlar aylık ve KDV dahildir.</small></p>
<section><h2>Yan yana özet</h2>
${table(`${crumb} ev interneti özeti`, ["", m.a.name, m.b.name], compareRows(m))}</section>
<section><h2>Hız kademesine göre en düşük fiyat</h2>
${table(
  "Hız kademesine göre en düşük aylık ücret",
  ["Hız", m.a.name, m.b.name],
  m.tiers.map((t) => [
    t.label,
    ...[m.a, m.b].map((o): Cell => (t.cells[o.slug] ? to(t.cells[o.slug], tl(t.cells[o.slug].priceMonthly)) : "—")),
  ])
)}
${
  m.shared.length
    ? `<p>İki operatörde de bulunan hız kademeleri:</p><ul>${m.shared.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>`
    : `<p>İki operatörün listelenen paketleri arasında aynı hız kademesinde olan yok; fiyatlar doğrudan aynı hızda karşılaştırılamaz.</p>`
}</section>
<section><h2>Listelenen paketler</h2>${list(m.a)}${list(m.b)}</section>
${linksList("İlgili sayfalar", compareRelated(m, pkgs, liveHistory))}
${houseAdBlock("paket-liste", path)}`;

  return {
    meta: { title: meta.title, description: meta.description, canonical },
    jsonld: [
      ...baseJsonLd(),
      ld.webPage({ url: canonical, name: meta.title, description: meta.description, dateModified: lastChanged(both) }),
      ld.breadcrumbs([{ name: "Ev İnterneti", path: "/paket-karsilastir" }, { name: crumb, path }], canonical),
    ],
    html,
  };
}

registerRoute<{ pair: string }>({
  name: "karsilastir",
  match: (pathname) => {
    const m = pathname.match(/^\/karsilastir\/([a-z0-9-]{4,110})$/);
    return m ? { pair: m[1] } : null;
  },
  async render({ pair }) {
    const pkgs = await sources.packages();
    const parsed = parseCompare(pair, operatorSummaries(pkgs).map((o) => o.slug));
    if (!parsed) return null; // bilinmeyen operatör ya da paketsiz taraf → 404
    if (!parsed.canonical) return { redirect: comparePath(parsed.a, parsed.b), status: 301 };
    const model = compareModel(parsed.a, parsed.b, pkgs);
    return model ? comparePage(model, pkgs, await liveHistoryOperators()) : null;
  },
});
