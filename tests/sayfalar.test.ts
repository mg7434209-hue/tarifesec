/**
 * Veriden üretilen sayfa tipleri — veritabanı GEREKMEZ (kaynaklar sahte veriyle
 * değiştirilir: server/seo/pages/sources.ts → sources).
 *
 *   /internet/{op}/{paket} · /mobil-tarifeler/{op}/{tarife} ·
 *   /ev-interneti-fiyatlari · /fiyat-gecmisi/{op} · /karsilastir/{a}-vs-{b}
 */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { renderRoute } from "../server/seo/render";
import { sitemapEntries } from "../server/seo/sitemap";
import { sources, __resetPageCaches, pageSitemapEntries } from "../server/seo/pages";
import historyRouter from "../server/routes/history";
import { baseSlug, slugIndex, itemSlug, findBySlug } from "../shared/slug";
import {
  commitmentCost, comparePairs, comparePath, parseCompare, pathIndex, pkgFacts, isRealChange, historyStartText,
  monthLabel, pkgMeta, mobileMeta, similarPackages, speedTiers,
} from "../shared/pages";

after(() => setTimeout(() => process.exit(0), 50).unref());

const TEMPLATE = `<!doctype html><html lang="tr"><head><title>x</title></head><body><div id="root"></div></body></html>`;
const T0 = new Date("2026-10-01T09:00:00Z");
const T1 = new Date("2026-11-15T09:00:00Z");

let nextId = 1;
const pkg = (o: Record<string, unknown>) =>
  ({
    id: nextId++, type: "fiber", uploadSpeed: null, previousPrice: null, priceNoCommitment: null, commitmentMonths: 12,
    dataLimit: "Limitsiz", modemIncluded: true, installationFee: 0, features: null, isFeatured: false, priceChanged: false,
    priceChangeDirection: "none", lastScrapedAt: null, lastVerifiedAt: null, campaignEndsAt: null, affiliateUrl: null,
    officialUrl: null, isActive: true, sortOrder: 0, createdAt: T0, updatedAt: T0, ...o,
  }) as any;
const mob = (o: Record<string, unknown>) =>
  ({
    id: nextId++, gbLimit: 20, minuteLimit: 1000, smsLimit: null, previousPrice: null, pricePrePaid: null, isContract: true,
    hasFiber: false, features: null, isFeatured: false, priceChanged: false, priceChangeDirection: "none", lastScrapedAt: null,
    lastVerifiedAt: null, campaignEndsAt: null, affiliateUrl: null, officialUrl: null, isActive: true, sortOrder: 0,
    createdAt: T0, updatedAt: T0, ...o,
  }) as any;

const PKGS = [
  pkg({ id: 1, operator: "Superonline", operatorSlug: "superonline", name: "Fiber 100 Mbps", downloadSpeed: 100, priceMonthly: 950,
    features: JSON.stringify(["Modem dahil", "12 ay boyunca aylık 150 ₺ kurulum taksidi"]), officialUrl: "https://www.superonline.net/x" }),
  pkg({ id: 2, operator: "Superonline", operatorSlug: "superonline", name: "Fiber 500 Mbps", downloadSpeed: 500, priceMonthly: 1350,
    priceNoCommitment: 1350, commitmentMonths: 0, features: JSON.stringify(["Teklif 01.01.2099'a kadar"]) }),
  pkg({ id: 3, operator: "Superonline", operatorSlug: "superonline", type: "kablosuz", name: "Superbox 5G Evinde 250 GB",
    downloadSpeed: 0, priceMonthly: 790, dataLimit: "250 GB" }),
  pkg({ id: 4, operator: "Türk Telekom", operatorSlug: "turk-telekom", name: "Fiber 100 Mbps", downloadSpeed: 100, priceMonthly: 900,
    commitmentMonths: 24, installationFee: 300, priceNoCommitment: 1100, updatedAt: T1, lastVerifiedAt: T1 }),
  // Aynı operatörde aynı ad → slug ayırıcısı (-2)
  pkg({ id: 5, operator: "Türk Telekom", operatorSlug: "turk-telekom", name: "Fiber 100 Mbps", downloadSpeed: 100, priceMonthly: 990,
    commitmentMonths: 12 }),
  pkg({ id: 6, operator: "TurkNet", operatorSlug: "turknet", name: "TurkNet Şahane Gİga Fiber 1000", downloadSpeed: 1000,
    uploadSpeed: 200, priceMonthly: 1099, commitmentMonths: 0, modemIncluded: false }),
];
const MOBILE = [
  mob({ id: 1, operator: "Turkcell", operatorSlug: "turkcell", name: "Platin 40 GB", gbLimit: 40, priceMonthly: 600 }),
  mob({ id: 2, operator: "Turkcell", operatorSlug: "turkcell", name: "Gnç 20 GB", gbLimit: 20, priceMonthly: 450 }),
  mob({ id: 3, operator: "Türk Telekom", operatorSlug: "turk-telekom", name: "Sil Süpür 10 GB", gbLimit: 10, priceMonthly: 380, isContract: false }),
];

const ev = (o: Record<string, unknown>) => ({ id: nextId++, previousPrice: null, source: "baslangic", changedAt: T0, ...o }) as any;
const HISTORY = [
  ev({ itemTable: "packages", itemId: 1, operatorSlug: "superonline", name: "Fiber 100 Mbps", price: 950 }),
  ev({ itemTable: "packages", itemId: 4, operatorSlug: "turk-telekom", name: "Fiber 100 Mbps", price: 850 }),
  ev({ itemTable: "packages", itemId: 4, operatorSlug: "turk-telekom", name: "Fiber 100 Mbps", price: 900, previousPrice: 850, source: "admin", changedAt: T1 }),
  ev({ itemTable: "mobile", itemId: 3, operatorSlug: "turk-telekom", name: "Sil Süpür 10 GB", price: 380 }),
  // Pasif (yayında olmayan) satırın geçmişi sayfaya çıkmamalı
  ev({ itemTable: "packages", itemId: 999, operatorSlug: "superonline", name: "Eski Paket", price: 500, previousPrice: 400, source: "scraper", changedAt: T1 }),
  // Yeni eklenen satırın ilk kaydı (önceki fiyat yok) gerçek değişim sayılmaz
  ev({ itemTable: "mobile", itemId: 1, operatorSlug: "turkcell", name: "Platin 40 GB", price: 600, source: "admin" }),
];

function useFake(pkgs = PKGS, mobile = MOBILE, history = HISTORY) {
  sources.packages = async () => pkgs;
  sources.mobile = async () => mobile;
  sources.itemHistory = async (table, id) =>
    history.filter((e) => e.itemTable === table && e.itemId === id).sort((a, b) => +a.changedAt - +b.changedAt);
  sources.operatorHistory = async (slug) =>
    history.filter((e) => e.operatorSlug === slug).sort((a, b) => +b.changedAt - +a.changedAt);
  __resetPageCaches();
}

const metaOf = (html: string, re: RegExp) => html.match(re)?.[1] ?? "";
const titleOf = (html: string) => metaOf(html, /<title>([^<]*)<\/title>/);
const ldOf = (html: string): any[] =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));

function checkPage(path: string, html: string) {
  assert.equal((html.match(/<h1[\s>]/g) ?? []).length, 1, `${path}: tek <h1>`);
  const title = titleOf(html);
  assert.ok(title.length >= 20 && title.length <= 75, `${path}: başlık 20–75 (${title.length}): ${title}`);
  const desc = metaOf(html, /<meta name="description" content="([^"]*)"/);
  assert.ok(desc.length >= 50 && desc.length <= 170, `${path}: açıklama 50–170 (${desc.length}): ${desc}`);
  const canonical = metaOf(html, /<link rel="canonical" href="([^"]*)"/);
  assert.ok(canonical.endsWith(path), `${path}: canonical kendi adresi olmalı (${canonical})`);
  assert.match(html, /index, follow/, `${path}: indekslenebilir`);
  assert.ok(!/undefined|NaN|\[object Object\]/.test(html), `${path}: çıktıda undefined/NaN`);
  assert.doesNotThrow(() => ldOf(html), `${path}: JSON-LD geçersiz`);
  assert.ok(!/aggregateRating|"review"/i.test(html), `${path}: uydurma puan/yorum şeması`);
  assert.ok(!/<form[\s>]|href="tel:|sizi araya/i.test(html), `${path}: form/telefon/lead`);
  assert.equal((html.match(/data-house-ad=/g) ?? []).length, 1, `${path}: tam olarak bir reklam bloğu`);
}

test("slug: ASCII, Türkçe karakter, operatör öneki, çakışma ayırıcısı", () => {
  const idx = slugIndex(PKGS);
  for (const s of idx.values()) assert.match(s, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  assert.equal(idx.get(1), "fiber-100-mbps");
  assert.equal(idx.get(4), "fiber-100-mbps", "başka operatör: çakışma yok");
  assert.equal(idx.get(5), "fiber-100-mbps-2", "aynı operatörde id sırasına göre -2");
  assert.equal(idx.get(6), "sahane-giga-fiber-1000", "operatör adı yinelenmez, Ş/İ ASCII olur");
  assert.equal(baseSlug({ id: 9, operator: "X", operatorSlug: "x", name: "!!!" }), "kayit-9");
  // Liste sırası sonucu değiştirmez (deterministik)
  assert.deepEqual([...slugIndex([...PKGS].reverse()).entries()].sort(), [...idx.entries()].sort());
  assert.equal(itemSlug(PKGS[4], PKGS), "fiber-100-mbps-2");
  assert.equal(findBySlug(PKGS, "turk-telekom", "fiber-100-mbps-2")?.id, 5);
  assert.equal(findBySlug(PKGS, "turk-telekom", "yok"), null);
  // Geçersiz operatör yolu olan satır adres almaz
  assert.equal(pathIndex("internet", [pkg({ id: 50, operator: "Kötü", operatorSlug: "Kötü Yol/..", name: "A", downloadSpeed: 1, priceMonthly: 1 })]).size, 0);
});

test("toplam maliyet: aylık × ay + kayıtlı kurulum; features'taki rakam hesaba katılmaz", () => {
  assert.deepEqual(commitmentCost(PKGS[0]), { months: 12, installation: 0, total: 11400 });
  assert.deepEqual(commitmentCost(PKGS[3]), { months: 24, installation: 300, total: 21900 });
  assert.equal(commitmentCost(PKGS[1]), null, "taahhütsüz pakette toplam yok");
  const facts = pkgFacts(PKGS[3]);
  assert.ok(facts.some((f) => f.label === "Taahhüt boyunca toplam maliyet" && f.value.includes("21.900")));
  assert.ok(facts.some((f) => f.label === "Taahhütsüz aylık ücret" && f.value.includes("1.100")));
});

test("karşılaştırma adresi: '-vs-' ayrıştırma, tireli operatör, kanonik sıra", () => {
  const ops = ["superonline", "turk-telekom", "turknet"];
  assert.deepEqual(parseCompare("turk-telekom-vs-turknet", ops), { a: "turk-telekom", b: "turknet", canonical: true });
  assert.deepEqual(parseCompare("turknet-vs-turk-telekom", ops), { a: "turknet", b: "turk-telekom", canonical: false });
  assert.equal(parseCompare("turknet-vs-turknet", ops), null);
  assert.equal(parseCompare("turknet-vs-yok", ops), null);
  assert.equal(comparePath("turknet", "superonline"), "/karsilastir/superonline-vs-turknet");
  assert.deepEqual(comparePairs(PKGS).map(([a, b]) => comparePath(a, b)), [
    "/karsilastir/superonline-vs-turk-telekom", "/karsilastir/superonline-vs-turknet", "/karsilastir/turk-telekom-vs-turknet",
  ]);
});

test("fiyat geçmişi kuralları: başlangıç ve ilk kayıt gerçek değişim değildir", () => {
  assert.equal(isRealChange(HISTORY[0]), false);
  assert.equal(isRealChange(HISTORY[2]), true);
  assert.equal(isRealChange(HISTORY[5]), false, "önceki fiyatı olmayan admin kaydı");
  const start = historyStartText([HISTORY[0]]) ?? "";
  assert.match(start, /Fiyat kaydı başlangıcı: 01\.10\.2026 — 950 ₺/);
  assert.ok(!/değişmedi|sabit kaldı/i.test(start), "değişmedi iddiası yok");
  assert.equal(historyStartText([HISTORY[1], HISTORY[2]]), null);
});

test("benzer paketler ve hız kademeleri veriden", () => {
  const sim = similarPackages(PKGS[0], PKGS);
  assert.ok(sim.length >= 3 && sim.length <= 4 && !sim.some((x) => x.id === 1));
  assert.equal(sim[0].downloadSpeed, 100, "önce aynı tür + aynı hız");
  const tiers = speedTiers(PKGS);
  assert.deepEqual(tiers.map((t) => t.speed), [100, 500, 1000, 0], "hız kapsamaya bağlı kademe sonda");
  assert.equal(tiers[0].cells["turk-telekom"].id, 4, "kademede en ucuz paket");
});

test("başlıklar: uzun ad 75 karakteri aşmaz", () => {
  const long = pkg({ operator: "Operatör", operatorSlug: "op", name: "Çok Uzun ".repeat(15).trim(), downloadSpeed: 1, priceMonthly: 1 });
  assert.ok(pkgMeta(long).title.length <= 75 && pkgMeta(long).description.length <= 170);
  assert.ok(mobileMeta(MOBILE[0]).title.length >= 20);
});

test("tüm sayfa tipleri: 200, tek h1, benzersiz başlık, canonical, JSON-LD, tek reklam", async () => {
  useFake();
  const paths = (await pageSitemapEntries()).map((e) => e.path);
  // 1 özet + 6 paket + 3 tarife + 3 karşılaştırma + 1 fiyat geçmişi (yalnız turk-telekom)
  assert.equal(paths.length, 14, paths.join("\n"));
  assert.ok(paths.includes("/fiyat-gecmisi/turk-telekom"));
  assert.ok(!paths.includes("/fiyat-gecmisi/superonline"), "yalnız pasif satırın değişimi → sayfa yok");
  assert.ok(!paths.includes("/fiyat-gecmisi/turkcell"), "ilk kayıt gerçek değişim değil → sayfa yok");

  const titles = new Map<string, string>();
  const links = new Set<string>();
  for (const path of paths) {
    const { html, status } = await renderRoute(path, TEMPLATE);
    assert.equal(status, 200, path);
    checkPage(path, html);
    const title = titleOf(html);
    assert.ok(!titles.has(title), `yinelenen başlık: ${path} = ${titles.get(title)} (${title})`);
    titles.set(title, path);
    const body = html.slice(html.indexOf('id="ssr-content"'));
    for (const m of body.matchAll(/<a href="(\/[^"#?]*)"/g)) links.add(m[1]);
  }

  // İç bağlantılar yalnız yayındaki sayfalara gider
  // Gövde sonundaki site gezinmesi (shared/copy.ts siteLinks): ana bölümler, kurumsal/yasal sayfalar, yayındaki araç
  const { siteLinks } = await import("../shared/copy");
  const STATIC = new Set(siteLinks({ hasPackages: false, live: new Set() }).map((l) => l.href));
  for (const href of links) {
    if (STATIC.has(href) || /^\/(internet|mobil-tarifeler)\/[a-z0-9-]+$/.test(href)) continue;
    assert.ok(paths.includes(href), `yayında olmayan sayfaya iç bağlantı: ${href}`);
  }

  // Sitemap: kayıtlı kaynak üzerinden çıkar, lastmod gerçek veri tarihi
  const entries = await sitemapEntries();
  const by = (suffix: string) => entries.find((e) => e.loc.endsWith(suffix));
  assert.equal(by("/internet/turk-telekom/fiber-100-mbps")?.lastmod, "2026-11-15");
  assert.equal(by("/internet/superonline/fiber-100-mbps")?.lastmod, "2026-10-01");
  assert.equal(by("/fiyat-gecmisi/turk-telekom")?.lastmod, "2026-11-15", "son gerçek değişim tarihi");
  assert.equal(by("/ev-interneti-fiyatlari")?.lastmod, "2026-11-15");
});

test("paket detay: Product + Offer, toplam maliyet, geçmiş, benzerler, resmi kaynak", async () => {
  useFake();
  const { html } = await renderRoute("/internet/turk-telekom/fiber-100-mbps", TEMPLATE);
  const product = ldOf(html).find((x) => x["@type"] === "Product");
  assert.equal(product.offers["@type"], "Offer");
  assert.equal(product.offers.price, 900);
  assert.equal(product.offers.priceCurrency, "TRY");
  assert.equal(product.offers.priceValidUntil, undefined, "kampanya bitişi bilinmiyorsa yazılmaz");
  assert.ok(ldOf(html).some((x) => x["@type"] === "BreadcrumbList"));
  assert.match(html, /21\.900 ₺ \(24 × 900 ₺ \+ 300 ₺ kurulum\)/);
  assert.match(html, /Toplam maliyet = aylık ücret × taahhüt süresi/, "hesap varsayımı yazılı");
  assert.match(html, /<td>850 ₺<\/td><td>900 ₺<\/td><td>\+50 ₺<\/td>/, "fiyat değişimi tablosu");
  assert.match(html, /<h2>Benzer paketler<\/h2>/);
  assert.match(html, /href="\/internet\/turk-telekom\/fiber-100-mbps-2"/);
  assert.match(html, /href="\/karsilastir\/superonline-vs-turk-telekom"/);
  assert.match(html, /href="\/fiyat-gecmisi\/turk-telekom"/);
  assert.match(html, /href="\/ev-interneti-fiyatlari"/);

  const so = (await renderRoute("/internet/superonline/fiber-100-mbps", TEMPLATE)).html;
  assert.match(so, /Fiyat kaydı başlangıcı: 01\.10\.2026 — 950 ₺\/ay/);
  assert.match(so, /11\.400 ₺ \(12 × 950 ₺\)/, "features'taki 150 ₺ taksit toplama katılmaz");
  assert.match(so, /<a href="https:\/\/www\.superonline\.net\/x" rel="nofollow noopener" target="_blank">/);
  assert.ok(!so.includes('href="/fiyat-gecmisi/superonline"'), "yayında olmayan fiyat geçmişine bağlantı yok");

  const camp = (await renderRoute("/internet/superonline/fiber-500-mbps", TEMPLATE)).html;
  assert.equal(ldOf(camp).find((x) => x["@type"] === "Product").offers.priceValidUntil, "2099-01-01");
  assert.match(camp, /<dt>Kampanya bitişi<\/dt><dd>01\.01\.2099<\/dd>/);
  assert.ok(!camp.includes("Taahhüt boyunca toplam maliyet"), "taahhütsüz pakette toplam yok");
});

test("tarife detay: Product + Offer, 12 aylık toplam, benzer tarifeler", async () => {
  useFake();
  const { html, status } = await renderRoute("/mobil-tarifeler/turkcell/platin-40-gb", TEMPLATE);
  assert.equal(status, 200);
  assert.equal(ldOf(html).find((x) => x["@type"] === "Product").offers.price, 600);
  assert.match(html, /7\.200 ₺ \(12 × 600 ₺\)/);
  assert.match(html, /href="\/mobil-tarifeler\/turkcell\/gnc-20-gb"/);
  assert.match(html, /İlk kayıt|Fiyat kaydı başlangıcı/);
});

test("fiyat özeti: başlıkta ay + yıl, operatör ve hız tabloları, ItemList", async () => {
  useFake();
  const { html } = await renderRoute("/ev-interneti-fiyatlari", TEMPLATE);
  const month = monthLabel();
  assert.match(month, /^[A-ZÇĞİÖŞÜ][a-zçğıöşü]+ \d{4}$/);
  assert.ok(titleOf(html).includes(month) && html.includes(`<h1>Ev İnterneti Fiyatları — ${month}</h1>`));
  const list = ldOf(html).find((x) => x["@type"] === "ItemList");
  assert.equal(list.numberOfItems, 6);
  assert.match(html, /<th scope="row">Türk Telekom<\/th><td>2<\/td><td>900 ₺<\/td><td>990 ₺<\/td>/);
  assert.match(html, /<th scope="row">100 Mbps<\/th>/);
  // 6 paketten yalnız 1'i doğrulanmış → sayfa "kontrol edildi" diye okunmaz; tarih biçimi liste sayfalarıyla aynı
  assert.match(
    html,
    /Doğrulanan fiyatlar son olarak 15 Kasım 2026 tarihinde( \(\d+ gün önce\))? kontrol edildi\. Listedeki 6 fiyattan 5 tanesi henüz doğrulanmadı\. Başvuru öncesi/
  );
  assert.ok(!html.includes("Fiyatlar son olarak"), "en yeni tek tarih tüm listeye mal edilmez");
  assert.equal(html.match(/<small>Son kontrol: 15\.11\.2026( — güncel fiyatı operatör sitesinden doğrulayın)?<\/small>/g)?.length, 1);
  assert.equal(html.match(/<small>Fiyat henüz doğrulanmadı[^<]*<\/small>/g)?.length, 5);
});

test("fiyat geçmişi: yalnız gerçek değişimi olan operatör yayınlanır; pasif satır görünmez", async () => {
  useFake();
  const ok = await renderRoute("/fiyat-gecmisi/turk-telekom", TEMPLATE);
  assert.equal(ok.status, 200);
  assert.match(ok.html, /<strong>1 fiyat değişimi<\/strong>/);
  assert.match(ok.html, /<h2>Mobil tarifeler<\/h2>/);
  for (const path of ["/fiyat-gecmisi/superonline", "/fiyat-gecmisi/turkcell", "/fiyat-gecmisi/turknet", "/fiyat-gecmisi/yok"]) {
    const r = await renderRoute(path, TEMPLATE);
    assert.equal(r.status, 404, path);
    assert.match(r.html, /noindex/);
  }
});

test("karşılaştırma: kanonik 200, ters sıra 301, bilinmeyen 404, öznel hüküm yok", async () => {
  useFake();
  const ok = await renderRoute("/karsilastir/superonline-vs-turk-telekom", TEMPLATE);
  assert.equal(ok.status, 200);
  assert.match(ok.html, /100 Mbps: Superonline 950 ₺\/ay, Türk Telekom 900 ₺\/ay \(fark 50 ₺; düşük olan Türk Telekom\)/);
  assert.ok(!/daha iyi|en iyi|tavsiye|öneriyoruz/i.test(ok.html.slice(ok.html.indexOf('id="ssr-content"'))), "öznel hüküm");
  // Tazelik: 5 paketten 1'i doğrulanmış; her paketin yanında kendi son kontrol bilgisi
  assert.match(ok.html, /Doğrulanan fiyatlar son olarak 15 Kasım 2026 tarihinde( \(\d+ gün önce\))? kontrol edildi\. Listedeki 5 fiyattan 4 tanesi henüz doğrulanmadı\./);
  assert.equal(ok.html.match(/<small>Son kontrol: 15\.11\.2026( — güncel fiyatı operatör sitesinden doğrulayın)?<\/small>/g)?.length, 1);
  assert.equal(ok.html.match(/<small>Fiyat henüz doğrulanmadı[^<]*<\/small>/g)?.length, 4);
  // Hiçbiri doğrulanmamış çift: cümle bunu söyler
  const none = await renderRoute("/karsilastir/superonline-vs-turknet", TEMPLATE);
  assert.match(none.html, /Fiyatlar henüz doğrulanmadı; başvuru öncesi operatörün resmi sayfasından kontrol edin\./);

  const rev = await renderRoute("/karsilastir/turk-telekom-vs-superonline", TEMPLATE);
  assert.equal(rev.status, 301);
  assert.equal(rev.redirect, "/karsilastir/superonline-vs-turk-telekom");

  for (const path of ["/karsilastir/superonline-vs-turkcell", "/karsilastir/superonline-vs-superonline", "/karsilastir/superonline"]) {
    assert.equal((await renderRoute(path, TEMPLATE)).status, 404, path);
  }
});

test("olmayan slug ve verisiz durum: 404, sitemap boş", async () => {
  useFake();
  for (const path of ["/internet/superonline/yok-boyle-paket", "/internet/yok/fiber-100-mbps", "/mobil-tarifeler/turkcell/yok", "/internet/superonline/Fiber-100"]) {
    const r = await renderRoute(path, TEMPLATE);
    assert.equal(r.status, 404, path);
    assert.match(r.html, /noindex/);
  }
  // Açılış sayfaları (tek bölümlü yol) detay rotasına düşmez
  assert.equal((await renderRoute("/internet/superonline/", TEMPLATE)).status, 404);

  useFake([], [], []);
  assert.equal((await renderRoute("/ev-interneti-fiyatlari", TEMPLATE)).status, 404);
  assert.deepEqual(await pageSitemapEntries(), []);
});

test("liste sayfaları: kartlarda Detay bağlantısı ve fiyat özeti bağlantısı", async () => {
  const { packagesContent, mobileContent, homeContent } = await import("../server/seo/content");
  const html = packagesContent(PKGS, new Set(), pathIndex("internet", PKGS));
  assert.match(html, /href="\/internet\/turknet\/sahane-giga-fiber-1000">Detay/);
  assert.match(html, /href="\/ev-interneti-fiyatlari"/);
  assert.match(mobileContent(MOBILE, new Set(), pathIndex("mobil", MOBILE)), /href="\/mobil-tarifeler\/turk-telekom\/sil-supur-10-gb">Detay/);
  // Ana sayfa: "Öne çıkan paketler" istemcide (Home.tsx) ve sunucuda AYNI
  // seçim (homeFeatured) ve AYNI detay yollarıyla (pathIndex) basılır
  const home = homeContent(PKGS, MOBILE, new Set());
  const { homeFeatured } = await import("../shared/pages");
  const paths = pathIndex("internet", PKGS);
  for (const p of homeFeatured(PKGS)) assert.ok(home.includes(`href="${paths.get(p.id)}">Detay`), `ana sayfa: ${p.name}`);
  assert.ok(!packagesContent([], new Set()).includes("/ev-interneti-fiyatlari"), "veri yokken bağlantı yok");
});

test("GET /api/history: yalnız yayındaki satırlar, salt-okunur", async () => {
  useFake();
  const app = express();
  app.use("/api/history", historyRouter);
  const server = app.listen(0);
  try {
    const { port } = server.address() as { port: number };
    const get = async (p: string) => {
      const res = await fetch(`http://127.0.0.1:${port}/api/history${p}`);
      return { status: res.status, body: (await res.json()) as any };
    };
    const item = await get("/packages/4");
    assert.equal(item.status, 200);
    assert.deepEqual(item.body.data.map((e: any) => e.price), [850, 900], "eskiden yeniye");
    assert.equal((await get("/packages/999")).status, 404, "pasif satır");
    assert.equal((await get("/kotu/1")).status, 404);
    assert.equal((await get("/packages/abc")).status, 404);

    const op = await get("/operator/superonline");
    assert.equal(op.status, 200);
    assert.equal(op.body.live, false);
    assert.ok(!op.body.data.some((e: any) => e.itemId === 999), "pasif satırın geçmişi verilmez");
    assert.equal((await get("/operator/turk-telekom")).body.live, true);
    assert.equal((await get("/operator/yok")).status, 404);
    assert.deepEqual((await get("/live")).body.data, [{ slug: "turk-telekom", name: "Türk Telekom" }]);

    const post = await fetch(`http://127.0.0.1:${port}/api/history/packages/4`, { method: "POST" });
    assert.equal(post.status, 404);
  } finally {
    server.close();
  }
});
