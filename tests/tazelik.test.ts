/**
 * Dördüncü tur düzeltmeleri — veritabanı GEREKMEZ.
 *
 *  - Tazelik cümlesi tek kaynaktan (shared/freshness.ts freshnessInfo), TAM listeden
 *  - Fiyat değişimi rozeti/önceki fiyat/uyarı tek kaynaktan (shared/cards.ts), tüm kartlarda
 *  - Ana sayfa kutuları, "Neden…", hız testi uyarısı, paket ipuçları, iletişim metni shared/copy.ts'ten
 *  - Yasal tarih gelecekte değil; SSS sorusu iki tarafta H3
 */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { freshnessInfo, freshnessState, freshnessText, NONE_VERIFIED_TEXT, STALE_AFTER_DAYS } from "../shared/freshness";
import { PRICE_CHANGE_NOTE, priceChangeInfo, priceChangeParts } from "../shared/cards";
import { CONTACT, HOME, PACKAGE_TIPS } from "../shared/copy";
import { SITE_INFO } from "../shared/site";
import { LANDINGS, filterMobile, filterPackages } from "../shared/landings";
import { contactContent, homeContent, landingContent, mobileContent, packagesContent } from "../server/seo/content";
import { esc } from "../server/seo/util";

after(() => setTimeout(() => process.exit(0), 50).unref());

const src = (p: string) => fs.readFileSync(new URL(`../client/src/${p}`, import.meta.url), "utf8");
const T = new Date("2026-11-15T09:00:00Z");
const NOW = new Date("2026-11-17T09:00:00Z").getTime();
const base = { lastScrapedAt: null, lastVerifiedAt: null, campaignEndsAt: null, affiliateUrl: null, officialUrl: null,
  isActive: true, isFeatured: false, sortOrder: 0, createdAt: T, updatedAt: T, previousPrice: null, priceChanged: false,
  priceChangeDirection: "none" };
const PKGS = [
  { ...base, id: 1, operator: "TurkNet", operatorSlug: "turknet", type: "fiber", name: "Giga", downloadSpeed: 1000,
    uploadSpeed: null, priceMonthly: 800, priceNoCommitment: null, commitmentMonths: 0, dataLimit: "Limitsiz",
    modemIncluded: true, installationFee: 0, features: null, previousPrice: 700, priceChanged: true, priceChangeDirection: "up" },
  { ...base, id: 2, operator: "Turkcell Superonline", operatorSlug: "superonline", type: "fiber", name: "Fiber 100",
    downloadSpeed: 100, uploadSpeed: null, priceMonthly: 950, priceNoCommitment: null, commitmentMonths: 12,
    dataLimit: "Limitsiz", modemIncluded: true, installationFee: 0, features: null },
] as any[];
const MOB = [
  { ...base, id: 11, operator: "Turkcell", operatorSlug: "turkcell", name: "Platin 25", gbLimit: 25, minuteLimit: 1000,
    smsLimit: null, priceMonthly: 450, pricePrePaid: null, isContract: true, hasFiber: false, features: null,
    previousPrice: 500, priceChanged: true, priceChangeDirection: "down" },
] as any[];

test("freshnessInfo: tek cümle, EN ESKİ kontrol, doğrulanmamış satır açıkça, bayatken uyarı; doğrulama yoksa null", () => {
  assert.equal(freshnessInfo(PKGS, NOW), null);
  assert.equal(freshnessInfo([], NOW), null);
  // updatedAt tek başına "kontrol" değildir
  assert.equal(freshnessInfo([{ createdAt: T, updatedAt: new Date(NOW) }], NOW), null);
  assert.equal(freshnessText(PKGS, NOW), NONE_VERIFIED_TEXT);
  // Tablolu sayfalar: hiç doğrulama yokken de cümle var ve uyarı tonunda
  assert.deepEqual(freshnessState(PKGS, NOW), { text: NONE_VERIFIED_TEXT, stale: true });

  // Hepsi aynı gün doğrulanmış
  assert.deepEqual(freshnessInfo([{ lastVerifiedAt: T }, { lastScrapedAt: T }], NOW), {
    stale: false,
    text: "Fiyatlar son olarak 15 Kasım 2026 tarihinde kontrol edildi. Kesin fiyat için operatörün resmi sayfasını ziyaret edin.",
  });
  // Farklı günler → en ESKİ tarih esas (en yenisi değil)
  const old = new Date("2026-11-13T09:00:00Z");
  assert.deepEqual(freshnessInfo([{ lastVerifiedAt: T }, { lastScrapedAt: old }], NOW), {
    stale: false,
    text:
      "Fiyatlar farklı tarihlerde kontrol edildi; en eski kontrol 13 Kasım 2026 tarihinde yapıldı. " +
      "Kesin fiyat için operatörün resmi sayfasını ziyaret edin.",
  });
  // Karışık: 9 satırdan 3'ü doğrulanmış → sayfa doğrulanmış gibi okunmaz
  const mixed = [{ lastVerifiedAt: T }, { lastVerifiedAt: T }, { lastVerifiedAt: T }, {}, {}, {}, {}, {}, {}];
  assert.deepEqual(freshnessInfo(mixed, NOW), {
    stale: true,
    text:
      "Doğrulanan fiyatlar son olarak 15 Kasım 2026 tarihinde kontrol edildi. " +
      "Listedeki 9 fiyattan 6 tanesi henüz doğrulanmadı. " +
      "Başvuru öncesi güncel fiyatı operatörün resmi sayfasından doğrulayın.",
  });
  assert.equal(freshnessText(mixed, NOW), freshnessInfo(mixed, NOW)!.text);
  // Bayatlık en ESKİ kontrole göre: biri taze olsa da uyarı çıkar
  const late = NOW + (STALE_AFTER_DAYS + 1) * 864e5;
  const f = freshnessInfo([{ lastVerifiedAt: T }, { lastVerifiedAt: new Date(late) }, {}], late)!;
  assert.equal(f.stale, true);
  assert.match(
    f.text,
    /^Doğrulanan fiyatlar farklı tarihlerde kontrol edildi; en eski kontrol 15 Kasım 2026 tarihinde \(\d+ gün önce\) yapıldı\. Listedeki 3 fiyattan 1 tanesi henüz doğrulanmadı\. Başvuru öncesi/
  );
  assert.match(
    freshnessInfo([{ lastVerifiedAt: T }], late)!.text,
    /^Fiyatlar son olarak 15 Kasım 2026 tarihinde \(\d+ gün önce\) kontrol edildi\. Başvuru öncesi/
  );
  // Gün İstanbul saatine göre (sunucu UTC olsa da): 06.12 21:30 UTC = 7 Aralık
  assert.match(freshnessInfo([{ lastVerifiedAt: "2026-12-06T21:30:00Z" }], Date.parse("2026-12-07T00:00:00Z"))!.text, /7 Aralık 2026/);
});

test("tazelik cümlesi SSR'da liste, mobil liste ve açılışta; istemci aynı fonksiyonu TAM listeyle çağırır", () => {
  const v = (rows: any[]) => rows.map((r) => ({ ...r, lastVerifiedAt: new Date(Date.now() - 864e5) }));
  const live = new Set<string>();
  const text = esc(freshnessInfo(v(PKGS))!.text);
  assert.ok(packagesContent(v(PKGS), live).includes(text));
  assert.ok(mobileContent(v(MOB), live).includes(esc(freshnessInfo(v(MOB))!.text)));
  const l = LANDINGS.find((x) => x.kind === "internet" && filterPackages(x, PKGS).length)!;
  assert.ok(landingContent(l, v(filterPackages(l, PKGS)), live).includes("Fiyatlar son olarak"));
  assert.ok(!packagesContent(PKGS, live).includes("Fiyatlar son olarak"), "doğrulama yokken cümle yok");

  assert.match(src("components/FiyatBilgisi.tsx"), /always \? freshnessState\(rows\) : freshnessInfo\(rows\)/);
  assert.match(src("pages/PaketKarsilastirma.tsx"), /<Tazelik rows=\{all\}/);
  assert.match(src("pages/MobilTarifeler.tsx"), /<Tazelik rows=\{all\}/);
  assert.match(src("pages/Landing.tsx"), /<Tazelik rows=\{rows\}/);
  for (const f of ["PaketKarsilastirma", "MobilTarifeler", "Landing"]) {
    assert.doesNotMatch(src(`pages/${f}.tsx`), /Fiyatlar son|checkedAt\(/, f);
  }
});

test("priceChangeInfo: rozet · önceki fiyat · uyarı; değişim yoksa null, yön uydurulmaz", () => {
  assert.equal(priceChangeInfo(PKGS[1]), null);
  assert.deepEqual(priceChangeParts(PKGS[0]), ["Fiyat arttı", "önceki fiyat 700 ₺", PRICE_CHANGE_NOTE]);
  assert.deepEqual(priceChangeParts(MOB[0]), ["Fiyat düştü", "önceki fiyat 500 ₺", PRICE_CHANGE_NOTE]);
  // Yön alanı boşsa önceki fiyattan; o da yoksa nötr
  assert.equal(priceChangeInfo({ priceMonthly: 800, previousPrice: 900, priceChanged: true, priceChangeDirection: "none" })!.badge, "Fiyat düştü");
  assert.deepEqual(priceChangeParts({ priceMonthly: 800, previousPrice: null, priceChanged: true }), ["Fiyat değişti", PRICE_CHANGE_NOTE]);
  // Onaylanmış (priceChanged=false) satırda eski fiyat gösterilmez
  assert.equal(priceChangeInfo({ priceMonthly: 800, previousPrice: 700, priceChanged: false, priceChangeDirection: "up" }), null);
});

test("fiyat değişimi SSR'da liste, ana sayfa, açılış ve mobil kartlarında; istemci kartları ortak bileşeni kullanır", () => {
  const live = new Set<string>();
  const has = (html: string, row: any, where: string) => {
    for (const part of priceChangeParts(row)) assert.ok(html.includes(esc(part)), `${where}: ${part}`);
  };
  has(packagesContent(PKGS, live), PKGS[0], "paket listesi");
  has(homeContent(PKGS, MOB, live), PKGS[0], "ana sayfa");
  has(mobileContent(MOB, live), MOB[0], "mobil liste");
  let n = 0;
  for (const l of LANDINGS) {
    const rows: any[] = l.kind === "internet" ? filterPackages(l, PKGS) : filterMobile(l, MOB);
    const hit = rows.find((r) => r.priceChanged);
    if (!hit) continue;
    has(landingContent(l, rows, live), hit, l.path);
    n++;
  }
  assert.ok(n > 0);
  // Değişim yoksa SSR'da da yok
  assert.ok(!packagesContent([PKGS[1]], live).includes(PRICE_CHANGE_NOTE));

  for (const f of ["PaketKarsilastirma", "MobilTarifeler", "Landing", "Home"]) {
    assert.match(src(`pages/${f}.tsx`), /<FiyatDegisimi row=/, f);
    assert.doesNotMatch(src(`pages/${f}.tsx`), /Fiyat arttı|Fiyat düştü|operatör sitesini ziyaret/, f);
  }
  assert.match(src("components/FiyatBilgisi.tsx"), /priceChangeInfo\(row\)/);
});

test("ana sayfa: dört kutu, 'Neden…' ve hız testi uyarısı SSR'da ortak sabitlerden ve istemciyle aynı sırada", () => {
  const html = homeContent(PKGS, MOB, new Set());
  const order = [
    esc(HOME.badge), "<h1>", ...HOME.cta.map((c) => `<a href="${c.href}">${esc(c.label)}</a>`), "<li>3 Operatör</li>",
    ...HOME.chips.map((c) => `<li>${esc(c)}</li>`),
    `<h2>${esc(HOME.speed.title)}</h2>`, esc(HOME.speed.tag), esc(HOME.speed.note), esc(HOME.speed.linkText),
    `<h2>${esc(HOME.featuresTitle)}</h2>`,
    ...HOME.features.flatMap((f) => [`<h3>${esc(f.title)}</h3>`, esc(f.desc), `<a href="${f.href}">${esc(f.cta)}</a>`]),
    `<h2>${esc(HOME.featuredTitle)}</h2>`,
    `<h2>${esc(HOME.whyTitle)}</h2><p>${esc(HOME.why)}</p>`,
    "<h2>Sık Sorulan Sorular</h2>",
  ];
  let at = -1;
  for (const piece of order) {
    const i = html.indexOf(piece, at + 1);
    assert.ok(i > at, `sıra/eksik: ${piece}`);
    at = i;
  }
  assert.equal(HOME.features.length, 4);
  const home = src("pages/Home.tsx");
  assert.match(home, /HOME\.features\.map/);
  assert.match(home, /HOME\.featuresTitle/);
  assert.match(home, /HOME\.whyTitle/);
  for (const f of HOME.features) assert.ok(!home.includes(f.desc), `Home.tsx metni elle yazmaz: ${f.title}`);
  for (const t of [HOME.badge, HOME.adTitle, ...HOME.chips, ...HOME.cta.map((c) => c.label)]) {
    assert.ok(!home.includes(t), `Home.tsx metni elle yazmaz: ${t}`);
  }
  const kart = src("components/HizTestiKart.tsx");
  assert.match(kart, /HOME\.speed\.note/);
  assert.ok(!kart.includes(HOME.speed.note));
});

test("paket ipuçları ve iletişim metni tek kaynaktan (SSR = istemci)", () => {
  const html = packagesContent(PKGS, new Set());
  assert.ok(html.includes(`<h2>${esc(PACKAGE_TIPS.title)}</h2>`));
  assert.ok(html.includes(esc(PACKAGE_TIPS.intro)));
  for (const t of PACKAGE_TIPS.items) assert.ok(html.includes(`<strong>${esc(t.ad)}</strong> ${esc(t.once)}`), t.ad);
  assert.equal(PACKAGE_TIPS.items.length, 5);
  const pk = src("pages/PaketKarsilastirma.tsx");
  assert.match(pk, /PACKAGE_TIPS\.items\.map/);
  assert.ok(!pk.includes("nelere dikkat"));

  const c = contactContent();
  assert.ok(c.includes(esc(CONTACT.kvkk.once)) && c.includes(`${esc(CONTACT.kvkk.metin)}</a>${esc(CONTACT.kvkk.sonra)}`));
  const il = src("pages/Iletisim.tsx");
  assert.match(il, /CONTACT\.kvkk\.sonra/);
  assert.doesNotMatch(il, /Metni<\/a>'nde|sonuçlandırılır/);
});

test("yasal metin tarihi bugünden ileri değil; SSS sorusu istemcide de H3", () => {
  assert.ok(SITE_INFO.legalUpdatedAt <= new Date().toISOString().slice(0, 10), SITE_INFO.legalUpdatedAt);
  assert.ok(SITE_INFO.contentUpdatedAt <= new Date().toISOString().slice(0, 10));
  assert.match(src("components/Sss.tsx"), /<dt[^>]*><h3[^>]*>\{f\.q\}<\/h3><\/dt>/);
});

test("SSR: sonuç sayısı, açılış konum satırı ve yasal sayfa bağlantıları istemcideki gibi", async () => {
  const { legalContent } = await import("../server/seo/content");
  assert.ok(packagesContent(PKGS, new Set()).includes("<p>2 paket bulundu</p>"));
  assert.ok(mobileContent(MOB, new Set()).includes("<p>1 tarife bulundu</p>"));
  const l = LANDINGS.find((x) => x.kind === "internet" && filterPackages(x, PKGS).length)!;
  assert.ok(
    landingContent(l, filterPackages(l, PKGS), new Set()).startsWith(
      `<nav aria-label="Konum"><a href="/">Ana Sayfa</a> › <a href="/paket-karsilastir">Ev İnterneti</a> › ${esc(l.label)}</nav>`
    )
  );
  const kvkk = legalContent("kvkk");
  assert.match(kvkk, /<nav aria-label="Yasal metinler">.*href="\/gizlilik".*href="\/cerez-politikasi".*href="\/iletisim"/s);
  assert.ok(!/<nav aria-label="Yasal metinler">.*href="\/kvkk"/s.test(kvkk));
});

test("mobil süzgeçlerde label ↔ select bağı var", () => {
  const m = src("pages/MobilTarifeler.tsx");
  assert.match(m, /htmlFor=\{`mf-\$\{f\.id\}`\}/);
  assert.match(m, /id=\{`mf-\$\{f\.id\}`\}/);
});

test("beşinci tur: operatör şeridi SSR'da; fiyat/karşılaştırma sayfaları ortak tazelik cümlesi + paket başına etiket; 404 çıkışı; onay 404", () => {
  const home = homeContent(PKGS, MOB, new Set());
  // Verideki operatörler, ilk görülme sırasıyla; hız testi ile "ne yapabilirsiniz" arasında
  const strip = home.match(/<ul aria-label="Listelenen operatörler">(.*?)<\/ul>/)![1];
  assert.deepEqual([...strip.matchAll(/<\/span> ([^<]+)<\/li>/g)].map((m) => m[1]), ["TurkNet", "Turkcell Superonline", "Turkcell"]);
  assert.ok(home.indexOf(HOME.speed.title) < home.indexOf(strip) && home.indexOf(strip) < home.indexOf(HOME.featuresTitle));
  assert.ok(!homeContent([], [], new Set()).includes("Listelenen operatörler"));
  assert.match(src("pages/Home.tsx"), /aria-label=\{HOME\.operatorsLabel\}/);

  for (const f of ["pages/EvInternetiFiyatlari.tsx", "pages/Karsilastir.tsx"]) {
    // Liste sayfalarıyla AYNI bileşen (uyarı tonu); `always` = freshnessText cümlesi (hiç doğrulama yokken de)
    assert.match(src(f), /<Tazelik rows=\{[^}]+\} always[^>]*> Fiyatlar aylık ve KDV dahildir\.<\/Tazelik>/, f);
    assert.match(src(f), /checkedLabel\(p\)/, f);
  }
  const server = (p: string) => fs.readFileSync(new URL(`../server/${p}`, import.meta.url), "utf8");
  for (const f of ["seo/pages/prices.ts", "seo/pages/compare.ts"]) {
    assert.match(server(f), /freshnessText\(/, f);
    assert.match(server(f), /checkedLabel\(p\)/, f);
  }

  // 404'ten çıkarken sunucunun noindex'i geri yazılmaz; SSR'ın indeksli değeriyle aynı sabit
  const nf = src("pages/NotFound.tsx");
  assert.match(nf, /meta\.content = ROBOTS_INDEX/);
  assert.ok(!/previous/.test(nf));
  assert.match(server("seo/render.ts"), /ROBOTS_INDEX/);

  // Var olmayan id onaylanamaz; pasif satıra devir tarihi yazılmaz
  const confirm = server("routes/admin.ts").split('router.post("/confirm-price')[1].split("router.put(")[0];
  assert.match(confirm, /returning\(/);
  assert.match(confirm, /status\(404\)/);
  assert.ok(confirm.indexOf("status(404)") < confirm.indexOf("invalidateData()"));
  const backfill = server("bootstrap.ts").split("async function backfillCheckedAt")[1].split("async function applyDataUpdates")[0];
  assert.match(backfill, /eq\(table\.isActive, true\)/);
});
