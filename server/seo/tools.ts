/**
 * Hesaplama araçlarının SSR kaydı (rota + sitemap).
 *
 * server/index.ts'ten BİR KEZ import edilmelidir:  import "./seo/tools";
 *
 * YAYIN BAYRAĞI: kapalı araç için registerRoute / sitemap kaydı YAPILMAZ →
 * sayfa gerçek 404 döner. Bayrakların tek kaynağı shared/tools/*.ts'tir
 * (istemci sayfası da aynı sabiti okur; rota eklense bile kapalı araç
 * NotFound çizer). Cayma aracı neden kapalı: docs/taslak/araclar-kaynaklar.md.
 *
 * Metin shared/tools/*.ts'ten gelir; istemci sayfalarıyla AYNI bilgi basılır.
 */
import { registerRoute, baseJsonLd, type RouteResult } from "./render";
import { registerSitemapSource } from "./sitemap";
import * as ld from "./jsonld";
import { faqJsonLd } from "./faq";
import { houseAdBlock } from "./content";
import { esc } from "./util";
import { SITE, SITE_NAME } from "./meta";
import {
  TAAHHUT_SAYFA, TAAHHUT_YAYINDA, ARAC_ICERIK_TARIHI, ARAC_UYARI, type AracSss, type AracBaglanti,
} from "../../shared/tools/taahhut";
import { CAYMA_SAYFA, CAYMA_YAYINDA, KAYNAK } from "../../shared/tools/cayma";

export const YAYINDA = { cayma: CAYMA_YAYINDA, taahhut: TAAHHUT_YAYINDA } as const;
export type AracAnahtar = keyof typeof YAYINDA;

type Sayfa = {
  path: string;
  title: string;
  description: string;
  h1: string;
  giris: string;
  gizlilik: string;
  formulBaslik: string;
  formul: readonly string[];
  sss: readonly AracSss[];
};

const SAYFALAR: Record<AracAnahtar, Sayfa> = { cayma: CAYMA_SAYFA, taahhut: TAAHHUT_SAYFA };

/** Yayındaki araçlar — bayrağı kapalı olan listede YOKTUR */
export const aktifAraclar = (): AracAnahtar[] =>
  (Object.keys(YAYINDA) as AracAnahtar[]).filter((k) => YAYINDA[k]);

const sssBlock = (items: readonly AracSss[]) =>
  `<section><h2>Sık Sorulan Sorular</h2><dl>${items
    .map((f) => `<dt><h3>${esc(f.q)}</h3></dt><dd><p>${esc(f.a)}</p></dd>`)
    .join("")}</dl></section>`;

const baglantiBlock = (baslik: string, items: readonly AracBaglanti[]) =>
  `<section><h2>${esc(baslik)}</h2><ul>${items
    .map((b) => `<li><a href="${esc(b.href)}">${esc(b.metin)}</a> — ${esc(b.aciklama)}</li>`)
    .join("")}</ul></section>`;

const kaynakBlock = () =>
  `<section><h2>Kaynak</h2><p>${esc(KAYNAK.ad)}${KAYNAK.madde ? `, ${esc(KAYNAK.madde)}` : ""} — ${esc(
    KAYNAK.resmiGazete
  )}. <a href="${esc(KAYNAK.url)}" rel="nofollow noopener" target="_blank">Resmî Gazete metni</a></p></section>`;

function webApp(s: Sayfa, url: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    "@id": `${url}#app`,
    name: `${SITE_NAME} ${s.h1}`,
    url,
    applicationCategory: "FinanceApplication",
    operatingSystem: "Web",
    browserRequirements: "JavaScript etkin bir tarayıcı",
    inLanguage: "tr-TR",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: 0, priceCurrency: "TRY" },
    description: s.description,
  };
}

/** Bayraktan BAĞIMSIZ saf üretici (test doğrudan çağırır). Yayın kararı kayıt aşamasındadır. */
export function renderArac(key: AracAnahtar, site: string = SITE): RouteResult {
  const s = SAYFALAR[key];
  const canonical = `${site}${s.path}`;

  const html = [
    `<h1>${esc(s.h1)}</h1>`,
    `<p>${esc(s.giris)}</p>`,
    `<p><small>${esc(s.gizlilik)}</small></p>`,
    `<section><h2>${esc(s.formulBaslik)}</h2><ol>${s.formul.map((f) => `<li>${esc(f)}</li>`).join("")}</ol></section>`,
    key === "taahhut" ? `<p>${esc(TAAHHUT_SAYFA.nereden)}</p>` : kaynakBlock(),
    `<p><strong>${esc(ARAC_UYARI)}</strong></p>`,
    key === "taahhut" ? baglantiBlock(TAAHHUT_SAYFA.secenekBaslik, TAAHHUT_SAYFA.secenekler) : "",
    houseAdBlock("arac", s.path),
    sssBlock(s.sss),
  ]
    .filter(Boolean)
    .join("\n");

  return {
    meta: {
      title: `${s.title} | ${SITE_NAME}`,
      description: s.description,
      canonical,
      modified: ARAC_ICERIK_TARIHI,
    },
    jsonld: [
      ...baseJsonLd(),
      ld.webPage({
        url: canonical,
        name: s.h1,
        description: s.description,
        dateModified: new Date(ARAC_ICERIK_TARIHI),
        mainEntityId: `${canonical}#app`,
      }),
      webApp(s, canonical),
      ld.breadcrumbs([{ name: s.h1, path: s.path }], canonical),
      faqJsonLd([...s.sss]),
    ],
    html,
  };
}

// ── Kayıt (yalnız yayındaki araçlar) ────────────────────────────────────────

for (const key of aktifAraclar()) {
  const s = SAYFALAR[key];
  registerRoute<true>({
    name: `arac-${key}`,
    match: (pathname) => (pathname === s.path ? true : null),
    render: (_p, ctx) => renderArac(key, ctx.site),
  });
}

registerSitemapSource(() =>
  aktifAraclar().map((key) => ({
    path: SAYFALAR[key].path,
    lastmod: ARAC_ICERIK_TARIHI,
    changefreq: "monthly",
    priority: "0.7",
  }))
);
