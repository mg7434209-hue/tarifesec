/**
 * Sunucuda basılan taranabilir içerik.
 *
 * SPA olduğu için #root istemcide doldurulur; JS çalıştırmayan istemciler
 * (GPTBot, ClaudeBot, PerplexityBot, ilk tur Googlebot) bu içeriği görür.
 * React yüklendiğinde createRoot aynı düğümün içeriğini değiştirir.
 *
 * KURAL: Buradaki bilgi, kullanıcının gördüğü bilgiyle AYNI olmalıdır —
 * gizli metin veya farklı içerik sunmak (cloaking) cezalandırılır.
 */
import { esc, tl, fullName } from "./util";
import { FAQ, type Faq } from "./faq";
import type { Pkg, Mobile, Post } from "./data";
import { pickHouseAd, AD_SLOT, PARTNER_REL } from "../../shared/partners";
import { legalBySlug, LEGAL_DOCS } from "../../shared/legal";
import { checkedLabel, freshnessInfo } from "../../shared/freshness";
import { parsePost, readingMinutes, type Inline } from "../../shared/blog-format";
import { relatedFor } from "../../shared/blog-related";
import { ABOUT_INTRO, ABOUT_SECTIONS } from "../../shared/about";
import { cardFeatures, mobileCardFacts, pkgCardFacts, priceChangeInfo } from "../../shared/cards";
import { SITE_INFO } from "../../shared/site";
import { LANDINGS, landingSummary, type Landing, type LandingKind } from "../../shared/landings";
import { PRICES_PATH, monthLabel, homeFeatured, pathIndex, officialLink, OFFICIAL_REL } from "../../shared/pages";
import {
  BLOG, CONTACT, HIZ, HOME, HOME_H1, MOBILE_H1, PACKAGES_H1, PACKAGE_TIPS, PRICES_LINK_LEAD, homeMobileText,
  homeOperatorChip, homePackagesText, longDate, mobileFoundText, mobileIntro, mobileSummaryText, officialLabel,
  operatorsOf, packagesFoundText, packagesIntro, packagesSummaryText,
} from "../../shared/copy";
import { TAAHHUT_LANDING_LINK, TAAHHUT_SAYFA, TAAHHUT_YAYINDA } from "../../shared/tools/taahhut";

const faqBlock = (items: Faq[]) =>
  !items.length
    ? ""
    : `<section><h2>Sık Sorulan Sorular</h2><dl>${items
        .map((f) => `<dt><h3>${esc(f.q)}</h3></dt><dd><p>${esc(f.a)}</p></dd>`)
        .join("")}</dl></section>`;

/**
 * Reklam bloğu — bağlama göre TEK reklam (shared/partners.ts → pickHouseAd).
 *
 * İstemcideki reklam bileşeni AYNI pickHouseAd(pageType, slot) çağrısını
 * yapar; sunucu ile tarayıcı farklı reklam gösterirse bu cloaking olur.
 * Bağlantı görünür "Reklam" etiketi, rel="sponsored" ve UTM taşır.
 */
export const houseAdBlock = (pageType: string, path: string, slot: string = AD_SLOT.icerikAlti) => {
  // Alan adı istemcideki bileşenle AYNI olmalı (shared/partners.ts AD_SLOT): href = UTM dahil eşit
  // İpucu = adres yolu; istemcideki PartnerCard da aynı ipucunu verir (aynı reklam çıksın)
  const ad = pickHouseAd(pageType, slot, { text: path });
  if (!ad) return "";
  return `<aside aria-label="Reklam" data-house-ad="${esc(ad.id)}"><p><small>Reklam</small> · <a href="${esc(
    ad.href
  )}" rel="${PARTNER_REL}" target="_blank">${esc(ad.name)}</a> — ${esc(ad.tagline)}</p></aside>`;
};

/**
 * Verinin ne kadar taze olduğunu herkese göster — güven ve şeffaflık.
 * Cümle shared/freshness.ts freshnessInfo'dan; istemci (<Tazelik>) AYNI
 * fonksiyonu sayfanın TAM listesiyle çağırır.
 */
export const freshnessLine = (rows: Parameters<typeof freshnessInfo>[0]) => {
  const f = freshnessInfo(rows);
  return f ? `<p><small>${esc(f.text)}</small></p>` : "";
};

/**
 * Açılış sayfalarına iç bağlantılar. İstemcideki <LandingLinks> ile AYNI
 * liste — yalnızca verisi olan sayfalar (boş sayfa 404'tür, ona bağlantı
 * verilmez).
 */
export const landingLinks = (kind: LandingKind, live: Set<string>, exclude?: string) => {
  const list = LANDINGS.filter((l) => l.kind === kind && l.path !== exclude && live.has(l.path));
  if (!list.length) return "";
  const title = kind === "internet" ? "Ev interneti: operatöre ve türe göre" : "Mobil tarifeler: operatöre ve hat türüne göre";
  return `<nav aria-label="${esc(title)}"><h2>${esc(title)}</h2><ul>${list
    .map((l) => `<li><a href="${esc(l.path)}">${esc(l.label)}</a></li>`)
    .join("")}</ul></nav>`;
};


/**
 * id → detay sayfası yolu (shared/pages.ts pathIndex; tablonun TAM listesinden
 * hesaplanır). Verilirse satıra "Detay" bağlantısı eklenir — istemcideki
 * kartlar da aynı bağlantıyı taşır.
 */
export type DetailPaths = Map<number, string>;

const detailLink = (id: number, name: string, paths?: DetailPaths) => {
  const href = paths?.get(id);
  return href ? ` · <a href="${esc(href)}">Detay<span> — ${esc(name)}</span></a>` : "";
};

/**
 * Operatörün RESMİ sayfası (officialUrl). İş ortaklığı bağlantısı değildir:
 * rel="nofollow noopener" — istemci kartlarındaki düğme AYNI adres, AYNI rel
 * ve AYNI metinle çizilir (affiliateUrl kullanılmaz).
 */
const officialA = (row: { officialUrl?: string | null; operator: string }) => {
  const url = officialLink(row);
  return url
    ? ` · <a href="${esc(url)}" rel="${OFFICIAL_REL}" target="_blank">${esc(officialLabel(row.operator))}</a>`
    : "";
};

/**
 * Kart başlığının seviyesi: liste sayfalarında kartlar doğrudan H1'in altındadır
 * → h2 (H1→H3 atlaması olmasın); ana sayfada "En uygun fiyatlı paketler" (h2)
 * başlığının altında → h3. İstemci kartları AYNI seviyeyi kullanır.
 */
type CardHeading = "h2" | "h3";

const factsLine = (facts: string[]) => facts.map((f) => ` · ${esc(f)}`).join("");
const featureList = (feats: string[]) =>
  feats.length ? `<ul>${feats.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>` : "";

// Bilgi satırları ve özellik listesi shared/cards.ts'ten — istemci kartları
// (KartBilgileri) AYNI dizileri AYNI sırayla basar.
/**
 * Onaylanmamış fiyat değişimi: rozet · önceki fiyat · uyarı (shared/cards.ts
 * priceChangeInfo) — istemcideki <FiyatDegisimi> AYNI parçaları AYNI yerde basar.
 */
const priceChangeLine = (row: Parameters<typeof priceChangeInfo>[0]) => {
  const c = priceChangeInfo(row);
  if (!c) return "";
  return `<p><strong>${esc(c.badge)}</strong>${c.previous ? ` · ${esc(c.previous)}` : ""} · <small>${esc(c.note)}</small></p>`;
};

const pkgRow = (p: Pkg, paths?: DetailPaths, official = false, h: CardHeading = "h2") => `<li>
    <${h}>${esc(fullName(p.operator, p.name))}</${h}>
    ${priceChangeLine(p)}
    <p><strong>${tl(p.priceMonthly)}/ay</strong>${factsLine(pkgCardFacts(p))}</p>
    ${featureList(cardFeatures(p))}
    <p><small>${esc(checkedLabel(p))}</small>${detailLink(p.id, fullName(p.operator, p.name), paths)}${official ? officialA(p) : ""}</p>
  </li>`;

const mobileRow = (t: Mobile, paths?: DetailPaths) => `<li>
    <h2>${esc(fullName(t.operator, t.name))}</h2>
    ${priceChangeLine(t)}
    <p><strong>${tl(t.priceMonthly)}/ay</strong>${factsLine(mobileCardFacts(t))}</p>
    ${featureList(cardFeatures(t))}
    <p><small>${esc(checkedLabel(t))}</small>${detailLink(t.id, fullName(t.operator, t.name), paths)}${officialA(t)}</p>
  </li>`;

/**
 * Ana sayfa — başlıklar, metinler ve SIRA Home.tsx ile AYNI (shared/copy.ts HOME):
 * H1 + giriş → hız testi kartı → "Ne yapabilirsiniz?" (4 kutu) → veri özeti →
 * öne çıkan paketler → açılış bağlantıları → reklam → "Neden…" → SSS.
 */
export function homeContent(pkgs: Pkg[], mobile: Mobile[], live: Set<string>): string {
  const pkgText = homePackagesText(pkgs);
  const mobText = homeMobileText(mobile);

  const ops = operatorsOf([...pkgs, ...mobile]);
  const opChip = homeOperatorChip(ops.length);
  const ad = houseAdBlock("anasayfa", "/", AD_SLOT.icerikArasi);

  return `<p><small>${esc(HOME.badge)}</small></p>
<h1>${esc(HOME_H1)}</h1>
<p>${esc(HOME.intro)}</p>
<p>${HOME.cta.map((c) => `<a href="${esc(c.href)}">${esc(c.label)}</a>`).join(" · ")}</p>
<ul>${[opChip, ...HOME.chips].filter(Boolean).map((c) => `<li>${esc(c)}</li>`).join("")}</ul>

<section>
  <h2>${esc(HOME.speed.title)}</h2>
  <p><small>${esc(HOME.speed.tag)}</small></p>
  <p><small>${esc(HOME.speed.note)} <a href="${esc(HOME.speed.href)}">${esc(HOME.speed.linkText)}</a></small></p>
</section>

${
  ops.length
    ? `<ul aria-label="${esc(HOME.operatorsLabel)}">${ops
        .map((o) => `<li><span aria-hidden="true">${esc(o.name[0])}</span> ${esc(o.name)}</li>`)
        .join("")}</ul>`
    : ""
}

<section>
  <h2>${esc(HOME.featuresTitle)}</h2>
  <ul>
${HOME.features
  .map((f) => `    <li><h3>${esc(f.title)}</h3><p>${esc(f.desc)}</p><p><a href="${esc(f.href)}">${esc(f.cta)}</a></p></li>`)
  .join("\n")}
  </ul>
</section>

${pkgText ? `<p>${esc(pkgText)}</p>` : ""}
${mobText ? `<p>${esc(mobText)}</p>` : ""}

${pkgs.length ? `<h2>${esc(HOME.featuredTitle)}</h2><ul>${homeFeatured(pkgs).map((p) => pkgRow(p, pathIndex("internet", pkgs), false, "h3")).join("")}</ul>` : ""}
${landingLinks("internet", live)}
${landingLinks("mobil", live)}
${ad ? `<h2>${esc(HOME.adTitle)}</h2>${ad}` : ""}
<section><h2>${esc(HOME.whyTitle)}</h2><p>${esc(HOME.why)}</p></section>
${faqBlock(FAQ["/"] ?? [])}`;
}

/** Ev interneti karşılaştırma */
export function packagesContent(pkgs: Pkg[], live: Set<string>, paths?: DetailPaths): string {
  const summary = packagesSummaryText(pkgs);
  // İstemcideki varsayılan sırayla AYNI: salt fiyata göre artan (eşitlikte id).
  // "Öne çıkan" (isFeatured) satırlar öne ALINMAZ — sıralama ücretle değişmez.
  const sorted = [...pkgs].sort((a, b) => a.priceMonthly - b.priceMonthly || a.id - b.id);

  return `<h1>${esc(PACKAGES_H1)}</h1>
<p>${esc(packagesIntro(pkgs))}</p>
${summary ? `<p>${esc(summary)}</p>` : "<p>Paket listesi yükleniyor.</p>"}

${sorted.length ? `<p>${esc(packagesFoundText(sorted.length))}</p>` : ""}
${freshnessLine(pkgs)}
${
  pkgs.length
    ? `<p>${esc(PRICES_LINK_LEAD)}<a href="${PRICES_PATH}">ev interneti fiyatları — ${esc(monthLabel())}</a>.</p>`
    : ""
}

${sorted.length ? `<ol>${sorted.map((p) => pkgRow(p, paths, true)).join("")}</ol>` : ""}

<section>
  <h2>${esc(PACKAGE_TIPS.title)}</h2>
  <p>${esc(PACKAGE_TIPS.intro)}</p>
  <ul>
${PACKAGE_TIPS.items
  .map(
    (t) =>
      `    <li><strong>${esc(t.ad)}</strong> ${esc(t.once)}${
        t.href ? `<a href="${esc(t.href)}">${esc(t.metin ?? "")}</a>${esc(t.sonra ?? "")}` : ""
      }</li>`
  )
  .join("\n")}
  </ul>
</section>

${landingLinks("internet", live)}
${houseAdBlock("paket-liste", "/paket-karsilastir", AD_SLOT.sonucAlti)}
${faqBlock(FAQ["/paket-karsilastir"] ?? [])}`;
}

/** Mobil tarifeler */
export function mobileContent(rows: Mobile[], live: Set<string>, paths?: DetailPaths): string {
  const summary = mobileSummaryText(rows);
  // İstemcideki varsayılan sırayla AYNI: salt fiyata göre artan (eşitlikte id)
  const sorted = [...rows].sort((a, b) => a.priceMonthly - b.priceMonthly || a.id - b.id);

  return `<h1>${esc(MOBILE_H1)}</h1>
<p>${esc(mobileIntro(rows))}</p>
${summary ? `<p>${esc(summary)}</p>` : "<p>Tarife listesi yükleniyor.</p>"}

${sorted.length ? `<p>${esc(mobileFoundText(sorted.length))}</p>` : ""}
${freshnessLine(rows)}

${sorted.length ? `<ol>${sorted.map((t) => mobileRow(t, paths)).join("")}</ol>` : ""}

${landingLinks("mobil", live)}
${houseAdBlock("mobil-liste", "/mobil-tarifeler", AD_SLOT.sonucAlti)}
${faqBlock(FAQ["/mobil-tarifeler"] ?? [])}`;
}

/** Arama niyetine özel açılış sayfası (shared/landings.ts) */
export function landingContent(l: Landing, rows: (Pkg | Mobile)[], live: Set<string>, paths?: DetailPaths): string {
  const isNet = l.kind === "internet";
  const summary = landingSummary(l, rows as any);
  const back = isNet
    ? `<p>Listelenen tüm operatörleri filtrelemek için <a href="/paket-karsilastir">ev interneti karşılaştırma</a> sayfasına bakın.</p>`
    : `<p>Listelenen tüm operatörleri filtrelemek için <a href="/mobil-tarifeler">mobil tarife karşılaştırma</a> sayfasına bakın.</p>`;

  // Konum satırı istemcideki (Landing.tsx) ile AYNI: Ana Sayfa › üst liste › bu sayfa
  const parent = isNet
    ? { label: "Ev İnterneti", href: "/paket-karsilastir" }
    : { label: "Mobil Tarifeler", href: "/mobil-tarifeler" };

  return `<nav aria-label="Konum"><a href="/">Ana Sayfa</a> › <a href="${parent.href}">${esc(parent.label)}</a> › ${esc(l.label)}</nav>
<h1>${esc(l.h1)}</h1>
${l.intro.map((para) => `<p>${esc(para)}</p>`).join("\n")}
${summary ? `<p><strong>${esc(summary)}</strong></p>` : ""}
${freshnessLine(rows)}
<ol>${rows.map((r) => (isNet ? pkgRow(r as Pkg, paths, true) : mobileRow(r as Mobile, paths))).join("")}</ol>
${back}
${
  TAAHHUT_YAYINDA && l.path === TAAHHUT_LANDING_LINK.landingPath
    ? `<p>${esc(TAAHHUT_LANDING_LINK.once)}<a href="${esc(TAAHHUT_SAYFA.path)}">${esc(TAAHHUT_LANDING_LINK.metin)}</a>${esc(TAAHHUT_LANDING_LINK.sonra)}</p>`
    : ""
}
${landingLinks(l.kind, live, l.path)}
${houseAdBlock("landing", l.path, AD_SLOT.sonucAlti)}
${faqBlock(l.faq)}`;
}

/** Hız testi — metin shared/copy.ts HIZ (HizTesti.tsx ile AYNI) */
export function speedTestContent(): string {
  return `<h1>${esc(HIZ.h1)}</h1>
<p>${esc(HIZ.intro)}</p>

<h2>${esc(HIZ.nasilBaslik)}</h2>
${HIZ.nasil.map((p) => `<p>${esc(p)}</p>`).join("\n")}

<h2>${esc(HIZ.olcerBaslik)}</h2>
<ul>
${HIZ.olcer.map((o) => `  <li><strong>${esc(o.ad)}</strong> ${esc(o.metin)}</li>`).join("\n")}
</ul>

<h2>${esc(HIZ.dusukBaslik)}</h2>
<p>${esc(HIZ.dusuk.once)}<a href="${esc(HIZ.dusuk.href)}">${esc(HIZ.dusuk.metin)}</a>${esc(HIZ.dusuk.sonra)}</p>

${faqBlock(FAQ["/hiz-testi"] ?? [])}`;
}

/** Blog listesi */
export function blogContent(posts: Post[]): string {
  // H1, giriş ve tarih biçimi shared/copy.ts'ten — Blog.tsx ile AYNI
  return `<h1>${esc(BLOG.h1)}</h1>
<p>${esc(BLOG.intro)}</p>
${
  posts.length
    ? `<ul>${posts
        .map(
          (p) =>
            // Sıra istemci kartıyla AYNI: kategori → başlık → özet → tarih
            `<li><p><small>${esc(p.category)}</small></p><h2><a href="/blog/${esc(p.slug)}">${esc(p.title)}</a></h2>${
              p.excerpt ? `<p>${esc(p.excerpt)}</p>` : ""
            }<p><small>${longDate(p.createdAt)}</small></p></li>`
        )
        .join("")}</ul>`
    : `<p>${esc(BLOG.empty)}</p>`
}`;
}

/** Rehber yazısı gövdesi — istemcideki <YaziGovdesi> ile AYNI yapı */
const inlineHtml = (parts: Inline[]) =>
  parts.map((x) => ("href" in x ? `<a href="${esc(x.href)}">${esc(x.text)}</a>` : esc(x.text))).join("");

export function postBodyHtml(content: string, livePostSlugs?: Iterable<string> | null): string {
  return parsePost(content, livePostSlugs)
    .map((b) =>
      b.type === "p"
        ? `<p>${inlineHtml(b.parts)}</p>`
        : b.type === "ul"
        ? `<ul>${b.items.map((it) => `<li>${inlineHtml(it)}</li>`).join("")}</ul>`
        : `<${b.type} id="${esc(b.id)}">${esc(b.text)}</${b.type}>`
    )
    .join("\n");
}

/** Tek blog yazısı */
/**
 * @param livePostSlugs Yayındaki yazı slug'ları — verilirse yayında olmayan
 *   /blog/<slug> iç bağlantıları düz metne iner (istemci Blog.tsx AYNI kural).
 */
export function postContent(post: Post, livePostSlugs?: Iterable<string> | null): string {
  const trd = longDate; // istemciyle (Blog.tsx) AYNI biçim: "4 Aralık 2026"
  const updated = new Date(post.updatedAt).getTime() - new Date(post.createdAt).getTime() > 864e5;
  const toc = parsePost(post.content).filter((b) => b.type === "h2") as { text: string; id: string }[];
  const related = relatedFor(post.slug, post.title);

  return `<nav aria-label="Konum"><a href="/">Ana Sayfa</a> › <a href="/blog">Rehber</a> › ${esc(post.title)}</nav>
<article>
  <p><small>${esc(post.category)}</small></p>
  <h1>${esc(post.title)}</h1>
  <p><small>Yayın: ${trd(post.createdAt)}${
    updated ? ` · Güncelleme: ${trd(post.updatedAt)}` : ""
  } · ${readingMinutes(post.content)} dk okuma · ${esc(SITE_INFO.name)} editörlüğü</small></p>
  ${post.excerpt ? `<p><strong>${esc(post.excerpt)}</strong></p>` : ""}
  ${
    toc.length >= 3
      ? `<nav aria-label="İçindekiler"><h2>İçindekiler</h2><ol>${toc
          .map((t) => `<li><a href="#${esc(t.id)}">${esc(t.text)}</a></li>`)
          .join("")}</ol></nav>`
      : ""
  }
  ${postBodyHtml(post.content, livePostSlugs)}
</article>
<aside><h2>İlgili sayfalar</h2><ul>${related
    .map((r) => `<li><a href="${esc(r.href)}">${esc(r.label)}</a></li>`)
    .join("")}</ul></aside>`;
}

/** KVKK / gizlilik / çerez metinleri */
export function legalContent(slug: string): string {
  const doc = legalBySlug(slug);
  if (!doc) return "";
  return `<h1>${esc(doc.title)}</h1>
<p>${esc(doc.intro)}</p>
<p><small>Son güncelleme: ${esc(SITE_INFO.legalUpdatedAt)}</small></p>
${doc.sections
  .map(
    (sec) =>
      `<section><h2>${esc(sec.heading)}</h2>${sec.paragraphs
        .map((para) => `<p>${esc(para)}</p>`)
        .join("")}</section>`
  )
  .join("")}
<nav aria-label="Yasal metinler"><ul>${[
    ...LEGAL_DOCS.filter((d) => d.slug !== doc.slug).map((d) => ({ href: `/${d.slug}`, label: d.title })),
    { href: "/iletisim", label: "İletişim" },
  ]
    .map((x) => `<li><a href="${esc(x.href)}">${esc(x.label)}</a></li>`)
    .join("")}</ul></nav>`;
}

export function contactContent(): string {
  // Site anonimdir: tek iletişim kanalı e-posta (telefon/adres/unvan yazılmaz).
  // Metin shared/copy.ts CONTACT — Iletisim.tsx ile AYNI.
  const email = SITE_INFO.email;
  return `<h1>${esc(CONTACT.h1)}</h1>
<p>${esc(CONTACT.intro)}</p>
<ul>
  <li>${esc(CONTACT.emailLabel)} <a href="mailto:${esc(email)}">${esc(email)}</a></li>
</ul>
<p>${esc(CONTACT.kvkk.once)}<a href="${esc(CONTACT.kvkk.href)}">${esc(CONTACT.kvkk.metin)}</a>${esc(CONTACT.kvkk.sonra)}</p>`;
}

export function aboutContent(): string {
  return `<h1>Hakkımızda</h1>
<p>${esc(SITE_INFO.name)}, ${esc(ABOUT_INTRO)}</p>
${ABOUT_SECTIONS.map((sec) => `<section><h2>${esc(sec.title)}</h2><p>${esc(sec.text)}</p></section>`).join("\n")}`;
}
