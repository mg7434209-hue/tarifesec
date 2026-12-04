/** Sunucu gövdesi için küçük HTML yardımcıları (istemcideki sayfalarla aynı bilgi) */
import { esc } from "../util";
import type { Fact, PageLink, PriceEvent } from "../../../shared/pages";
import { historyLine } from "../../../shared/pages";

export const crumbsNav = (trail: { name: string; path?: string }[]) =>
  `<nav aria-label="Konum"><a href="/">Ana Sayfa</a>${trail
    .map((c) => ` › ${c.path ? `<a href="${esc(c.path)}">${esc(c.name)}</a>` : esc(c.name)}`)
    .join("")}</nav>`;

export const factsDl = (facts: Fact[]) =>
  `<dl>${facts.map((f) => `<dt>${esc(f.label)}</dt><dd>${esc(f.value)}</dd>`).join("")}</dl>`;

/** Hücre: düz metin ya da hazır HTML ({ html }) */
export type Cell = string | { html: string };
const cell = (c: Cell) => (typeof c === "string" ? esc(c) : c.html);

export const table = (caption: string, head: string[], rows: Cell[][]) =>
  `<table><caption>${esc(caption)}</caption><thead><tr>${head
    .map((h) => `<th scope="col">${esc(h)}</th>`)
    .join("")}</tr></thead><tbody>${rows
    .map((r) => `<tr>${r.map((c, i) => (i === 0 ? `<th scope="row">${cell(c)}</th>` : `<td>${cell(c)}</td>`)).join("")}</tr>`)
    .join("")}</tbody></table>`;

export const link = (href: string, text: string): { html: string } => ({
  html: `<a href="${esc(href)}">${esc(text)}</a>`,
});

export const linksList = (title: string, links: PageLink[]) =>
  !links.length
    ? ""
    : `<nav aria-label="${esc(title)}"><h2>${esc(title)}</h2><ul>${links
        .map((l) => `<li><a href="${esc(l.href)}">${esc(l.label)}</a></li>`)
        .join("")}</ul></nav>`;

/** Fiyat olayları tablosu (yeniden eskiye). `nameOf` verilirse ilk sütun paket/tarife adıdır. */
export function historyTable(caption: string, events: PriceEvent[], nameOf?: (e: PriceEvent) => Cell) {
  const rows = events.map((e) => {
    const l = historyLine(e);
    const base: Cell[] = [l.date, l.kind, l.previous, l.price, l.diff];
    return nameOf ? [nameOf(e), ...base] : base;
  });
  const head = ["Tarih", "Kayıt", "Önceki fiyat", "Yeni fiyat", "Fark"];
  return table(caption, nameOf ? ["Paket / tarife", ...head] : head, rows);
}
