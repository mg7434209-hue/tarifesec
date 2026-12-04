/**
 * Herkese açık salt-okunur API uçları — veritabanı GEREKMEZ.
 *
 *   Y1: veritabanı kesintisinde SSR'ın kullandığı son iyi veriyle 200;
 *       önbellek de yoksa 503 + Retry-After (500 değil).
 *   Y9: yanıtlarda affiliateUrl yok.
 *   Y2/Y4/Y5/Y7: ortak metinler ve hız süzgeci seçenekleri.
 *
 * Çalıştırma: npm test
 */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import express from "express";

// Veritabanı "tanımlı ama erişilemez": sorgu hatası DataUnavailable üretsin
// (DATABASE_URL yokken liste uçları kurulum eksiği sayıp boş liste döner).
process.env.DATABASE_URL = "postgres://test@127.0.0.1:1/yok";

const { getPackages, getMobile, getPosts } = await import("../server/seo/data");
const { default: packagesRouter } = await import("../server/routes/packages");
const { default: mobileRouter } = await import("../server/routes/mobile");
const { default: blogRouter } = await import("../server/routes/blog");
const copy = await import("../shared/copy");
const { FAQ } = await import("../shared/faq");
const { ABOUT_SECTIONS } = await import("../shared/about");
const { ROUTES } = await import("../shared/routes");
const { LANDINGS } = await import("../shared/landings");
const { LEGAL_DOCS } = await import("../shared/legal");

after(() => setTimeout(() => process.exit(0), 50).unref());

const T = new Date("2026-11-01T10:00:00Z");
const pkg = (o: Record<string, unknown>) =>
  ({ type: "fiber", downloadSpeed: 100, uploadSpeed: null, priceNoCommitment: null, commitmentMonths: 12, dataLimit: null,
    modemIncluded: false, features: null, isFeatured: false, isActive: true, campaignEndsAt: null,
    affiliateUrl: "https://ortak.example/x", officialUrl: "https://www.example.com/p", createdAt: T, updatedAt: T, ...o }) as any;
const PKGS = [
  pkg({ id: 1, operator: "TurkNet", operatorSlug: "turknet", name: "Giga", priceMonthly: 889, downloadSpeed: 1000 }),
  pkg({ id: 2, operator: "Superonline", operatorSlug: "superonline", type: "kablosuz", name: "Superbox", priceMonthly: 990, downloadSpeed: 0 }),
  pkg({ id: 3, operator: "Superonline", operatorSlug: "superonline", name: "Fiber 100", priceMonthly: 1350 }),
];
const MOBILE = [
  { id: 1, operator: "Turkcell", operatorSlug: "turkcell", name: "Platin", priceMonthly: 600, isContract: true, affiliateUrl: "https://ortak.example/m", createdAt: T, updatedAt: T },
  { id: 2, operator: "Vodafone", operatorSlug: "vodafone", name: "Red", priceMonthly: 450, isContract: true, affiliateUrl: null, createdAt: T, updatedAt: T },
] as any[];
const POSTS = [
  { id: 1, slug: "ilk-yazi", title: "İlk yazı", excerpt: "Özet", content: "Metin", category: "Rehber", isPublished: true, createdAt: T, updatedAt: T },
] as any[];

async function withServer(fn: (get: (p: string) => Promise<{ status: number; headers: Headers; body: any }>) => Promise<void>) {
  const app = express();
  app.use("/api/packages", packagesRouter);
  app.use("/api/mobile", mobileRouter);
  app.use("/api/blog", blogRouter);
  const server = app.listen(0);
  try {
    const { port } = server.address() as { port: number };
    await fn(async (p) => {
      const res = await fetch(`http://127.0.0.1:${port}${p}`);
      return { status: res.status, headers: res.headers, body: await res.json() };
    });
  } finally {
    server.close();
  }
}

test("Y1: veritabanı yok + son iyi veri yok → 503 + Retry-After (500 değil)", async () => {
  getPackages.prime(null);
  getMobile.prime(null);
  getPosts.prime(null);
  await withServer(async (get) => {
    for (const p of ["/api/packages", "/api/packages/1", "/api/mobile", "/api/blog", "/api/blog/ilk-yazi"]) {
      const r = await get(p);
      assert.equal(r.status, 503, p);
      assert.equal(r.headers.get("retry-after"), "120", p);
      assert.equal(r.headers.get("cache-control"), "no-store", p);
      assert.ok(r.body.error, p);
    }
  });
});

test("Y1/Y9: veritabanı yok + son iyi veri var → 200, SSR ile aynı liste; affiliateUrl yok", async () => {
  getPackages.prime(PKGS);
  getMobile.prime(MOBILE);
  getPosts.prime(POSTS);
  await withServer(async (get) => {
    const list = await get("/api/packages");
    assert.equal(list.status, 200);
    assert.deepEqual(list.body.data.map((p: any) => p.id), [1, 2, 3], "fiyat artan");
    assert.equal(list.body.total, 3);
    assert.ok(!JSON.stringify(list.body).includes("affiliateUrl"), "liste: affiliateUrl yok");
    assert.ok(!JSON.stringify(list.body).includes("ortak.example"));
    assert.equal(list.body.data[0].officialUrl, "https://www.example.com/p", "resmi adres kalır");

    // Süzgeç ve sıra parametreleri önbellekteki listeye uygulanır
    assert.deepEqual((await get("/api/packages?operator=superonline&sort=price_desc")).body.data.map((p: any) => p.id), [3, 2]);
    assert.deepEqual((await get("/api/packages?type=kablosuz")).body.data.map((p: any) => p.id), [2]);
    assert.deepEqual((await get("/api/packages?minSpeed=100&sort=speed_desc")).body.data.map((p: any) => p.id), [1, 3]);

    const one = await get("/api/packages/3");
    assert.equal(one.status, 200);
    assert.equal(one.body.name, "Fiber 100");
    assert.ok(!("affiliateUrl" in one.body), "tekil: affiliateUrl yok");
    assert.equal((await get("/api/packages/999")).status, 404, "gerçekten olmayan kayıt 404 kalır");
    assert.equal((await get("/api/packages/abc")).status, 404);

    const mob = await get("/api/mobile");
    assert.equal(mob.status, 200);
    assert.deepEqual(mob.body.data.map((t: any) => t.id), [2, 1]);
    assert.ok(!JSON.stringify(mob.body).includes("affiliateUrl"), "mobil: affiliateUrl yok");
    assert.deepEqual((await get("/api/mobile?operator=turkcell")).body.data.map((t: any) => t.id), [1]);

    const blog = await get("/api/blog");
    assert.equal(blog.status, 200);
    assert.equal(blog.body.length, 1);
    const post = await get("/api/blog/ilk-yazi");
    assert.equal(post.status, 200);
    assert.equal(post.body.title, "İlk yazı");
    // Liste önbelleği varken listede olmayan yazı "bulunamadı"dır (SSR ile aynı karar)
    assert.equal((await get("/api/blog/olmayan")).status, 404);
  });
  // Kaynak satırlar değişmedi (admin uçları affiliateUrl'i görmeye devam eder)
  assert.equal(PKGS[0].affiliateUrl, "https://ortak.example/x");
});

test("Y2: 'iş ortaklığı (bayi) bağlantısı' iddiası hiçbir ortak metinde yok; tek cümle LINKS_NOTE", async () => {
  const { aboutContent, homeContent } = await import("../server/seo/content");
  const { llmsTxt, llmsFullTxt } = await import("../server/seo/llms");
  const texts: Record<string, string> = {
    "copy.HOME": JSON.stringify(copy.HOME),
    faq: JSON.stringify(FAQ),
    about: JSON.stringify(ABOUT_SECTIONS),
    legal: JSON.stringify(LEGAL_DOCS),
    routes: JSON.stringify(ROUTES),
    landings: JSON.stringify(LANDINGS),
    "ssr /": homeContent(PKGS, MOBILE, new Set()),
    "ssr /hakkimizda": aboutContent(),
    "llms.txt": await llmsTxt(),
    "llms-full.txt": await llmsFullTxt(),
  };
  for (const [name, text] of Object.entries(texts)) {
    assert.ok(!/bayi|iş ortaklığı|iş ortaklarımız|komisyon/i.test(text), `${name}: bayi/iş ortaklığı/komisyon iddiası kalmış`);
  }
  for (const name of ["copy.HOME", "faq", "about", "llms.txt", "llms-full.txt"]) {
    assert.ok(texts[name].replace(/\s+/g, " ").includes(copy.LINKS_NOTE.replace(/\s+/g, " ")), `${name}: LINKS_NOTE yok`);
  }
  // B7 kalıntısı: llms çıktısında fiyatlar ortak biçimde ("1.350 ₺"), ham sayı yok
  assert.match(texts["llms-full.txt"], /1\.350 ₺\/ay/);
  assert.ok(!/\b1350 ₺/.test(texts["llms-full.txt"]) && !/\d–\d+ ₺/.test(texts["llms.txt"]));
  assert.match(texts["llms.txt"], /aylık 889 ₺ – 1\.350 ₺/);
});

test("Y4/Y5/Y10: 'tüm tarifeler/operatörler' iddiası, faturasız SSS'i ve küçük harfle başlayan cümle yok", () => {
  assert.ok(!/tüm/i.test(copy.HOME_H1), copy.HOME_H1);
  for (const s of [copy.HOME.intro, copy.HOME.footerTagline, copy.HOME.footerAbout, ...ROUTES.flatMap((r) => [r.title, r.description])]) {
    assert.ok(!/tüm (internet|operatör|tarife)|Türkiye'nin tüm|Türkiye'deki tüm/i.test(s), s);
  }
  for (const l of LANDINGS) {
    assert.ok(!/tüm operatör/i.test([l.title, l.description, ...l.intro].join(" ")), l.path);
    assert.ok(!/[.!?] \p{Ll}/u.test(l.description), `${l.path}: cümle küçük harfle başlıyor: ${l.description}`);
    assert.ok(l.title.length >= 20 && l.title.length <= 75, `${l.path}: başlık ${l.title.length}`);
  }
  assert.ok(!(FAQ["/mobil-tarifeler"] ?? []).some((f) => /faturasız/i.test(f.q + f.a)), "faturasız SSS'i kaldırılmalı");
  assert.ok((FAQ["/mobil-tarifeler"] ?? []).length >= 3);
});

test("Y7: hız seçenekleri veriden — boş ya da bir öncekiyle aynı sonucu veren eşik yok", () => {
  const rows = (speeds: number[]) => speeds.map((downloadSpeed) => ({ downloadSpeed }));
  // Hızı bilinmeyen (0) paket varken "25+" anlamlıdır; "100+" aynı listeyi verir → yok
  assert.deepEqual(copy.speedOptions(rows([0, 100, 100, 1000])), [25, 250]);
  // Yalnız hızı bilinmeyen paketler (Kablosuz) → hiç seçenek yok (süzgeç gizlenir)
  assert.deepEqual(copy.speedOptions(rows([0, 0])), []);
  // Tüm paketler aynı hızda → hiçbir eşik listeyi daraltmaz
  assert.deepEqual(copy.speedOptions(rows([100, 100])), []);
  assert.deepEqual(copy.speedOptions(rows([35, 100, 500, 1000])), [50, 250, 1000]);
  assert.deepEqual(copy.speedOptions([]), []);
  // Her seçenek en az 1 sonuç verir ve bir öncekinden az sonuç verir
  const data = rows([0, 16, 35, 100, 100, 200, 500, 1000]);
  let prev = data.length;
  for (const s of copy.speedOptions(data)) {
    const n = data.filter((r) => r.downloadSpeed >= s).length;
    assert.ok(n > 0 && n < prev, `${s}+`);
    prev = n;
  }
});

test("Y3/Y6: liste kartları h2 (H1→H3 atlaması yok); /blog girişi ve tarih biçimi ortak", async () => {
  const { packagesContent, mobileContent, blogContent, postContent, landingContent, homeContent } = await import("../server/seo/content");
  const levels = (html: string) => [...html.matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));
  const noSkip = (name: string, html: string) => {
    const ls = levels(html);
    assert.equal(ls[0], 1, `${name}: ilk başlık h1 olmalı`);
    ls.forEach((l, i) => assert.ok(i === 0 || l <= ls[i - 1] + 1, `${name}: h${ls[i - 1]} → h${l} atlaması`));
  };
  noSkip("/paket-karsilastir", packagesContent(PKGS, new Set()));
  noSkip("/mobil-tarifeler", mobileContent(MOBILE, new Set()));
  noSkip("/", homeContent(PKGS, MOBILE, new Set()));
  for (const l of LANDINGS) {
    noSkip(l.path, landingContent(l, l.kind === "internet" ? PKGS : MOBILE, new Set()));
  }
  assert.match(packagesContent(PKGS, new Set()), /<ol><li>\s*<h2>TurkNet Giga<\/h2>/);

  const list = blogContent(POSTS);
  assert.ok(list.includes(`<h1>${copy.BLOG.h1}</h1>`) && list.includes(`<p>${copy.BLOG.intro}</p>`));
  assert.equal(ROUTES.find((r) => r.path === "/blog")!.description, copy.BLOG.intro);
  assert.ok(list.includes("1 Kasım 2026") && !/\d{2}\.\d{2}\.\d{4}/.test(list), "liste tarihi uzun biçimde");
  const post = postContent(POSTS[0]);
  assert.ok(post.includes("Yayın: 1 Kasım 2026") && !/\d{2}\.\d{2}\.\d{4}/.test(post), "yazı tarihi uzun biçimde");
  assert.equal(copy.longDate("2026-12-04T10:00:00Z"), "4 Aralık 2026");
});
