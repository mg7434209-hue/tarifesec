/**
 * SEO regresyon denetimi — `npm test` ile çalışır, veritabanı GEREKMEZ.
 *
 * Profesyonel SEO'nun sessizce bozulduğu yerler: ikinci <h1>, kesilen
 * başlık, eksik açıklama, bozuk JSON-LD, kırık iç bağlantı, uzun özet.
 * Bunların hiçbiri sayfayı çökertmez — bu yüzden ancak bir test yakalar.
 */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { renderRoute } from "../server/seo/render";
import { postContent } from "../server/seo/content";
import { ROUTES } from "../shared/routes";
import { LANDINGS } from "../shared/landings";
import { SEED_POSTS } from "../drizzle/seed-posts";
import { parsePost, plainText } from "../shared/blog-format";
import { relatedFor } from "../shared/blog-related";
import { TAAHHUT_SAYFA, TAAHHUT_YAYINDA } from "../shared/tools/taahhut";
import { CAYMA_SAYFA, CAYMA_YAYINDA } from "../shared/tools/cayma";

after(() => setTimeout(() => process.exit(0), 50).unref());

const TEMPLATE = `<!doctype html><html lang="tr"><head><title>x</title></head><body><div id="root"></div></body></html>`;

const metaOf = (html: string, re: RegExp) => html.match(re)?.[1] ?? "";

function checkPage(path: string, html: string) {
  const h1 = (html.match(/<h1[\s>]/g) ?? []).length;
  assert.equal(h1, 1, `${path}: tam olarak bir <h1> olmalı (bulunan: ${h1})`);

  const title = metaOf(html, /<title>([^<]*)<\/title>/);
  assert.ok(title.length >= 20 && title.length <= 75, `${path}: başlık 20–75 karakter olmalı (${title.length}): ${title}`);

  const desc = metaOf(html, /<meta name="description" content="([^"]*)"/);
  assert.ok(desc.length >= 50 && desc.length <= 170, `${path}: açıklama 50–170 karakter olmalı (${desc.length})`);

  const canonical = metaOf(html, /<link rel="canonical" href="([^"]*)"/);
  assert.match(canonical, /^https:\/\/[^/]+(\/|\/[^?#]*)$/, `${path}: canonical mutlak ve sorgusuz olmalı`);

  assert.ok(!/undefined|NaN|\[object Object\]/.test(html), `${path}: çıktıda undefined/NaN var`);

  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    assert.doesNotThrow(() => JSON.parse(m[1]), `${path}: JSON-LD geçersiz`);
  }
}

for (const r of ROUTES) {
  test(`sayfa ${r.path}`, async () => {
    const { html, status } = await renderRoute(r.path, TEMPLATE);
    assert.equal(status, 200);
    checkPage(r.path, html);
  });
}

test("bilinmeyen adres gerçek 404 + noindex döner", async () => {
  const { html, status } = await renderRoute("/yok-boyle-bir-sayfa", TEMPLATE);
  assert.equal(status, 404);
  assert.match(html, /noindex/);
});

test("açılış sayfası meta uzunlukları", () => {
  for (const l of LANDINGS) {
    assert.ok(l.title.length <= 75, `${l.path}: başlık uzun (${l.title.length})`);
    assert.ok(l.description.length >= 50 && l.description.length <= 170, `${l.path}: açıklama ${l.description.length}`);
    assert.ok(l.intro.length >= 1 && l.faq.length >= 1, `${l.path}: giriş ve SSS gerekli`);
  }
  assert.equal(new Set(LANDINGS.map((l) => l.path)).size, LANDINGS.length, "yinelenen açılış adresi");
});

const KNOWN = new Set([
  ...ROUTES.map((r) => r.path),
  ...LANDINGS.map((l) => l.path),
  ...SEED_POSTS.map((p) => `/blog/${p.slug}`),
  // Yalnız YAYINDAKİ araç sayfaları (bayrağı kapalı araca bağlantı kırık sayılır)
  ...(TAAHHUT_YAYINDA ? [TAAHHUT_SAYFA.path] : []),
  ...(CAYMA_YAYINDA ? [CAYMA_SAYFA.path] : []),
]);

test("rehber yazıları: özet, slug, iç bağlantılar", () => {
  const slugs = new Set<string>();
  for (const p of SEED_POSTS) {
    assert.ok(!slugs.has(p.slug), `yinelenen slug: ${p.slug}`);
    slugs.add(p.slug);
    assert.match(p.slug, /^[a-z0-9-]+$/, `${p.slug}: slug yalnız küçük harf/rakam/tire`);
    assert.ok(p.excerpt.length >= 70 && p.excerpt.length <= 160, `${p.slug}: özet 70–160 karakter (${p.excerpt.length})`);
    assert.ok(plainText(p.content).split(" ").length >= 200, `${p.slug}: yazı çok kısa (ince içerik, en az 200 kelime)`);

    for (const b of parsePost(p.content)) {
      const parts = b.type === "p" ? b.parts : b.type === "ul" ? b.items.flat() : [];
      for (const x of parts) {
        if ("href" in x) {
          const path = x.href.split("#")[0];
          assert.ok(KNOWN.has(path), `${p.slug}: kırık iç bağlantı ${x.href}`);
        }
      }
    }
    for (const r of relatedFor(p.slug, p.title)) {
      assert.ok(KNOWN.has(r.href), `${p.slug}: ilgili sayfa bağlantısı kırık ${r.href}`);
    }
  }
});

test("rehber yazısı SSR çıktısı tek h1 ve güvenli bağlantılar içerir", () => {
  const now = new Date();
  for (const p of SEED_POSTS) {
    const html = postContent({
      ...p, id: 1, tags: null, coverImage: null, author: "tarifesec.net.tr",
      isPublished: true, viewCount: 0, createdAt: now, updatedAt: now,
    } as any);
    assert.equal((html.match(/<h1[\s>]/g) ?? []).length, 1, `${p.slug}: tek h1`);
    assert.ok(!/href="(https?:)?\/\//.test(html), `${p.slug}: rehber gövdesinde dış bağlantı olmamalı`);
  }
});

test("işaretleme dış ve protokolsüz bağlantıyı reddeder", () => {
  const blocks = parsePost("[kötü](//kotu.site) ve [dış](https://x.com) ve [iyi](/hiz-testi)");
  const p = blocks[0];
  assert.equal(p.type, "p");
  const links = (p as any).parts.filter((x: any) => "href" in x);
  assert.deepEqual(links.map((x: any) => x.href), ["/hiz-testi"]);
});

// ── Anonimlik, reklam etiketleme, blog indeksleme, kapalı uçlar ─────────────

import express from "express";
import { sitemapEntries, registerSitemapSource, sitemapSourcesForTests } from "../server/seo/sitemap";
import { registerRoute } from "../server/seo/render";
import { houseAdBlock, blogContent } from "../server/seo/content";
import * as ld from "../server/seo/jsonld";
import { pingIndexNow, __resetIndexNowForTests } from "../server/seo/indexnow";
import { SISTER_SITES } from "../shared/site";
import { LEGAL_DOCS } from "../shared/legal";
import leadsRouter from "../server/routes/leads";

const ALL_PATHS = [...ROUTES.map((r) => r.path), "/yok-boyle-bir-sayfa", "/admin"];

/** <a ...> etiketlerinden href'i verilen alan adına gidenler */
const linksTo = (html: string, host: string) =>
  [...html.matchAll(/<a\s[^>]*>/g)].map((m) => m[0]).filter((a) => a.includes(`//${host}`));

test("kendi sitelerimize giden her bağlantı Reklam etiketli, sponsored ve UTM'li", async () => {
  for (const path of ALL_PATHS) {
    const { html } = await renderRoute(path, TEMPLATE);
    assert.ok(!/grup site/i.test(html), `${path}: sahiplik bildiren "grup siteleri" ifadesi kalmış`);
    assert.match(html, /<nav aria-label="Reklam"><p><small>Reklam<\/small>/, `${path}: üst şeritte görünür "Reklam" etiketi yok`);
    for (const site of SISTER_SITES) {
      const links = linksTo(html, site.host);
      assert.ok(links.length >= 1, `${path}: ${site.host} bağlantısı yok`);
      for (const a of links) {
        assert.match(a, /rel="[^"]*\bsponsored\b[^"]*"/, `${path}: sponsored eksik → ${a}`);
        assert.match(a, /rel="[^"]*\bnoopener\b[^"]*"/, `${path}: noopener eksik → ${a}`);
        assert.match(a, /utm_source=tarifesec/, `${path}: UTM eksik → ${a}`);
        assert.match(a, /utm_medium=house_ad/, `${path}: utm_medium eksik → ${a}`);
      }
    }
    // Site dışına giden HİÇBİR bağlantı etiketsiz/sponsored'sız olmamalı
    for (const m of html.matchAll(/<a\s[^>]*href="https?:\/\/[^"]*"[^>]*>/g)) {
      assert.match(m[0], /\bsponsored\b/, `${path}: sponsored olmayan dış bağlantı → ${m[0]}`);
    }
  }
});

test("SSR reklam bloğu TEK reklam basar ve etiketlidir", () => {
  for (const type of ["anasayfa", "paket-liste", "mobil-liste", "landing"]) {
    const html = houseAdBlock(type);
    assert.equal((html.match(/<a\s/g) ?? []).length, 1, `${type}: tam olarak bir reklam bağlantısı`);
    assert.match(html, /<small>Reklam<\/small>/, `${type}: görünür etiket`);
    assert.match(html, /rel="[^"]*\bsponsored\b/, `${type}: sponsored`);
    assert.match(html, new RegExp(`utm_campaign=${type}`), `${type}: utm_campaign sayfa türü olmalı`);
    assert.match(html, /utm_content=icerik-alti/, `${type}: utm_content alan olmalı`);
  }
});

const PHONE_RE = /(?:\+?90|\b0)[\s.(-]*[2-5]\d{2}[\s.)-]*\d{3}[\s.-]*\d{2}[\s.-]*\d{2}\b/;

test("hiçbir sayfada telefon, adres, form ya da 'sizi arayalım' yok", async () => {
  for (const path of ALL_PATHS) {
    const { html } = await renderRoute(path, TEMPLATE);
    // Ölçek/fiyat rakamları JSON-LD'de olabilir; görünür gövde + şemalar birlikte taranır
    assert.ok(!PHONE_RE.test(html), `${path}: telefon numarası deseni`);
    assert.ok(!/href="tel:/i.test(html), `${path}: tel: bağlantısı`);
    assert.ok(!/<form[\s>]/i.test(html), `${path}: form etiketi`);
    assert.ok(!/sizi araya|sizi ara[rs]|teklif formu|teklif talep|numaranızı bırak/i.test(html), `${path}: lead ifadesi`);
    assert.ok(!/"(telephone|address|legalName|faxNumber|taxID|vatID|founder)"/.test(html), `${path}: JSON-LD'de kimlik alanı`);
  }
});

test("Organization şeması anonim: yalnız e-posta", () => {
  const org = ld.organization() as Record<string, unknown>;
  for (const k of ["telephone", "address", "legalName", "founder", "taxID", "vatID", "contactPoint"]) {
    assert.ok(!(k in org), `Organization.${k} yazılmamalı`);
  }
  assert.equal(org.email, "info@tarifesec.net.tr");
});

test("yasal metinler kaldırılan teklif formunu anlatmaz, gerçek işlemeyi anlatır", () => {
  const text = LEGAL_DOCS.map((d) => [d.intro, ...d.sections.flatMap((s) => [s.heading, ...s.paragraphs])].join("\n")).join("\n");
  assert.ok(!/teklif/i.test(text), "yasal metinde 'teklif' geçiyor");
  assert.ok(!/telefon numara/i.test(text), "yasal metinde telefon numarası toplama anlatımı");
  assert.ok(!/sizinle iletişime geç|sizi ara/i.test(text), "yasal metinde geri arama anlatımı");
  assert.match(text, /tsv/, "ziyaretçi sayacı çerezi anlatılmalı");
  assert.match(text, /Hız testi/, "hız testi kaydı anlatılmalı");
  // Ölçüm KOŞULLU anlatılır; "analiz çerezi yoktur" gibi kesin inkâr kalmamalı
  assert.match(text, /yalnızca çerez bildiriminde onay verirseniz/);
  assert.ok(!/analiz çerezi[^.]*BULUNMAZ/.test(text), "analiz çerezi için kesin inkâr kalmış");
});

test("yazı yokken /blog noindex ve sitemap dışı; yazı varken ItemList", async () => {
  // Test ortamında veritabanı yok → yayınlanmış yazı listesi boş
  const { html, status } = await renderRoute("/blog", TEMPLATE);
  assert.equal(status, 200);
  assert.match(html, /<meta name="robots" content="noindex, follow"/);
  assert.ok(!html.includes('"ItemList"'), "boş blogda ItemList olmamalı");

  const locs = (await sitemapEntries()).map((e) => e.loc);
  assert.ok(!locs.some((l) => l.endsWith("/blog")), "boş /blog sitemap'te olmamalı");
  assert.ok(locs.some((l) => l.endsWith("/paket-karsilastir")));

  const list = ld.blogList(SEED_POSTS.slice(0, 3)) as any;
  assert.equal(list["@type"], "ItemList");
  assert.equal(list.itemListElement.length, 3);
  assert.match(list.itemListElement[0].url, /\/blog\/[a-z0-9-]+$/);
  assert.equal((blogContent([]).match(/<h1[\s>]/g) ?? []).length, 1);
});

test("sitemap: bilinmeyen tarih için lastmod yazılmaz, kayıtlı kaynaklar eklenir", async () => {
  registerSitemapSource(async () => [
    { path: "/test-kaynak/a", lastmod: new Date("2026-11-01T10:00:00Z") },
    { path: "/test-kaynak/b" },
    { path: "kotu-yol" },
  ]);
  registerSitemapSource(() => {
    throw new Error("bozuk kaynak");
  });
  const entries = await sitemapEntries();
  const by = (suffix: string) => entries.find((e) => e.loc.endsWith(suffix));

  assert.equal(by("/test-kaynak/a")?.lastmod, "2026-11-01");
  assert.ok(by("/test-kaynak/b") && by("/test-kaynak/b")!.lastmod === undefined);
  assert.ok(!entries.some((e) => e.loc.includes("kotu-yol")));
  // Veri yokken (DB'siz) veri sayfalarının tarihi bilinmez → uydurma tarih yok
  assert.equal(by("/paket-karsilastir")?.lastmod, undefined);
  assert.equal(by("/hiz-testi")?.lastmod, undefined);
  assert.match(by("/kvkk")?.lastmod ?? "", /^\d{4}-\d{2}-\d{2}$/);
  for (const e of entries) assert.ok(e.lastmod === undefined || /^\d{4}-\d{2}-\d{2}$/.test(e.lastmod), e.loc);
});

test("registerRoute: yeni sayfa tipi dal eklemeden render edilir, null → 404", async () => {
  registerRoute<{ id: string }>({
    name: "test-rota",
    match: (p) => {
      const m = p.match(/^\/test-rota\/([a-z]+)$/);
      return m ? { id: m[1] } : null;
    },
    render: ({ id }, ctx) =>
      id === "yok"
        ? null
        : {
            meta: { title: `Test rotası ${id} | tarifesec.net.tr`, description: "x".repeat(60), canonical: `/test-rota/${id}` },
            jsonld: [{ "@context": "https://schema.org", "@type": "WebPage", url: `${ctx.site}/test-rota/${id}` }],
            html: `<h1>Test ${id}</h1>`,
          },
  });

  const ok = await renderRoute("/test-rota/abc", TEMPLATE);
  assert.equal(ok.status, 200);
  assert.match(ok.html, /<h1>Test abc<\/h1>/);
  assert.match(ok.html, /<link rel="canonical" href="https:\/\/[^"]+\/test-rota\/abc"/);
  assert.match(ok.html, /index, follow/);

  const missing = await renderRoute("/test-rota/yok", TEMPLATE);
  assert.equal(missing.status, 404);
  assert.match(missing.html, /noindex/);
});

test("IndexNow: anahtar yoksa gönderilmez; 10 dakikada en çok bir bildirim", async () => {
  const realFetch = globalThis.fetch;
  const prevKey = process.env.INDEXNOW_KEY;
  const prevEnv = process.env.NODE_ENV;
  const calls: string[][] = [];
  globalThis.fetch = (async (_url: any, init: any) => {
    calls.push(JSON.parse(init.body).urlList);
    return new Response(null, { status: 200 });
  }) as any;

  try {
    delete process.env.INDEXNOW_KEY;
    __resetIndexNowForTests();
    assert.match((await pingIndexNow(["/blog"])).error ?? "", /INDEXNOW_KEY/);
    assert.equal(calls.length, 0);

    process.env.INDEXNOW_KEY = "testanahtar12345";
    process.env.NODE_ENV = "test";
    const first = await pingIndexNow(["/blog/a", "https://baska-site.example/x"]);
    assert.equal(first.sent, 1, "yol mutlak adrese çevrilir, yabancı alan adı elenir");
    assert.match(calls[0][0], /^https:\/\/[^/]+\/blog\/a$/);

    const second = await pingIndexNow(["/blog/b"]);
    assert.equal(second.sent, 0);
    assert.equal(second.queued, 1, "sınıra takılan adres sıraya alınır");
    assert.equal(calls.length, 1);
  } finally {
    __resetIndexNowForTests();
    globalThis.fetch = realFetch;
    if (prevKey === undefined) delete process.env.INDEXNOW_KEY;
    else process.env.INDEXNOW_KEY = prevKey;
    if (prevEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = prevEnv;
  }
});

test("POST /api/leads kapalı (410) — telefon/başvuru kaydı alınmaz", async () => {
  const app = express();
  app.use(express.json());
  app.use("/api/leads", leadsRouter);
  const server = app.listen(0);
  try {
    const { port } = server.address() as { port: number };
    const res = await fetch(`http://127.0.0.1:${port}/api/leads`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: "05" + "321234567", name: "Deneme" }),
    });
    assert.equal(res.status, 410);
    assert.ok((await res.json()).error);
  } finally {
    server.close();
  }
});

// ── Doğrulama bulguları (B1–B12) ────────────────────────────────────────────

test("B5: rehber başlığı sonekle 75'i aşmaz (tüm seed yazıları); sonek kısalır ya da düşer", async () => {
  const { titleWithSite } = await import("../shared/copy");
  assert.equal(titleWithSite("Kısa başlık"), "Kısa başlık | tarifesec.net.tr");
  const a = "x".repeat(60);
  assert.equal(titleWithSite(a), `${a} | tarifesec`, "uzun başlıkta sonek kısalır");
  const b = "x".repeat(70);
  assert.equal(titleWithSite(b), b, "o da sığmazsa sonek yazılmaz");
  for (const p of SEED_POSTS) {
    const t = titleWithSite(p.title);
    assert.ok(t.length <= 75, `${p.slug}: başlık ${t.length} karakter: ${t}`);
    assert.ok(t.startsWith(p.title), `${p.slug}: yazı başlığı kesilmemeli`);
  }
});

test("B3: veritabanı hatası 'kayıt yok'tan ayrılır — son iyi veri, yoksa DataUnavailable → 503", async () => {
  const { cachedList, DataUnavailable, getPostBySlug, invalidateData } = await import("../server/seo/data");
  const prev = process.env.DATABASE_URL;
  process.env.DATABASE_URL = "postgres://test@127.0.0.1:1/yok";
  try {
    // 1) Hiç iyi veri yokken hata → boş liste DEĞİL, DataUnavailable
    let fail = true;
    let calls = 0;
    const list = cachedList<number>("test", async () => {
      calls++;
      if (fail) throw new Error("ECONNREFUSED");
      return [1, 2, 3];
    }, 60_000);
    await assert.rejects(list(), (e) => e instanceof DataUnavailable);

    // 2) Başarılı okuma saklanır; önbellek süresi içinde yeniden sorgulanmaz
    fail = false;
    assert.deepEqual(await list(), [1, 2, 3]);
    const before = calls;
    await list();
    assert.equal(calls, before);

    // 3) invalidateData sonrası yeniden sorgulanır; hata olursa SON İYİ veri döner
    fail = true;
    invalidateData();
    assert.deepEqual(await list(), [1, 2, 3], "hata durumunda son bilinen iyi veri");
    assert.equal(calls, before + 1, "invalidateData sonrası veritabanına gidilmeli");

    // 4) Tek yazı: sorgu hatası (ve liste önbelleği yok) → null (404) DEĞİL, DataUnavailable
    await assert.rejects(
      getPostBySlug("herhangi", async () => {
        throw new Error("ECONNREFUSED");
      }),
      (e) => e instanceof DataUnavailable
    );
    // Gerçekten olmayan yazı (sorgu başarılı, satır yok) → null → 404
    assert.equal(await getPostBySlug("yok", async () => undefined), null);

    // 5) Rota DataUnavailable fırlatırsa: 503 + Retry-After, noindex YOK
    registerRoute<true>({
      name: "test-db-yok",
      match: (p) => (p === "/test-db-yok" ? true : null),
      render: () => {
        throw new DataUnavailable("test");
      },
    });
    const out = await renderRoute("/test-db-yok", TEMPLATE);
    assert.equal(out.status, 503);
    assert.equal(out.retryAfter, 120);
    assert.ok(!/noindex/.test(out.html), "503 sayfası noindex taşımamalı");
    assert.equal((out.html.match(/<h1[\s>]/g) ?? []).length, 1);

    // 6) Sitemap kaynağı okunamıyorsa eksik sitemap üretilmez (rota 503'e çevirir)
    const boom = () => {
      throw new DataUnavailable("test");
    };
    registerSitemapSource(boom);
    await assert.rejects(sitemapEntries(), (e) => e instanceof DataUnavailable);
    sitemapSourcesForTests().splice(sitemapSourcesForTests().indexOf(boom), 1);
  } finally {
    if (prev === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = prev;
  }
});

test("B1/B2/B7/B8: liste SSR'ı salt fiyat sırasında, resmi bağlantı nofollow, metin shared/copy'den", async () => {
  const { packagesContent, mobileContent, homeContent, speedTestContent } = await import("../server/seo/content");
  const copy = await import("../shared/copy");
  const T = new Date("2026-11-01T10:00:00Z");
  const pkg = (o: Record<string, unknown>) =>
    ({ type: "fiber", downloadSpeed: 100, uploadSpeed: null, priceNoCommitment: null, commitmentMonths: 12, dataLimit: null,
      modemIncluded: false, features: null, isFeatured: false, lastScrapedAt: null, lastVerifiedAt: null, campaignEndsAt: null,
      affiliateUrl: null, officialUrl: null, createdAt: T, updatedAt: T, ...o }) as any;
  const pkgs = [
    // Pahalı ve "öne çıkan" — listede öne ALINMAMALI
    pkg({ id: 1, operator: "Superonline", operatorSlug: "superonline", name: "Fiber 500", priceMonthly: 1350, isFeatured: true,
      affiliateUrl: "https://ortak.example/x", officialUrl: "https://www.superonline.net/p" }),
    pkg({ id: 2, operator: "TurkNet", operatorSlug: "turknet", name: "Giga", priceMonthly: 889 }),
    pkg({ id: 3, operator: "Superonline", operatorSlug: "superonline", type: "kablosuz", name: "Superbox", priceMonthly: 990 }),
  ];
  const html = packagesContent(pkgs, new Set());
  const order = [...html.matchAll(/<li>\s*<h3>([^<]+)<\/h3>/g)].map((m) => m[1]);
  assert.deepEqual(order, ["TurkNet Giga", "Superonline Superbox", "Superonline Fiber 500"], "salt fiyata göre artan");
  assert.match(html, /1\.350 ₺\/ay/, "fiyat biçimi 1.350 ₺");
  assert.match(html, /<a href="https:\/\/www\.superonline\.net\/p" rel="nofollow noopener" target="_blank">Superonline resmi sayfası<\/a>/);
  assert.ok(!html.includes("ortak.example"), "affiliateUrl basılmaz");
  assert.ok(!/sponsored[^>]*>[^<]*resmi sayfası/.test(html));
  assert.ok(!/Öne [Çç]ıkan/.test(html));
  assert.ok(html.includes(`<h1>${copy.PACKAGES_H1}</h1>`));
  assert.ok(html.includes(copy.packagesIntro(pkgs)) && html.includes(copy.packagesSummaryText(pkgs)));
  // Türler veriden: ADSL verisi yokken "ADSL" denmez
  assert.equal(copy.packagesIntro(pkgs).startsWith("Fiber ve kablosuz ev interneti paketlerini"), true);
  assert.ok(!/ADSL/.test(html));

  const mob = (o: Record<string, unknown>) =>
    ({ gbLimit: 20, minuteLimit: null, isContract: true, features: null, isFeatured: false, lastScrapedAt: null, lastVerifiedAt: null,
      campaignEndsAt: null, affiliateUrl: null, officialUrl: null, createdAt: T, updatedAt: T, ...o }) as any;
  const rows = [
    mob({ id: 1, operator: "Turkcell", operatorSlug: "turkcell", name: "Platin", priceMonthly: 600, isFeatured: true }),
    mob({ id: 2, operator: "Vodafone", operatorSlug: "vodafone", name: "Red", priceMonthly: 450 }),
  ];
  const mhtml = mobileContent(rows, new Set());
  assert.deepEqual([...mhtml.matchAll(/<li>\s*<h3>([^<]+)<\/h3>/g)].map((m) => m[1]), ["Vodafone Red", "Turkcell Platin"]);
  assert.ok(mhtml.includes(copy.mobileIntro(rows)) && mhtml.includes(copy.mobileSummaryText(rows)));
  assert.match(copy.mobileIntro(rows), /^Faturalı mobil tarifeleri/, "faturasız veri yokken 'faturasız' denmez");
  assert.deepEqual(copy.contractKinds(rows), ["faturalı"]);

  const home = homeContent(pkgs, rows, new Set());
  assert.ok(home.includes(`<h1>${copy.HOME_H1.replace(/'/g, "&#39;")}</h1>`));
  assert.ok(home.includes(copy.homeMobileText(rows)));
  assert.ok(!/ADSL|faturasız/.test(home));

  const hiz = speedTestContent();
  assert.ok(hiz.includes(`<h1>${copy.HIZ.h1}</h1>`) && hiz.includes(copy.HIZ.nasil[0]));

  // Sabit açıklamalarda operatör adı / veride olmayan tür sayılmaz
  for (const r of ROUTES.filter((x) => ["/", "/paket-karsilastir", "/mobil-tarifeler"].includes(x.path))) {
    assert.ok(!/Superonline|Turkcell|Vodafone|TurkNet|Türk Telekom|ADSL|faturasız/.test(r.description), `${r.path}: ${r.description}`);
  }
});

test("B6/B9: 404 metni shared/copy'den; her sayfanın sonunda site gezinmesi (yasal sayfalar dahil)", async () => {
  const { NOT_FOUND } = await import("../shared/copy");
  const nf = await renderRoute("/yok-boyle-bir-sayfa", TEMPLATE);
  assert.match(nf.html, new RegExp(`<title>${NOT_FOUND.title.replace(/[|.]/g, "\\$&")}</title>`));
  assert.ok(nf.html.includes(`<h1>${NOT_FOUND.h1}</h1>`));

  for (const path of ["/", "/hiz-testi", "/blog", "/kvkk", "/yok-boyle-bir-sayfa"]) {
    const { html } = await renderRoute(path, TEMPLATE);
    const nav = html.match(/<nav aria-label="Site">([\s\S]*?)<\/nav>/)?.[1] ?? "";
    for (const href of ["/", "/paket-karsilastir", "/mobil-tarifeler", "/hiz-testi", "/blog", "/hakkimizda", "/iletisim", "/gizlilik", "/cerez-politikasi", "/kvkk"]) {
      assert.ok(nav.includes(`href="${href}"`), `${path}: gezinmede ${href} yok`);
    }
    if (TAAHHUT_YAYINDA) assert.ok(nav.includes(`href="${TAAHHUT_SAYFA.path}"`));
    assert.ok(!nav.includes(CAYMA_YAYINDA ? "\u0000" : CAYMA_SAYFA.path), "kapalı araca bağlantı yok");
    // Veri yokken (DB'siz test) veriye bağlı sayfalara bağlantı verilmez
    assert.ok(!nav.includes('href="/ev-interneti-fiyatlari"'));
  }
  const admin = await renderRoute("/admin", TEMPLATE);
  assert.ok(!admin.html.includes('aria-label="Site"'));
});
