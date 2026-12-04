/**
 * Reklam yönlendirme denetimi — `npm test` ile çalışır, veritabanı GEREKMEZ.
 *
 * Sessizce bozulabilecek yerler: UTM'nin iki kez eklenmesi, mevcut sorgu
 * dizesinin silinmesi, bir sayfa türünün yanlış siteye gitmesi, Türkçe
 * karakterli anahtar kelimenin eşleşmemesi.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { PARTNERS, PARTNER_REL, PAGE_DEFAULTS, byId, pickHouseAd, withUtm } from "../shared/partners";

test("withUtm: dört parametreyi ekler", () => {
  const u = new URL(withUtm("https://www.gespaenerji.com", "anasayfa", "icerik-arasi"));
  assert.equal(u.searchParams.get("utm_source"), "tarifesec");
  assert.equal(u.searchParams.get("utm_medium"), "house_ad");
  assert.equal(u.searchParams.get("utm_campaign"), "anasayfa");
  assert.equal(u.searchParams.get("utm_content"), "icerik-arasi");
  assert.equal(u.origin, "https://www.gespaenerji.com");
});

test("withUtm: idempotent", () => {
  const once = withUtm("https://solaranaliz.tr/hesap?a=1", "blog", "yan");
  assert.equal(withUtm(once, "blog", "yan"), once);
  assert.equal(once.match(/utm_source=/g)?.length, 1);
});

test("withUtm: mevcut sorgu dizesini ve # parçasını korur, eski UTM'yi değiştirir", () => {
  const u = new URL(withUtm("https://example.com/yol?ref=x&utm_campaign=eski#bolum", "landing", "sonuc-alti"));
  assert.equal(u.searchParams.get("ref"), "x");
  assert.equal(u.searchParams.get("utm_campaign"), "landing");
  assert.equal(u.searchParams.getAll("utm_campaign").length, 1);
  assert.equal(u.hash, "#bolum");
  assert.equal(u.pathname, "/yol");
});

test("withUtm: geçersiz adres olduğu gibi döner", () => {
  assert.equal(withUtm("adres-degil", "a", "b"), "adres-degil");
});

const pick = (pageType: string, text?: string) => pickHouseAd(pageType, "test", text ? { text } : undefined);

test("pickHouseAd: anahtar kelime eşlemeleri", () => {
  const cases: [string, string, string][] = [
    // fatura / zam / tasarruf / elektrik → solaranaliz ya da gespaenerji
    ["blog-yazi", "internet-faturasi-nasil-dusurulur", "solaranaliz"],
    ["blog-yazi", "Zam sonrası tasarruf yolları", "solaranaliz"],
    ["blog-yazi", "Elektrik tüketimi", "gespaenerji"],
    ["anasayfa", "Güneş enerjisi", "gespaenerji"],
    // Superbox / Antalya / Manavgat / yazlık / altyapısız / kablosuz → internetbasvuru
    ["blog-yazi", "Superbox nedir", "internetbasvuru"],
    ["blog-yazi", "ANTALYA'da internet", "internetbasvuru"],
    ["blog-yazi", "Manavgat internet", "internetbasvuru"],
    ["blog-yazi", "Yazlık için internet", "internetbasvuru"],
    ["blog-yazi", "ALTYAPISIZ İNTERNET", "internetbasvuru"],
    ["landing", "/internet/kablosuz", "internetbasvuru"],
    ["blog-yazi", "fiber-mi-kablosuz-internet-mi", "internetbasvuru"],
    // mobil tarife / telefon / hat → goksoylar
    ["landing", "/mobil-tarifeler/faturali", "goksoylar"],
    ["blog-yazi", "numara-tasima-nasil-yapilir", "goksoylar"],
    ["blog-yazi", "Yeni hat almak", "goksoylar"],
    ["blog-yazi", "Telefon tarifeleri", "goksoylar"],
  ];
  for (const [pageType, text, want] of cases) {
    assert.equal(pick(pageType, text)?.id, want, `${pageType} · "${text}"`);
  }
});

test("pickHouseAd: yanlış pozitif yok (hat≠hata, zam≠zaman)", () => {
  assert.equal(pick("blog-yazi", "Modem hata kodları")?.id, PAGE_DEFAULTS["blog-yazi"]);
  assert.equal(pick("blog-yazi", "Ne zaman modem değiştirilir")?.id, PAGE_DEFAULTS["blog-yazi"]);
});

test("pickHouseAd: eşleşme yoksa sayfa türü varsayılanı", () => {
  const want: Record<string, string> = {
    anasayfa: "gespaenerji",
    "paket-liste": "internetbasvuru",
    "paket-detay": "internetbasvuru",
    "tarife-detay": "goksoylar",
    landing: "internetbasvuru",
    "hiz-testi": "internetbasvuru",
    "mobil-liste": "goksoylar",
    blog: "solaranaliz",
    "blog-yazi": "solaranaliz",
    arac: "solaranaliz",
  };
  for (const [pageType, id] of Object.entries(want)) {
    assert.equal(pick(pageType)?.id, id, pageType);
    assert.equal(pick(pageType, "")?.id, id, `${pageType} (boş ipucu)`);
  }
  // Bilinmeyen sayfa türü de bir reklam döndürür (genel varsayılan)
  assert.equal(pick("henuz-olmayan-tur")?.id, "gespaenerji");
});

test("pickHouseAd: deterministik ve her sonuçta UTM'li href", () => {
  const types = [...Object.keys(PAGE_DEFAULTS), "bilinmeyen"];
  const texts = [undefined, "fatura", "kablosuz", "mobil", "elektrik", "wifi"];
  for (const t of types) {
    for (const x of texts) {
      const a = pickHouseAd(t, "slot-1", x ? { text: x } : undefined);
      const b = pickHouseAd(t, "slot-1", x ? { text: x } : undefined);
      assert.ok(a, `${t}/${x}: reklam dönmeli`);
      assert.deepEqual(a, b);
      const u = new URL(a.href);
      assert.equal(u.searchParams.get("utm_source"), "tarifesec");
      assert.equal(u.searchParams.get("utm_medium"), "house_ad");
      assert.equal(u.searchParams.get("utm_campaign"), t);
      assert.equal(u.searchParams.get("utm_content"), "slot-1");
      const p = byId(a.id);
      assert.ok(p, "seçilen kimlik PARTNERS'ta olmalı");
      assert.equal(u.origin, new URL(p.url).origin);
      assert.ok(a.name && a.tagline && a.cta);
    }
  }
});

test("PARTNERS: adresler https ve ASCII, kimlikler tekil, dört site var", () => {
  const ids = PARTNERS.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ["internetbasvuru", "gespaenerji", "solaranaliz", "goksoylar"]) {
    assert.ok(ids.includes(id), `${id} eksik`);
  }
  for (const p of PARTNERS) {
    assert.match(p.url, /^https:\/\/[\x21-\x7e]+$/, `${p.id}: https + ASCII`);
    assert.equal(new URL(p.url).protocol, "https:");
    assert.ok(p.description.trim().length > 0 && p.cta.trim().length > 0);
  }
  for (const id of Object.values(PAGE_DEFAULTS)) assert.ok(byId(id), `PAGE_DEFAULTS → ${id} yok`);
  assert.match(PARTNER_REL, /\bsponsored\b/);
});

test("PARTNERS: tanıtım metninde doğrulanamayan iddia yok (yeni eklenenler)", () => {
  for (const id of ["solaranaliz", "goksoylar"]) {
    const p = byId(id)!;
    assert.doesNotMatch(p.description + " " + p.cta, /en ucuz|garanti|kampanya|indirim|ücretsiz|₺|\bTL\b|%/i, id);
  }
});

test("PAGE_DEFAULTS: kodda kullanılan her sayfa türü tabloda (SSR + istemci)", async () => {
  const fs = await import("node:fs");
  const path = await import("node:path");
  const used = new Set<string>();
  const walk = (dir: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.tsx?$/.test(e.name)) {
        const src = fs.readFileSync(p, "utf8");
        for (const m of src.matchAll(/houseAdBlock\("([a-z0-9-]+)"|pageType="([a-z0-9-]+)"/g)) used.add(m[1] ?? m[2]);
      }
    }
  };
  walk("server/seo");
  walk("client/src");
  assert.ok(used.has("tarife-detay") && used.has("paket-detay"), "tarama sayfa türlerini bulamadı");
  for (const t of used) assert.ok(PAGE_DEFAULTS[t], `sayfa türü PAGE_DEFAULTS'ta yok: ${t}`);
  // Mobil tarife detayı ipucu olmadan da mobil ortağa gider
  assert.equal(pickHouseAd("tarife-detay", "icerik-alti")?.id, "goksoylar");
});
