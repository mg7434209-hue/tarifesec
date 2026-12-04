/**
 * Üçüncü tur düzeltmeleri — veritabanı GEREKMEZ.
 *
 *  - Kart bilgi satırları tek kaynaktan (shared/cards.ts) ve SSR gövdesinde AYNEN
 *  - Sitemap lastmod gelecekte olamaz (capLastmod)
 *  - Yayında olmayan /blog/<slug> iç bağlantısı düz metne iner
 *  - Fiyat rozeti alanları tek kuralla (priceChangeFields)
 *  - Yasal sayfa açıklaması tek kaynaktan (shared/routes.ts)
 */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { cardFeatures, mobileCardFacts, pkgCardFacts } from "../shared/cards";
import { homeContent, landingContent, mobileContent, packagesContent, postBodyHtml } from "../server/seo/content";
import { capLastmod } from "../server/seo/sitemap";
import { parsePost } from "../shared/blog-format";
import { priceChangeFields } from "../server/priceHistory";
import { LANDINGS, filterMobile, filterPackages } from "../shared/landings";
import { LEGAL_DOCS } from "../shared/legal";
import { byPath } from "../shared/routes";
import { ARAC_ICERIK_TARIHI } from "../shared/tools/taahhut";
import { esc } from "../server/seo/util";

after(() => setTimeout(() => process.exit(0), 50).unref());

const T = new Date("2026-11-15T09:00:00Z");
const base = { lastScrapedAt: T, lastVerifiedAt: null, campaignEndsAt: null, affiliateUrl: null, officialUrl: null,
  isActive: true, isFeatured: false, sortOrder: 0, createdAt: T, updatedAt: T, previousPrice: null, priceChanged: false,
  priceChangeDirection: "none" };
const PKGS = [
  { ...base, id: 1, operator: "Turkcell Superonline", operatorSlug: "superonline", type: "fiber", name: "Fiber 100",
    downloadSpeed: 100, uploadSpeed: 20, priceMonthly: 700, priceNoCommitment: 950, commitmentMonths: 12,
    dataLimit: "Limitsiz", modemIncluded: true, installationFee: 0, features: JSON.stringify(["Ücretsiz kurulum"]) },
  { ...base, id: 2, operator: "Turkcell", operatorSlug: "superonline", type: "kablosuz", name: "Superbox",
    downloadSpeed: 0, uploadSpeed: null, priceMonthly: 900, priceNoCommitment: null, commitmentMonths: null,
    dataLimit: "100 GB", modemIncluded: false, installationFee: 0, features: "bozuk-json" },
] as any[];
const MOB = [
  { ...base, id: 11, operator: "Turkcell", operatorSlug: "turkcell", name: "Platin 25", gbLimit: 25, minuteLimit: 1000,
    smsLimit: 250, priceMonthly: 500, pricePrePaid: null, isContract: true, hasFiber: false,
    features: JSON.stringify(["12 ay taahhüt", "1000 dk + 250 SMS"]) },
  { ...base, id: 12, operator: "Vodafone", operatorSlug: "vodafone", name: "Kolay", gbLimit: null, minuteLimit: null,
    smsLimit: null, priceMonthly: 300, pricePrePaid: null, isContract: false, hasFiber: false, features: null },
] as any[];

test("pkgCardFacts: yalnız dolu alanlar, sabit sıra ve ifade", () => {
  assert.deepEqual(pkgCardFacts(PKGS[0]), [
    "Fiber", "100 Mbps indirme", "20 Mbps yükleme", "Limitsiz", "12 ay taahhüt", "taahhütsüz 950 ₺/ay (+250 ₺)", "modem dahil",
  ]);
  assert.deepEqual(pkgCardFacts(PKGS[1]), ["Kablosuz", "hız kapsamaya bağlı (5G)", "100 GB"]);
  assert.deepEqual(cardFeatures(PKGS[0]), ["Ücretsiz kurulum"]);
  assert.deepEqual(cardFeatures(PKGS[1]), []);
});

test("mobileCardFacts: internet · dakika · SMS · hat türü", () => {
  assert.deepEqual(mobileCardFacts(MOB[0]), ["25 GB internet", "1000 dakika", "250 SMS", "faturalı hat"]);
  assert.deepEqual(mobileCardFacts(MOB[1]), ["Sınırsız internet", "sınırsız dakika", "faturasız hat"]);
});

test("SSR kartları ortak fonksiyonun çıktısını AYNEN basar (liste, ana sayfa, açılış)", () => {
  const live = new Set<string>();
  const line = (facts: string[]) => facts.map((f) => ` · ${esc(f)}`).join("") + "</p>";
  const pk = packagesContent(PKGS, live);
  const home = homeContent(PKGS, MOB, live);
  for (const p of PKGS) {
    assert.ok(pk.includes(line(pkgCardFacts(p))), `paket listesi: ${p.name}`);
    assert.ok(home.includes(line(pkgCardFacts(p))), `ana sayfa: ${p.name}`);
    for (const f of cardFeatures(p)) assert.ok(pk.includes(`<li>${esc(f)}</li>`) && home.includes(`<li>${esc(f)}</li>`));
  }
  const mb = mobileContent(MOB, live);
  for (const t of MOB) {
    assert.ok(mb.includes(line(mobileCardFacts(t))), `mobil liste: ${t.name}`);
    for (const f of cardFeatures(t)) assert.ok(mb.includes(`<li>${esc(f)}</li>`), `mobil özellik: ${f}`);
  }
  // Açılış sayfaları: verisi olan her tanım
  let checked = 0;
  for (const l of LANDINGS) {
    const rows: any[] = l.kind === "internet" ? filterPackages(l, PKGS) : filterMobile(l, MOB);
    if (!rows.length) continue;
    const html = landingContent(l, rows, live);
    for (const r of rows) {
      assert.ok(html.includes(line(l.kind === "internet" ? pkgCardFacts(r) : mobileCardFacts(r))), `${l.path}: ${r.name}`);
      checked++;
    }
  }
  assert.ok(checked > 0);
});

test("istemci kartları bilgi satırını elle yazmaz (ortak fonksiyon + KartBilgileri)", () => {
  for (const f of ["PaketKarsilastirma", "MobilTarifeler", "Landing", "Home"]) {
    const src = fs.readFileSync(new URL(`../client/src/pages/${f}.tsx`, import.meta.url), "utf8");
    assert.match(src, /KartBilgileri/, f);
    assert.match(src, /@shared\/cards/, f);
    assert.doesNotMatch(src, /ay taahhüt|Mbps yükleme|modem dahil|speedText|parseFeatures/, f);
  }
});

test("capLastmod: lastmod bugünden ileri yazılmaz", () => {
  const now = new Date("2026-12-04T10:00:00Z");
  assert.equal(capLastmod("2026-12-05", now), "2026-12-04");
  assert.equal(capLastmod("2026-12-04", now), "2026-12-04");
  assert.equal(capLastmod("2026-11-01", now), "2026-11-01");
  assert.equal(capLastmod(undefined, now), undefined);
  // Elle tutulan araç tarihi gelecekte değil
  assert.ok(ARAC_ICERIK_TARIHI <= new Date().toISOString().slice(0, 10));
});

test("yayında olmayan /blog/<slug> bağlantısı düz metne iner; liste yoksa dokunulmaz", () => {
  const src = "Bkz. [Superbox mı fiber mi](/blog/superbox-mi-fiber-mi) ve [yayında](/blog/yayinda#b) ile [hız testi](/hiz-testi).\n\n- [madde](/blog/taslak)";
  const hrefs = (live?: string[] | null) =>
    parsePost(src, live).flatMap((b: any) => (b.type === "p" ? b.parts : b.items.flat())).filter((x: any) => "href" in x).map((x: any) => x.href);
  assert.deepEqual(hrefs(), ["/blog/superbox-mi-fiber-mi", "/blog/yayinda#b", "/hiz-testi", "/blog/taslak"]);
  assert.deepEqual(hrefs(null), ["/blog/superbox-mi-fiber-mi", "/blog/yayinda#b", "/hiz-testi", "/blog/taslak"]);
  assert.deepEqual(hrefs(["yayinda"]), ["/blog/yayinda#b", "/hiz-testi"]);
  const html = postBodyHtml(src, ["yayinda"]);
  assert.ok(!html.includes('href="/blog/superbox-mi-fiber-mi"') && !html.includes('href="/blog/taslak"'));
  assert.ok(html.includes("Superbox mı fiber mi") && html.includes("madde")); // metin kalır
  assert.ok(html.includes('href="/blog/yayinda#b"') && html.includes('href="/hiz-testi"'));
  // /blog (liste) bağlantısı yazı bağlantısı değildir
  assert.equal((parsePost("[rehber](/blog)", []) as any)[0].parts[0].href, "/blog");
});

test("priceChangeFields: fiyat değişince rozet alanları; aynıysa/yoksa null", () => {
  assert.deepEqual(priceChangeFields(700, 800), { previousPrice: 700, priceChanged: true, priceChangeDirection: "up" });
  assert.deepEqual(priceChangeFields(700, "650"), { previousPrice: 700, priceChanged: true, priceChangeDirection: "down" });
  assert.equal(priceChangeFields(700, 700), null);
  assert.equal(priceChangeFields(700, "700"), null);
  assert.equal(priceChangeFields(700, undefined), null);
  assert.equal(priceChangeFields(700, "abc"), null);
  // Dört uç da ortak yardımcıyı kullanır; confirm-price önbelleği boşaltır
  const read = (f: string) => fs.readFileSync(new URL(`../server/routes/${f}.ts`, import.meta.url), "utf8");
  for (const f of ["admin", "packages", "mobile"]) assert.match(read(f), /priceChangeFields\(/, f);
  const confirm = read("admin").split('router.post("/confirm-price')[1].split("router.put(")[0];
  assert.match(confirm, /invalidateData\(\)/);
});

test("yasal sayfalar: açıklama tek kaynaktan (shared/routes.ts); legal.ts ayrı açıklama tutmaz", () => {
  for (const d of LEGAL_DOCS) {
    assert.ok(byPath(`/${d.slug}`)?.description, d.slug);
    assert.equal((d as any).description, undefined);
  }
  const yasal = fs.readFileSync(new URL("../client/src/pages/Yasal.tsx", import.meta.url), "utf8");
  assert.match(yasal, /byPath\(/);
});

test("footer sütun adları başlık öğesi değildir (H1 → H3 atlaması olmasın)", () => {
  const src = fs.readFileSync(new URL("../client/src/components/Layout.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(src.slice(src.indexOf("<footer")), /<h[1-6][\s>]/);
});
