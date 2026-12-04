/**
 * Hesaplama araçları — `npm test` ile çalışır, veritabanı GEREKMEZ.
 *
 * Denetlenenler: kuruş yuvarlama, girdi doğrulama, cayma kuralının iki kolu
 * (hangisi düşükse), yayın bayrağı (kapalı araç 404 + sitemap dışı) ve SSR
 * çıktısının SEO sınırları.
 */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import {
  kurus, yuvarla, tlYaz, tutarOku, taahhutBitince, TAAHHUT_SAYFA, TAAHHUT_YAYINDA, ARAC_UYARI,
} from "../shared/tools/taahhut";
import { caymaBedeli, CAYMA_SAYFA, CAYMA_YAYINDA, KAYNAK } from "../shared/tools/cayma";
import { YAYINDA, aktifAraclar, renderArac, type AracAnahtar } from "../server/seo/tools";
import { renderRoute } from "../server/seo/render";
import { sitemapEntries } from "../server/seo/sitemap";
import { landingByPath } from "../shared/landings";
import { byPath } from "../shared/routes";

after(() => setTimeout(() => process.exit(0), 50).unref());

const TEMPLATE = `<!doctype html><html lang="tr"><head><title>x</title></head><body><div id="root"></div></body></html>`;

// ── Para yardımcıları ───────────────────────────────────────────────────────

test("kuruş: kayan nokta hatası birikmez", () => {
  assert.equal(kurus(0.1) + kurus(0.2), 30);
  assert.equal(kurus(1.005), 101);
  assert.equal(kurus(449.9), 44990);
  assert.equal(yuvarla(19.999), 20);
  assert.equal(yuvarla(0), 0);
});

test("tlYaz: Türkçe biçim, iki ondalık", () => {
  assert.equal(tlYaz(1234.5), "1.234,50 ₺");
  assert.equal(tlYaz(0), "0,00 ₺");
});

test("tutarOku: Türkçe yazım esastır", () => {
  assert.equal(tutarOku("1.250,50"), 1250.5);
  assert.equal(tutarOku("1.250"), 1250);
  assert.equal(tutarOku("449,90"), 449.9);
  assert.equal(tutarOku("449.90"), 449.9);
  assert.equal(tutarOku(" 500 ₺ "), 500);
  assert.equal(tutarOku("750 TL"), 750);
  assert.equal(tutarOku(""), null);
  assert.equal(tutarOku("abc"), null);
  assert.equal(tutarOku("-5"), null);
  assert.equal(tutarOku("1e5"), null);
});

// ── Taahhüt bitince ─────────────────────────────────────────────────────────

test("taahhütBitince: fark, yüzde ve 12 aylık ek maliyet", () => {
  const r = taahhutBitince({ kampanyaliAylik: 400, taahhutsuzAylik: 650.5 });
  assert.ok(r.ok);
  assert.equal(r.deger.aylikFark, 250.5);
  assert.equal(r.deger.yillikEkMaliyet, 3006);
  assert.equal(r.deger.yillikTaahhutsuzToplam, 7806);
  assert.equal(r.deger.artisYuzde, 62.6);
  assert.equal(r.deger.bitiseKadarOdenecek, null);
  assert.equal(r.deger.alternatif, null);
});

test("taahhütBitince: kalan ay ve alternatif teklif", () => {
  const r = taahhutBitince({ kampanyaliAylik: 399.9, taahhutsuzAylik: 599.9, kalanAy: 3, alternatifAylik: 450 });
  assert.ok(r.ok);
  assert.equal(r.deger.aylikFark, 200);
  assert.equal(r.deger.bitiseKadarOdenecek, 1199.7);
  assert.deepEqual(r.deger.alternatif, { aylikTasarruf: 149.9, yillikTasarruf: 1798.8 });
});

test("taahhütBitince: sınır durumları", () => {
  const esit = taahhutBitince({ kampanyaliAylik: 500, taahhutsuzAylik: 500, kalanAy: 0 });
  assert.ok(esit.ok);
  assert.equal(esit.deger.aylikFark, 0);
  assert.equal(esit.deger.bitiseKadarOdenecek, 0);

  // Fiyat düşüyorsa fark negatif çıkar; gizlenmez
  const dusuk = taahhutBitince({ kampanyaliAylik: 500, taahhutsuzAylik: 450 });
  assert.ok(dusuk.ok);
  assert.equal(dusuk.deger.aylikFark, -50);
  assert.equal(dusuk.deger.yillikEkMaliyet, -600);

  // Kampanyalı 0 → yüzde hesaplanamaz
  const sifir = taahhutBitince({ kampanyaliAylik: 0, taahhutsuzAylik: 300 });
  assert.ok(sifir.ok);
  assert.equal(sifir.deger.artisYuzde, null);
});

test("taahhütBitince: geçersiz girdi hata döner, sayı üretmez", () => {
  for (const g of [
    { kampanyaliAylik: -1, taahhutsuzAylik: 500 },
    { kampanyaliAylik: NaN, taahhutsuzAylik: 500 },
    { kampanyaliAylik: 400, taahhutsuzAylik: Infinity },
    { kampanyaliAylik: 400, taahhutsuzAylik: 500, kalanAy: -1 },
    { kampanyaliAylik: 400, taahhutsuzAylik: 500, kalanAy: 2.5 },
    { kampanyaliAylik: 400, taahhutsuzAylik: 500, kalanAy: NaN },
    { kampanyaliAylik: 400, taahhutsuzAylik: 500, alternatifAylik: -3 },
    { kampanyaliAylik: 400, taahhutsuzAylik: 5_000_000 },
  ]) {
    const r = taahhutBitince(g);
    assert.equal(r.ok, false, JSON.stringify(g));
    if (!r.ok) assert.ok(r.hatalar.length >= 1);
  }
});

// ── Cayma bedeli ────────────────────────────────────────────────────────────

test("cayma: (a) düşükse sağlanan fayda esas alınır (taahhüdün başı)", () => {
  // 24 ay, 4 ay kullanıldı: a = 200×4 = 800; b = 400×20 = 8000
  const r = caymaBedeli({ taahhutAy: 24, kullanilanAy: 4, kampanyaliAylik: 400, taahhutsuzAylik: 600 });
  assert.ok(r.ok);
  assert.equal(r.deger.kalanAy, 20);
  assert.equal(r.deger.saglananFayda, 800);
  assert.equal(r.deger.kalanBedel, 8000);
  assert.equal(r.deger.caymaBedeli, 800);
  assert.equal(r.deger.belirleyen, "fayda");
});

test("cayma: (b) düşükse kalan ayların bedeli esas alınır (taahhüdün sonu)", () => {
  // 24 ay, 22 ay kullanıldı: a = 200×22 = 4400; b = 400×2 = 800
  const r = caymaBedeli({ taahhutAy: 24, kullanilanAy: 22, kampanyaliAylik: 400, taahhutsuzAylik: 600 });
  assert.ok(r.ok);
  assert.equal(r.deger.saglananFayda, 4400);
  assert.equal(r.deger.kalanBedel, 800);
  assert.equal(r.deger.caymaBedeli, 800);
  assert.equal(r.deger.belirleyen, "kalan");
});

test("cayma: cihaz faydasının tahsil edilmemiş kısmı (a)'ya eklenir", () => {
  const r = caymaBedeli({
    taahhutAy: 12, kullanilanAy: 3, kampanyaliAylik: 500, taahhutsuzAylik: 549.9,
    cihazFayda: 1200, cihazTahsilEdilen: 300,
  });
  assert.ok(r.ok);
  assert.equal(r.deger.indirimToplam, 149.7);
  assert.equal(r.deger.cihazKalan, 900);
  assert.equal(r.deger.saglananFayda, 1049.7);
  assert.equal(r.deger.kalanBedel, 4500);
  assert.equal(r.deger.caymaBedeli, 1049.7);
});

test("cayma: sınır durumları", () => {
  // Taahhüt doldu → kalan bedel 0 → cayma bedeli 0
  const bitti = caymaBedeli({ taahhutAy: 12, kullanilanAy: 12, kampanyaliAylik: 400, taahhutsuzAylik: 600 });
  assert.ok(bitti.ok);
  assert.equal(bitti.deger.caymaBedeli, 0);
  assert.equal(bitti.deger.belirleyen, "kalan");

  // Hiç kullanılmadı, indirim yok → 0
  const bas = caymaBedeli({ taahhutAy: 12, kullanilanAy: 0, kampanyaliAylik: 400, taahhutsuzAylik: 400 });
  assert.ok(bas.ok);
  assert.equal(bas.deger.caymaBedeli, 0);
  assert.equal(bas.deger.belirleyen, "fayda");

  // Eşitlik: a = 100×6 = 600; b = 100×6 = 600
  const esit = caymaBedeli({ taahhutAy: 12, kullanilanAy: 6, kampanyaliAylik: 100, taahhutsuzAylik: 200 });
  assert.ok(esit.ok);
  assert.equal(esit.deger.belirleyen, "esit");
  assert.equal(esit.deger.caymaBedeli, 600);
});

test("cayma: sonuç hiçbir zaman iki koldan büyük değildir", () => {
  for (let kullanilan = 0; kullanilan <= 24; kullanilan++) {
    const r = caymaBedeli({
      taahhutAy: 24, kullanilanAy: kullanilan, kampanyaliAylik: 379.9, taahhutsuzAylik: 529.9,
      cihazFayda: 999.99, cihazTahsilEdilen: 41.67 * Math.min(kullanilan, 23),
    });
    assert.ok(r.ok, `ay ${kullanilan}`);
    assert.ok(r.deger.caymaBedeli <= r.deger.saglananFayda && r.deger.caymaBedeli <= r.deger.kalanBedel);
    assert.ok(r.deger.caymaBedeli >= 0);
    assert.ok(Math.abs(r.deger.caymaBedeli * 100 - Math.round(r.deger.caymaBedeli * 100)) < 1e-6, "kuruşa yuvarlı değil");
  }
});

test("cayma: geçersiz girdi hata döner", () => {
  const taban = { taahhutAy: 24, kullanilanAy: 6, kampanyaliAylik: 400, taahhutsuzAylik: 600 };
  for (const [ek, parca] of [
    [{ kullanilanAy: 25 }, "büyük olamaz"],
    [{ kullanilanAy: -1 }, "Kullanılan ay"],
    [{ kullanilanAy: 2.5 }, "Kullanılan ay"],
    [{ taahhutAy: 0 }, "Taahhüt süresi"],
    [{ taahhutAy: NaN }, "Taahhüt süresi"],
    [{ kampanyaliAylik: -10 }, "Kampanyalı"],
    [{ taahhutsuzAylik: NaN }, "Taahhütsüz"],
    [{ taahhutsuzAylik: 300 }, "düşük olamaz"],
    [{ cihazFayda: -1 }, "Cihaz"],
    [{ cihazFayda: 100, cihazTahsilEdilen: 200 }, "büyük olamaz"],
  ] as const) {
    const r = caymaBedeli({ ...taban, ...ek });
    assert.equal(r.ok, false, JSON.stringify(ek));
    if (!r.ok) assert.ok(r.hatalar.some((h) => h.includes(parca)), `${JSON.stringify(ek)} → ${r.hatalar.join(" | ")}`);
  }
});

// ── Yayın bayrağı ───────────────────────────────────────────────────────────

test("bayrak: kaynak doğrulanmadan cayma aracı açılamaz", () => {
  assert.deepEqual(YAYINDA, { cayma: CAYMA_YAYINDA, taahhut: TAAHHUT_YAYINDA });
  if (!KAYNAK.dogrulandi || !KAYNAK.madde)
    assert.equal(CAYMA_YAYINDA, false, "KAYNAK doğrulanmadan/madde yazılmadan CAYMA_YAYINDA açılmış");
  assert.deepEqual(aktifAraclar(), (["cayma", "taahhut"] as const).filter((k) => YAYINDA[k]));
});

const SAYFA: Record<AracAnahtar, { path: string }> = { cayma: CAYMA_SAYFA, taahhut: TAAHHUT_SAYFA };

test("bayrak: kapalı araç 404 döner ve sitemap'te yoktur; açık araç 200 ve sitemap'tedir", async () => {
  const sm = await sitemapEntries();
  for (const key of Object.keys(YAYINDA) as AracAnahtar[]) {
    const path = SAYFA[key].path;
    const out = await renderRoute(path, TEMPLATE);
    const inMap = sm.filter((e) => e.loc.endsWith(path));
    if (YAYINDA[key]) {
      assert.equal(out.status, 200, path);
      assert.equal(inMap.length, 1, `${path}: sitemap'te tek satır olmalı`);
      assert.equal(inMap[0].lastmod, "2026-12-05");
    } else {
      assert.equal(out.status, 404, `${path}: kapalı araç 404 olmalı`);
      assert.match(out.html, /noindex/);
      assert.equal(inMap.length, 0, `${path}: kapalı araç sitemap'te olmamalı`);
    }
  }
});

// ── SSR çıktısı (bayraktan bağımsız üretici) ────────────────────────────────

for (const key of ["cayma", "taahhut"] as const) {
  test(`SSR ${key}: başlık/açıklama sınırları, tek h1, geçerli JSON-LD`, () => {
    const r = renderArac(key, "https://www.example.test");
    const s = key === "cayma" ? CAYMA_SAYFA : TAAHHUT_SAYFA;

    assert.ok(r.meta.title.length >= 20 && r.meta.title.length <= 75, `başlık ${r.meta.title.length}`);
    assert.ok(r.meta.description.length >= 50 && r.meta.description.length <= 170, `açıklama ${r.meta.description.length}`);
    assert.equal(r.meta.canonical, `https://www.example.test${s.path}`);
    assert.equal((r.html.match(/<h1[\s>]/g) ?? []).length, 1);
    assert.ok(!/undefined|NaN|\[object Object\]|DOĞRULA/.test(r.html));
    assert.ok(r.html.includes(ARAC_UYARI), "bilgilendirme notu eksik");
    for (const f of s.formul) assert.ok(r.html.includes(f.replace(/'/g, "&#39;")) || r.html.includes(f), "formül satırı eksik");

    const ld = JSON.parse(JSON.stringify(r.jsonld)) as Record<string, any>[];
    const tip = (t: string) => ld.find((x) => x["@type"] === t);
    assert.ok(tip("Organization") && tip("WebSite"), "temel şemalar eksik");
    assert.equal(tip("WebApplication")?.offers?.price, 0);
    assert.equal(tip("BreadcrumbList")?.itemListElement?.length, 2);

    // FAQPage = görünen SSS (3–5 soru), her soru gövdede de var
    const faq = tip("FAQPage")!.mainEntity as { name: string; acceptedAnswer: { text: string } }[];
    assert.ok(faq.length >= 3 && faq.length <= 5);
    assert.deepEqual(faq.map((q) => q.name), s.sss.map((q) => q.q));
    for (const q of s.sss) assert.ok(r.html.includes(`<h3>${q.q}</h3>`), `SSS gövdede yok: ${q.q}`);

    // Lead formu / telefon / "sizi arayalım" yok
    assert.ok(!/<form|tel:|sizi arayal/i.test(r.html));
  });
}

test("SSR taahhut: tam sayfa çıktısı ve iç bağlantılar var olan sayfalara gider", async () => {
  const out = await renderRoute(TAAHHUT_SAYFA.path, TEMPLATE);
  assert.equal(out.status, 200);
  assert.equal((out.html.match(/<h1[\s>]/g) ?? []).length, 1);
  assert.equal((out.html.match(/<link rel="canonical"/g) ?? []).length, 1);
  for (const m of out.html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g))
    assert.doesNotThrow(() => JSON.parse(m[1]));
  for (const b of TAAHHUT_SAYFA.secenekler) {
    assert.ok(out.html.includes(`href="${b.href}"`), b.href);
    assert.ok(byPath(b.href) || landingByPath(b.href), `iç bağlantı tanımsız: ${b.href}`);
  }
});

test("taahhut metni: operatör fiyatı ya da 'otomatik' genellemesi içermez", () => {
  const metin = JSON.stringify(TAAHHUT_SAYFA);
  assert.ok(!/Turkcell|Vodafone|Türk Telekom|Superonline|TurkNet/i.test(metin));
  assert.ok(!/otomatik olarak/i.test(metin));
  assert.ok(!/\d+\s?(₺|TL)/.test(metin), "sayfa metninde sabit tutar olmamalı");
});
