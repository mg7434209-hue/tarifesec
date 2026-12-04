/**
 * index.html kabuğuna rota bazlı <head> ve taranabilir gövde enjekte eder.
 *
 * ROTA KAYDI — yeni sayfa tipi eklemek için bu dosyaya dal EKLENMEZ;
 * kendi modülünüzden registerRoute çağırın (modül server/index.ts'ten bir kez
 * import edilmelidir). Sıra: yerleşik rotalar (statik → açılış → admin → blog
 * yazısı) → sonradan kaydedilenler → 404. match() null dönerse ya da render()
 * null dönerse sıradaki rota denenir; hiçbiri tutmazsa gerçek 404 basılır.
 *
 *   import { registerRoute, baseJsonLd } from "./seo/render";
 *   import * as ld from "./seo/jsonld";
 *
 *   registerRoute<{ slug: string }>({
 *     name: "paket-detay",
 *     match: (path) => {
 *       const m = path.match(/^\/paket\/([a-z0-9-]{1,120})$/);
 *       return m ? { slug: m[1] } : null;
 *     },
 *     async render({ slug }, ctx) {
 *       const pkg = await paketBul(slug);
 *       if (!pkg) return null;                       // → 404
 *       const canonical = `${ctx.site}/paket/${slug}`;
 *       return {
 *         meta: { title: `${pkg.name} | tarifesec.net.tr`, description: "…", canonical, modified: pkg.updatedAt },
 *         jsonld: [
 *           ...baseJsonLd(),
 *           ld.webPage({ url: canonical, name: pkg.name, description: "…" }),
 *           ld.breadcrumbs([{ name: "Ev İnterneti", path: "/paket-karsilastir" }, { name: pkg.name, path: `/paket/${slug}` }], canonical),
 *         ],
 *         html: `<h1>${esc(pkg.name)}</h1>…`,          // TEK <h1>; istemcideki sayfayla aynı bilgi
 *       };
 *     },
 *   });
 *
 * Sitemap için ayrıca: server/seo/sitemap.ts → registerSitemapSource.
 */
import { esc, jsonLdScript } from "./util";
import { SITE, SITE_NAME, OG_IMAGE, byPath, type RouteMeta } from "./meta";
import * as ld from "./jsonld";
import { FAQ, faqJsonLd } from "./faq";
import * as content from "./content";
import {
  getPackages, getMobile, getPosts, getPostBySlug, landingRows, liveLandings, lastChanged, DataUnavailable, RETRY_AFTER_SECONDS,
} from "./data";
import { landingByPath, type Landing } from "../../shared/landings";
import { plainText } from "../../shared/blog-format";
import { config } from "../config";
import { SITE_INFO, SISTER_SITES, SISTER_REL } from "../../shared/site";
import { withUtm } from "../../shared/partners";
import { pathIndex } from "../../shared/pages";
import { NOT_FOUND, siteLinks, titleWithSite } from "../../shared/copy";

export type Rendered = {
  html: string;
  status: number;
  /** Doluysa gövde basılmaz, bu adrese yönlendirilir */
  redirect?: string;
  /** 503 için Retry-After (saniye) */
  retryAfter?: number;
};

/** Veritabanı okunamadığında (DataUnavailable) istemciye söylenen bekleme süresi (data.ts) */
export { RETRY_AFTER_SECONDS };

/** Kayıtlı rotanın render() girdisi */
export type RouteContext = {
  pathname: string;
  /** Kanonik kök, sonda / yok (ör. https://www.tarifesec.net.tr) */
  site: string;
};

export type RouteHead = {
  title: string;
  description: string;
  /** Mutlak adres ya da "/" ile başlayan yol */
  canonical: string;
  noindex?: boolean;
  /** noindex ile birlikte bağlantı takibini de kapat (yönetim sayfaları) */
  nofollow?: boolean;
  ogType?: string;
  /** Makale için yayın/güncelleme zamanı (article:*) */
  published?: Date | string | null;
  modified?: Date | string | null;
};

export type RouteResult = {
  /** Varsayılan 200 */
  status?: number;
  meta: RouteHead;
  jsonld: unknown[];
  /** #root içine basılacak taranabilir gövde (tek <h1>) */
  html: string;
};

/**
 * Kalıcı yönlendirme (ör. ters sıralı karşılaştırma adresi → kanonik adres).
 * `redirect` "/" ile başlayan site içi yol olmalıdır.
 */
export type RouteRedirect = { redirect: string; status?: 301 | 302 };

export type RouteDef<P = unknown> = {
  /** Tekil ad — aynı adla ikinci kayıt öncekinin yerini alır */
  name: string;
  match(pathname: string): P | null;
  render(
    params: P,
    ctx: RouteContext
  ): Promise<RouteResult | RouteRedirect | null> | RouteResult | RouteRedirect | null;
};

const registry: RouteDef<any>[] = [];

export function registerRoute<P>(def: RouteDef<P>): void {
  const i = registry.findIndex((r) => r.name === def.name);
  if (i >= 0) registry[i] = def;
  else registry.push(def);
}

/** Her indekslenen sayfada bulunan iki şema */
export const baseJsonLd = (): unknown[] => [ld.organization(), ld.website()];

function head(opts: {
  title: string;
  description: string;
  canonical: string;
  jsonLd: unknown[];
  noindex?: boolean;
  /** noindex ile birlikte bağlantı takibini de kapat (yönetim sayfaları) */
  nofollow?: boolean;
  ogType?: string;
  /** Makale için yayın/güncelleme zamanı (article:*) */
  published?: Date | string;
  modified?: Date | string;
}) {
  const { title, description, canonical, jsonLd, noindex, nofollow, ogType = "website" } = opts;
  const iso = (d?: Date | string) => (d ? new Date(d).toISOString() : "");

  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    `<link rel="canonical" href="${esc(canonical)}" />`,
    `<meta name="robots" content="${
      noindex
        ? `noindex, ${nofollow ? "nofollow" : "follow"}`
        : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"
    }" />`,
    `<meta property="og:type" content="${esc(ogType)}" />`,
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta property="og:locale" content="tr_TR" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:url" content="${esc(canonical)}" />`,
    // SVG paylaşım görseli Facebook/WhatsApp/X/LinkedIn'de GÖRÜNMEZ — raster
    `<meta property="og:image" content="${OG_IMAGE.url}" />`,
    `<meta property="og:image:type" content="${OG_IMAGE.type}" />`,
    `<meta property="og:image:width" content="${OG_IMAGE.width}" />`,
    `<meta property="og:image:height" content="${OG_IMAGE.height}" />`,
    `<meta property="og:image:alt" content="${esc(SITE_NAME)} — internet ve mobil tarife karşılaştırma" />`,
    ...(opts.published ? [`<meta property="article:published_time" content="${iso(opts.published)}" />`] : []),
    ...(opts.modified ? [`<meta property="article:modified_time" content="${iso(opts.modified)}" />`] : []),
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(description)}" />`,
    `<meta name="twitter:image" content="${OG_IMAGE.url}" />`,
    ...(config.site.verification.bing ? [`<meta name="msvalidate.01" content="${esc(config.site.verification.bing)}" />`] : []),
    ...(config.site.verification.yandex ? [`<meta name="yandex-verification" content="${esc(config.site.verification.yandex)}" />`] : []),
    ...jsonLd.map(jsonLdScript),
  ].join("\n    ");
}

/**
 * Şablonun <head> ve <body> içeriğini değiştirir.
 * Vite'ın ürettiği <script>/<link> etiketleri korunur.
 */
function inject(template: string, headHtml: string, bodyHtml: string, navHtml = ""): string {
  // Şablondaki statik SEO etiketlerini temizle — rota bazlı olanlar gelecek
  let out = template
    .replace(/<title>[\s\S]*?<\/title>/i, "")
    .replace(/<meta\s+name="description"[^>]*>/gi, "")
    .replace(/<meta\s+name="robots"[^>]*>/gi, "")
    .replace(/<link\s+rel="canonical"[^>]*>/gi, "")
    .replace(/<meta\s+property="og:[^"]*"[^>]*>/gi, "")
    .replace(/<meta\s+name="twitter:[^"]*"[^>]*>/gi, "")
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/gi, "")
    // Etiketleri silinen başlık yorumları ve boş satırlar kalmasın
    .replace(/[ \t]*<!-- (Open Graph|Twitter) -->\n/g, "")
    .replace(/\n(?:[ \t]*\n)+/g, "\n");

  out = out.replace("</head>", `    ${headHtml}\n  </head>`);

  // Sayfanın en üstündeki reklam şeridi (Layout.tsx ile AYNI bağlantılar)
  const sister = `<nav aria-label="Reklam"><p><small>Reklam</small> · ${SISTER_SITES.map(
    (x) =>
      `<a href="${esc(withUtm(x.url, "site-geneli", "ust-serit"))}" rel="${SISTER_REL}" target="_blank">${esc(
        x.name
      )}</a> — ${esc(x.tagline)}`
  ).join(" · ")}</p></nav>`;
  bodyHtml = sister + bodyHtml + navHtml;

  // Taranabilir içerik #root içine basılır; React mount olunca değiştirir.
  out = out.replace(
    /<div id="root"><\/div>/,
    `<div id="root"><div id="ssr-content" class="max-w-4xl mx-auto px-4 py-10 prose-seo">${bodyHtml}</div></div>`
  );

  return out;
}

/**
 * Gövdenin sonundaki site gezinmesi — istemci footer'ındaki (Layout.tsx) SİTE
 * İÇİ bağlantılarla AYNI liste (shared/copy.ts siteLinks). JS çalıştırmayan
 * botlar kurumsal/yasal sayfalara ve ana bölümlere buradan ulaşır.
 * Yalnız canlı sayfalara bağlantı verilir; veri okunamıyorsa veriye bağlı
 * bağlantılar atlanır (sabit sayfalar kalır).
 */
async function siteNav(): Promise<string> {
  let hasPackages = false;
  let live = new Set<string>();
  try {
    [hasPackages, live] = await Promise.all([getPackages().then((p) => p.length > 0), liveLandings()]);
  } catch {
    /* veri yok → yalnız sabit bağlantılar */
  }
  return `<nav aria-label="Site"><ul>${siteLinks({ hasPackages, live })
    .map((l) => `<li><a href="${esc(l.href)}">${esc(l.label)}</a></li>`)
    .join("")}</ul></nav>`;
}

// ── Yerleşik rotalar ────────────────────────────────────────────────────────

// Bilinen statik rotalar (shared/routes.ts)
registerRoute<RouteMeta>({
  name: "statik",
  match: (pathname) => byPath(pathname) ?? null,
  async render(route) {
    const canonical = `${SITE}${route.path === "/" ? "/" : route.path}`;
    const faq = FAQ[route.path] ?? [];
    const extra: unknown[] = [];
    if (faq.length) extra.push(faqJsonLd(faq));

    let body = "";
    let modified: Date | null = null;
    let noindex = false;
    let pageType: Parameters<typeof ld.webPage>[0]["type"] = "WebPage";
    let mainEntityId: string | undefined;

    if (route.path === "/") {
      const [pkgs, mob, live] = await Promise.all([getPackages(), getMobile(), liveLandings()]);
      body = content.homeContent(pkgs, mob, live);
      modified = lastChanged([...pkgs, ...mob]);
      if (pkgs.length) extra.push(ld.packageList(pkgs));
    } else if (route.path === "/paket-karsilastir") {
      const [pkgs, live] = await Promise.all([getPackages(), liveLandings()]);
      body = content.packagesContent(pkgs, live, pathIndex("internet", pkgs));
      modified = lastChanged(pkgs);
      pageType = "CollectionPage";
      if (pkgs.length) {
        extra.push(ld.packageList(pkgs, { url: canonical }));
        mainEntityId = `${canonical}#list`;
      }
    } else if (route.path === "/mobil-tarifeler") {
      const [rows, live] = await Promise.all([getMobile(), liveLandings()]);
      body = content.mobileContent(rows, live, pathIndex("mobil", rows));
      modified = lastChanged(rows);
      pageType = "CollectionPage";
      if (rows.length) {
        extra.push(ld.mobileList(rows, { url: canonical }));
        mainEntityId = `${canonical}#list`;
      }
    } else if (route.path === "/hiz-testi") {
      body = content.speedTestContent();
      extra.push(ld.speedTestApp());
      mainEntityId = `${SITE}/hiz-testi#app`;
    } else if (route.path === "/blog") {
      const posts = await getPosts();
      body = content.blogContent(posts);
      modified = lastChanged(posts);
      pageType = "CollectionPage";
      if (posts.length) {
        extra.push(ld.blogList(posts));
        mainEntityId = `${canonical}#list`;
      } else {
        // Yazı yokken sayfa boş bir kabuktur (ince içerik): indekslenmez,
        // sitemap'e de girmez (bkz. sitemap.ts). İlk yazıyla kendiliğinden açılır.
        noindex = true;
      }
    } else if (route.path === "/hakkimizda") {
      body = content.aboutContent();
      pageType = "AboutPage";
      modified = new Date(SITE_INFO.contentUpdatedAt);
    } else if (route.path === "/iletisim") {
      body = content.contactContent();
      pageType = "ContactPage";
      modified = new Date(SITE_INFO.contentUpdatedAt);
    } else if (["/kvkk", "/gizlilik", "/cerez-politikasi"].includes(route.path)) {
      body = content.legalContent(route.path.slice(1));
      modified = new Date(SITE_INFO.legalUpdatedAt);
    }

    return {
      meta: { title: route.title, description: route.description, canonical, noindex },
      jsonld: [
        ...baseJsonLd(),
        ld.webPage({
          url: canonical,
          name: route.title,
          description: route.description,
          type: pageType,
          dateModified: modified,
          mainEntityId,
        }),
        ld.breadcrumbs([{ name: route.label, path: route.path }], canonical),
        ...extra,
      ],
      html: body,
    };
  },
});

// Arama niyetine özel açılış sayfaları (shared/landings.ts)
registerRoute<Landing>({
  name: "acilis",
  match: (pathname) => landingByPath(pathname) ?? null,
  async render(landing) {
    const [rows, live, all] = await Promise.all([
      landingRows(landing),
      liveLandings(),
      landing.kind === "internet" ? getPackages() : getMobile(),
    ]);

    // Boş liste = ince içerik; 404'e düşer (sitemap'te de yok)
    if (!rows.length) return null;

    const canonical = `${SITE}${landing.path}`;
    const parent =
      landing.kind === "internet"
        ? { name: "Ev İnterneti", path: "/paket-karsilastir" }
        : { name: "Mobil Tarifeler", path: "/mobil-tarifeler" };
    const listLd =
      landing.kind === "internet"
        ? ld.packageList(rows as any, { name: landing.label, url: canonical })
        : ld.mobileList(rows as any, { name: landing.label, url: canonical });

    return {
      meta: { title: landing.title, description: landing.description, canonical },
      jsonld: [
        ...baseJsonLd(),
        ld.webPage({
          url: canonical,
          name: landing.title,
          description: landing.description,
          type: "CollectionPage",
          dateModified: lastChanged(rows),
          mainEntityId: `${canonical}#list`,
        }),
        ld.breadcrumbs([parent, { name: landing.label, path: landing.path }], canonical),
        listLd,
        ...(landing.faq.length ? [faqJsonLd(landing.faq)] : []),
      ],
      // Detay bağlantıları tablonun TAM listesinden hesaplanır (slug ayırıcıları tutarlı kalsın)
      html: content.landingContent(landing, rows, live, pathIndex(landing.kind, all)),
    };
  },
});

// Yönetim paneli — indekslenmez, içerik basılmaz
registerRoute<true>({
  name: "admin",
  match: (pathname) => (pathname === "/admin" || pathname.startsWith("/admin/") ? true : null),
  render: () => ({
    meta: {
      title: `Yönetim Paneli | ${SITE_NAME}`,
      description: "Yetkili erişim.",
      canonical: `${SITE}/admin`,
      noindex: true,
      nofollow: true,
    },
    jsonld: [],
    html: "",
  }),
});

// Blog yazısı
registerRoute<{ slug: string }>({
  name: "blog-yazi",
  match: (pathname) => {
    const m = pathname.match(/^\/blog\/([A-Za-z0-9\-_%]{1,300})$/);
    if (!m) return null;
    try {
      return { slug: decodeURIComponent(m[1]) };
    } catch {
      return null; // bozuk %-kodlama → 404
    }
  },
  async render({ slug }) {
    const post = await getPostBySlug(slug);
    if (!post || !post.isPublished) return null;
    // Yayındaki yazılar: gövdede taslağa çekilmiş yazıya giden iç bağlantı düz
    // metne iner (shared/blog-format.ts). Liste okunamazsa bağlantılara dokunulmaz.
    const liveSlugs = await getPosts().then((ps) => ps.map((x) => x.slug)).catch(() => null);

    const canonical = `${SITE}/blog/${post.slug}`;
    const description =
      post.excerpt ?? plainText(post.content).slice(0, 155).replace(/\s+\S*$/, "") + "…";

    return {
      meta: {
        // Uzun başlıkta sonek kısalır/düşer (≤ 75) — istemci (Blog.tsx) AYNI işlevi çağırır
        title: titleWithSite(post.title),
        description,
        canonical,
        ogType: "article",
        published: post.createdAt,
        modified: post.updatedAt,
      },
      jsonld: [
        ...baseJsonLd(),
        ld.webPage({
          url: canonical,
          name: post.title,
          description,
          dateModified: post.updatedAt,
          mainEntityId: `${canonical}#article`,
        }),
        ld.breadcrumbs(
          [
            { name: "Rehber", path: "/blog" },
            { name: post.title, path: `/blog/${post.slug}` },
          ],
          canonical
        ),
        ld.article(post),
      ],
      html: content.postContent(post, liveSlugs),
    };
  },
});

export async function renderRoute(pathname: string, template: string): Promise<Rendered> {
  const ctx: RouteContext = { pathname, site: SITE };

  try {
    return await renderMatched(pathname, template, ctx);
  } catch (err) {
    if (!(err instanceof DataUnavailable)) throw err;
    // Veritabanı okunamadı ve son iyi veri yok: "sayfa yok" (404 + noindex)
    // DEĞİL, geçici hata. Arama motoru sayfayı dizinden düşürmez, sonra yeniden dener.
    console.warn(`[seo] ${pathname}: ${err.message} → 503`);
    return {
      status: 503,
      retryAfter: RETRY_AFTER_SECONDS,
      html: inject(
        template,
        head({
          title: `Geçici olarak kullanılamıyor | ${SITE_NAME}`,
          description: "Sayfa şu anda görüntülenemiyor. Lütfen birkaç dakika sonra yeniden deneyin.",
          canonical: `${SITE}${pathname}`,
          jsonLd: [],
        }),
        `<h1>Geçici olarak kullanılamıyor</h1>
       <p>Sayfa şu anda görüntülenemiyor. Lütfen birkaç dakika sonra yeniden deneyin.</p>`,
        await siteNav()
      ),
    };
  }
}

async function renderMatched(pathname: string, template: string, ctx: RouteContext): Promise<Rendered> {
  for (const def of registry) {
    const params = def.match(pathname);
    if (params === null || params === undefined) continue;
    const out = await def.render(params, ctx);
    if (!out) continue;
    if ("redirect" in out) {
      // Yalnız site içi yol; "//host" biçimi (açık yönlendirme) reddedilir
      if (!/^\/(?!\/)/.test(out.redirect)) continue;
      return { status: out.status ?? 301, html: "", redirect: out.redirect };
    }

    const m = out.meta;
    return {
      status: out.status ?? 200,
      html: inject(
        template,
        head({
          title: m.title,
          description: m.description,
          canonical: m.canonical.startsWith("/") ? `${SITE}${m.canonical}` : m.canonical,
          jsonLd: out.jsonld,
          noindex: m.noindex,
          nofollow: m.nofollow,
          ogType: m.ogType,
          published: m.published ?? undefined,
          modified: m.modified ?? undefined,
        }),
        out.html,
        // Yönetim paneli (noindex, nofollow) gövdesizdir — gezinme de basılmaz
        m.nofollow ? "" : await siteNav()
      ),
    };
  }

  // ── 404 — gerçek 404 durum kodu (soft-404 değil) ──────────────────────────
  return {
    status: 404,
    html: inject(
      template,
      head({
        title: NOT_FOUND.title,
        description: NOT_FOUND.description,
        canonical: `${SITE}${pathname}`,
        noindex: true,
        jsonLd: [],
      }),
      // İstemcideki NotFound.tsx AYNI metni ve bağlantıları çizer (shared/copy.ts)
      `<h1>${esc(NOT_FOUND.h1)}</h1>
       <p>${esc(NOT_FOUND.text)}</p>
       <ul>${NOT_FOUND.links.map((l) => `<li><a href="${esc(l.href)}">${esc(l.label)}</a></li>`).join("")}</ul>`,
      await siteNav()
    ),
  };
}
