/**
 * Paket detay  /internet/{operatör}/{paket}
 * Tarife detay /mobil-tarifeler/{operatör}/{tarife}
 *
 * İstemci karşılığı: client/src/pages/PaketDetay.tsx, TarifeDetay.tsx — aynı
 * shared/pages.ts fonksiyonları, aynı bilgi.
 */
import { registerRoute, baseJsonLd, type RouteResult } from "../render";
import * as ld from "../jsonld";
import { SITE } from "../meta";
import { esc } from "../util";
import { houseAdBlock } from "../content";
import { LANDINGS, filterPackages, filterMobile } from "../../../shared/landings";
import { campaignEndOf } from "../../../shared/campaign";
import {
  COST_NOTE, YEAR_NOTE, OFFICIAL_REL, checkedLabel, commitmentCost, featuresOf, findByPath, fullName,
  historyStartText, mobileFacts, mobileIntro, mobileLine, mobileMeta, mobileDisplayName, mobileRelated, officialLink, pathIndex, pkgDisplayName,
  pkgFacts, pkgIntro, pkgLine, pkgMeta, pkgRelated, similarMobile, similarPackages, typeLabel,
  type PriceEvent,
} from "../../../shared/pages";
import { sources, itemHistory, liveHistoryOperators, type Pkg, type Mobile } from "./sources";
import { crumbsNav, factsDl, historyTable, linksList } from "./html";

const SEG = "([a-z0-9]+(?:-[a-z0-9]+)*)";
const NET_RE = new RegExp(`^/internet/${SEG}/${SEG}$`);
const MOB_RE = new RegExp(`^/mobil-tarifeler/${SEG}/${SEG}$`);

/** Operatörün açılış sayfası (varsa ve verisi varsa) — breadcrumb'da kullanılır */
function operatorLanding(kind: "internet" | "mobil", operatorSlug: string, pkgs: Pkg[], mob: Mobile[]) {
  const path = `${kind === "internet" ? "/internet" : "/mobil-tarifeler"}/${operatorSlug}`;
  const l = LANDINGS.find((x) => x.path === path);
  if (!l) return null;
  const n = l.kind === "internet" ? filterPackages(l, pkgs).length : filterMobile(l, mob).length;
  return n > 0 ? { name: l.label, path } : null;
}

function historySection(events: PriceEvent[]): string {
  if (!events.length) return "";
  const start = historyStartText(events);
  return `<section><h2>Fiyat geçmişi</h2>${
    start ? `<p>${esc(start)}</p>` : historyTable("Kayıtlı fiyat olayları", [...events].reverse())
  }</section>`;
}

const officialBlock = (row: { officialUrl?: string | null; operator: string }) => {
  const url = officialLink(row);
  return url
    ? `<p>Resmi kaynak: <a href="${esc(url)}" rel="${OFFICIAL_REL}" target="_blank">${esc(row.operator)} resmi sayfası</a></p>`
    : "";
};

export function pkgDetail(p: Pkg, pkgs: Pkg[], mob: Mobile[], events: PriceEvent[], liveHistory: string[]): RouteResult {
  const paths = pathIndex("internet", pkgs);
  const path = paths.get(p.id)!;
  const canonical = `${SITE}${path}`;
  const meta = pkgMeta(p, pkgs);
  const name = pkgDisplayName(p, pkgs);
  const landing = operatorLanding("internet", p.operatorSlug, pkgs, mob);
  const trail = [{ name: "Ev İnterneti", path: "/paket-karsilastir" }, ...(landing ? [landing] : [])];
  const feats = featuresOf(p.features);
  const similar = similarPackages(p, pkgs).filter((x) => paths.has(x.id));

  const html = `${crumbsNav([...trail, { name }])}
<h1>${esc(meta.h1)}</h1>
<p>${esc(pkgIntro(p))}</p>
<section><h2>Fiyat ve koşullar</h2>
${factsDl(pkgFacts(p))}
${commitmentCost(p) ? `<p><small>${esc(COST_NOTE)}</small></p>` : ""}
<p><small>${esc(checkedLabel(p))}</small></p>
${officialBlock(p)}
</section>
${feats.length ? `<section><h2>Özellikler</h2><ul>${feats.map((f) => `<li>${esc(f)}</li>`).join("")}</ul></section>` : ""}
${historySection(events)}
${
  similar.length
    ? `<section><h2>Benzer paketler</h2><ul>${similar
        .map((x) => `<li><a href="${esc(paths.get(x.id))}">${esc(pkgDisplayName(x, pkgs))}</a> — ${esc(pkgLine(x))}</li>`)
        .join("")}</ul></section>`
    : ""
}
${linksList("İlgili sayfalar", pkgRelated(p, pkgs, liveHistory))}
${houseAdBlock("paket-detay", path)}`;

  return {
    meta: { title: meta.title, description: meta.description, canonical },
    jsonld: [
      ...baseJsonLd(),
      ld.webPage({ url: canonical, name: meta.title, description: meta.description, dateModified: p.updatedAt, mainEntityId: `${canonical}#product` }),
      ld.breadcrumbs([...trail, { name, path }], canonical),
      ld.product({
        url: canonical,
        name,
        brand: p.operator,
        category: `${typeLabel(p.type)} internet`,
        description: pkgIntro(p),
        price: p.priceMonthly,
        validUntil: campaignEndOf(p),
      }),
    ],
    html,
  };
}

export function mobileDetail(t: Mobile, pkgs: Pkg[], mob: Mobile[], events: PriceEvent[], liveHistory: string[]): RouteResult {
  const paths = pathIndex("mobil", mob);
  const path = paths.get(t.id)!;
  const canonical = `${SITE}${path}`;
  const meta = mobileMeta(t, mob);
  const name = mobileDisplayName(t, mob);
  const landing = operatorLanding("mobil", t.operatorSlug, pkgs, mob);
  const trail = [{ name: "Mobil Tarifeler", path: "/mobil-tarifeler" }, ...(landing ? [landing] : [])];
  const feats = featuresOf(t.features);
  const similar = similarMobile(t, mob).filter((x) => paths.has(x.id));

  const html = `${crumbsNav([...trail, { name }])}
<h1>${esc(meta.h1)}</h1>
<p>${esc(mobileIntro(t))}</p>
<section><h2>Fiyat ve koşullar</h2>
${factsDl(mobileFacts(t))}
<p><small>${esc(YEAR_NOTE)}</small></p>
<p><small>${esc(checkedLabel(t))}</small></p>
${officialBlock(t)}
</section>
${feats.length ? `<section><h2>Özellikler</h2><ul>${feats.map((f) => `<li>${esc(f)}</li>`).join("")}</ul></section>` : ""}
${historySection(events)}
${
  similar.length
    ? `<section><h2>Benzer tarifeler</h2><ul>${similar
        .map((x) => `<li><a href="${esc(paths.get(x.id))}">${esc(mobileDisplayName(x, mob))}</a> — ${esc(mobileLine(x))}</li>`)
        .join("")}</ul></section>`
    : ""
}
${linksList("İlgili sayfalar", mobileRelated(t, liveHistory))}
${houseAdBlock("tarife-detay", path)}`;

  return {
    meta: { title: meta.title, description: meta.description, canonical },
    jsonld: [
      ...baseJsonLd(),
      ld.webPage({ url: canonical, name: meta.title, description: meta.description, dateModified: t.updatedAt, mainEntityId: `${canonical}#product` }),
      ld.breadcrumbs([...trail, { name, path }], canonical),
      ld.product({
        url: canonical,
        name,
        brand: t.operator,
        category: t.isContract ? "Faturalı mobil hat" : "Faturasız mobil hat",
        description: mobileIntro(t),
        price: t.priceMonthly,
        validUntil: campaignEndOf(t),
      }),
    ],
    html,
  };
}

const liveSlugs = async () => (await liveHistoryOperators()).map((o) => o.slug);

registerRoute<{ op: string; slug: string }>({
  name: "paket-detay",
  match: (pathname) => {
    const m = pathname.match(NET_RE);
    return m ? { op: m[1], slug: m[2] } : null;
  },
  async render({ op, slug }) {
    const pkgs = await sources.packages();
    const p = findByPath("internet", pkgs, op, slug);
    if (!p) return null; // → 404
    const [mob, events, live] = await Promise.all([sources.mobile(), itemHistory("packages", p.id), liveSlugs()]);
    return pkgDetail(p, pkgs, mob, events as PriceEvent[], live);
  },
});

registerRoute<{ op: string; slug: string }>({
  name: "tarife-detay",
  match: (pathname) => {
    const m = pathname.match(MOB_RE);
    return m ? { op: m[1], slug: m[2] } : null;
  },
  async render({ op, slug }) {
    const mob = await sources.mobile();
    const t = findByPath("mobil", mob, op, slug);
    if (!t) return null; // → 404
    const [pkgs, events, live] = await Promise.all([sources.packages(), itemHistory("mobile", t.id), liveSlugs()]);
    return mobileDetail(t, pkgs, mob, events as PriceEvent[], live);
  },
});
