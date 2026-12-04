/**
 * /fiyat-gecmisi/{operatör} — operatörün yayındaki paket ve tarifelerinin
 * kayıtlı fiyat olayları.
 *
 * YAYIN KOŞULU: en az bir GERÇEK fiyat değişimi (shared/pages.ts isRealChange).
 * Yalnız başlangıç kaydı varsa sayfa 404 döner ve sitemap'e girmez.
 * İstemci karşılığı: client/src/pages/FiyatGecmisi.tsx
 */
import { registerRoute, baseJsonLd, type RouteResult } from "../render";
import * as ld from "../jsonld";
import { SITE } from "../meta";
import { esc } from "../util";
import { houseAdBlock } from "../content";
import { fullName, historyMeta, historyPath, historyRelated, isRealChange, pathIndex, type PriceEvent } from "../../../shared/pages";
import { validOperatorSlug } from "../../../shared/slug";
import { sources, operatorEvents, type Pkg, type Mobile } from "./sources";
import { crumbsNav, historyTable, link, linksList, type Cell } from "./html";

export function historyPage(operatorSlug: string, events: PriceEvent[], pkgs: Pkg[], mob: Mobile[]): RouteResult | null {
  const real = events.filter(isRealChange);
  if (!real.length) return null;

  const netPaths = pathIndex("internet", pkgs);
  const mobPaths = pathIndex("mobil", mob);
  const rowOf = (e: PriceEvent) =>
    e.itemTable === "packages" ? pkgs.find((p) => p.id === e.itemId) : mob.find((t) => t.id === e.itemId);
  const operatorName = rowOf(events[0])?.operator ?? operatorSlug;
  const nameOf = (e: PriceEvent): Cell => {
    const row = rowOf(e);
    const name = row ? fullName(row.operator, row.name) : e.name;
    const path = e.itemTable === "packages" ? netPaths.get(e.itemId) : mobPaths.get(e.itemId);
    return path ? link(path, name) : name;
  };

  const path = historyPath(operatorSlug);
  const canonical = `${SITE}${path}`;
  const meta = historyMeta(operatorName, real.length);
  const net = events.filter((e) => e.itemTable === "packages");
  const mobile = events.filter((e) => e.itemTable === "mobile");
  const hasMobile = mob.some((t) => t.operatorSlug === operatorSlug);

  const html = `${crumbsNav([{ name: `${operatorName} Fiyat Geçmişi` }])}
<h1>${esc(meta.h1)}</h1>
<p>${esc(operatorName)} için şu anda listelenen paket ve tarifelerde kayda geçen <strong>${real.length} fiyat değişimi</strong> var.
Son değişim ${esc(new Date(real[0].changedAt).toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul" }))} tarihli.</p>
<p><small>Tablo yalnız bu sitenin kayıt altına aldığı fiyat olaylarını gösterir; “Kayıt başlangıcı” satırı takibin başladığı günkü fiyattır, daha önceki fiyatlar kayıtlı değildir.</small></p>
${net.length ? `<section><h2>Ev interneti paketleri</h2>${historyTable(`${operatorName} ev interneti fiyat olayları`, net, nameOf)}</section>` : ""}
${mobile.length ? `<section><h2>Mobil tarifeler</h2>${historyTable(`${operatorName} mobil tarife fiyat olayları`, mobile, nameOf)}</section>` : ""}
${linksList("İlgili sayfalar", historyRelated(operatorSlug, pkgs, hasMobile))}
${houseAdBlock("paket-liste", path)}`;

  return {
    meta: { title: meta.title, description: meta.description, canonical },
    jsonld: [
      ...baseJsonLd(),
      ld.webPage({ url: canonical, name: meta.title, description: meta.description, dateModified: new Date(real[0].changedAt) }),
      ld.breadcrumbs([{ name: `${operatorName} Fiyat Geçmişi`, path }], canonical),
    ],
    html,
  };
}

registerRoute<{ op: string }>({
  name: "fiyat-gecmisi",
  match: (pathname) => {
    const m = pathname.match(/^\/fiyat-gecmisi\/([a-z0-9-]{1,50})$/);
    return m && validOperatorSlug(m[1]) ? { op: m[1] } : null;
  },
  async render({ op }) {
    const events = (await operatorEvents(op)) as PriceEvent[];
    if (!events.length) return null;
    const [pkgs, mob] = await Promise.all([sources.packages(), sources.mobile()]);
    return historyPage(op, events, pkgs, mob);
  },
});
