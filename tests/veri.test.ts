/**
 * Veri katmanı testleri — kampanya bitişi, "son kontrol" tarihi, veri
 * güncelleme kayıtları ve veriden üretilen metinler.
 *
 * Hepsi SAF fonksiyon testidir; veritabanına bağlanmaz.
 * Çalıştır: npx tsx --test tests/veri.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseCampaignEnd,
  campaignEndFromDay,
  splitFeatures,
  pruneFeaturesJson,
  campaignExpired,
  campaignEndOf,
  applyCampaignRules,
} from "../shared/campaign";
import {
  checkedAt,
  checkedLabel,
  verifiedDate,
  UNVERIFIED_TEXT,
  CHECK_EVERY_DAYS,
  STALE_AFTER_DAYS,
  CHECK_FREQUENCY_TEXT,
  STALE_LABEL_NOTE,
  daysAgoTr,
  isStale,
  freshnessInfo,
} from "../shared/freshness";
import { selectVerifyRows, verifyTables } from "../server/verifySelect";
import { DATA_UPDATES, isVerifyUpdate } from "../drizzle/data-updates";
import { SEED_PACKAGES, SEED_MOBILE } from "../drizzle/seed-data";
import { LANDINGS } from "../shared/landings";
import { FAQ } from "../shared/faq";
import { ABOUT_SECTIONS } from "../shared/about";

// ─── Kampanya bitişi: ayrıştırma ──────────────────────────────────────────────

test("kampanya bitişi: sitedeki üç kalıp okunur", () => {
  for (const [text, iso] of [
    ["Kampanya 31.12.2026'ya kadar", "2026-12-31T20:59:59.999Z"],
    ["Teklif 01.01.2027'ye kadar", "2027-01-01T20:59:59.999Z"],
    ["İlk 3 ay 749,90 ₺ (kampanya 31.10.2026'ya kadar)", "2026-10-31T20:59:59.999Z"],
  ] as const) {
    assert.equal(parseCampaignEnd(text)?.toISOString(), iso, text);
  }
});

test("kampanya bitişi: ek ve kesme işareti çeşitleri", () => {
  const iso = "2027-06-05T20:59:59.999Z";
  for (const text of [
    "05.06.2027'ye kadar",
    "5.6.2027’ye kadar", // kıvrık kesme
    "05.06.2027 ye kadar",
    "05.06.2027'e kadar",
    "05.06.2027'a kadar",
    "05.06.2027'YE KADAR",
  ]) {
    assert.equal(parseCampaignEnd(text)?.toISOString(), iso, text);
  }
});

test("kampanya bitişi: tarih yoksa ya da geçersizse null", () => {
  for (const text of [
    "",
    "Taahhütsüz",
    "12 ay sabit fiyat",
    "19.06–31.12.2026 arası geçerli", // "kadar" yok — kampanya cümlesi sayılmaz
    "31.02.2027'ye kadar", // takvimde yok
    "00.13.2027'ye kadar",
    "Liste fiyatı 949,90 ₺/ay",
  ]) {
    assert.equal(parseCampaignEnd(text), null, text);
  }
  assert.equal(parseCampaignEnd(null), null);
  assert.equal(parseCampaignEnd(undefined), null);
});

test("bitiş günü DAHİL: İstanbul gün sonuna kadar görünür, sonra gizlenir", () => {
  const f = ["Ücretsiz kurulum", "Kampanya 31.12.2026'ya kadar"];
  // 31.12.2026 23:59 İstanbul = 20:59 UTC → hâlâ geçerli
  assert.deepEqual(splitFeatures(f, new Date("2026-12-31T20:59:00Z")), { visible: f, expired: [] });
  // 01.01.2027 00:00 İstanbul = 31.12 21:00 UTC → bitti
  assert.deepEqual(splitFeatures(f, new Date("2026-12-31T21:00:00Z")), {
    visible: ["Ücretsiz kurulum"],
    expired: ["Kampanya 31.12.2026'ya kadar"],
  });
});

test("splitFeatures: sıra korunur, tarihsiz cümleye dokunulmaz", () => {
  const out = splitFeatures(
    ["Taahhütsüz", "Teklif 01.01.2027'ye kadar", "Modem dahil", "İlk 3 ay 749,90 ₺ (kampanya 31.10.2026'ya kadar)"],
    new Date("2026-12-04T09:00:00Z")
  );
  assert.deepEqual(out.visible, ["Taahhütsüz", "Teklif 01.01.2027'ye kadar", "Modem dahil"]);
  assert.deepEqual(out.expired, ["İlk 3 ay 749,90 ₺ (kampanya 31.10.2026'ya kadar)"]);
  assert.deepEqual(splitFeatures([], new Date()), { visible: [], expired: [] });
});

test("campaignEndFromDay: 'YYYY-MM-DD' → İstanbul gün sonu", () => {
  assert.equal(campaignEndFromDay("2026-12-31")?.toISOString(), "2026-12-31T20:59:59.999Z");
  assert.equal(campaignEndFromDay("2026-02-30"), null);
  assert.equal(campaignEndFromDay("31.12.2026"), null);
});

// ─── Kampanya: features JSON ve satır gizleme ─────────────────────────────────

test("pruneFeaturesJson: JSON dizi biçimi korunur, değişiklik yoksa girdi aynen döner", () => {
  const now = new Date("2027-01-02T00:00:00Z");
  const raw = JSON.stringify(["Ücretsiz kurulum", "Kampanya 31.12.2026'ya kadar"]);
  assert.equal(pruneFeaturesJson(raw, now), JSON.stringify(["Ücretsiz kurulum"]));

  const same = JSON.stringify(["Taahhütsüz", "Modem dahil"]);
  assert.equal(pruneFeaturesJson(same, now), same);
  assert.equal(pruneFeaturesJson(null, now), null);
  // JSON olmayan ya da dizi olmayan değer bozulmaz
  assert.equal(pruneFeaturesJson("düz metin 31.12.2026'ya kadar", now), "düz metin 31.12.2026'ya kadar");
  assert.equal(pruneFeaturesJson('{"a":1}', now), '{"a":1}');
});

test("satır yalnız campaign_ends_at AÇIKÇA dolu ve geçmişse gizlenir", () => {
  const now = new Date("2027-01-02T00:00:00Z");
  const metin = JSON.stringify(["Kampanya 31.12.2026'ya kadar", "Ücretsiz kurulum"]);
  const rows = [
    { id: 1, features: metin, campaignEndsAt: null }, // yalnız metin → satır kalır, cümle gider
    { id: 2, features: null, campaignEndsAt: new Date("2026-12-31T20:59:59.999Z") }, // açık + geçmiş → gizli
    { id: 3, features: metin, campaignEndsAt: "2027-06-30T20:59:59.999Z" }, // açık + gelecek → kalır
    { id: 4, features: JSON.stringify(["Taahhütsüz"]) }, // sütun hiç yok
  ];
  const out = applyCampaignRules(rows, now);
  assert.deepEqual(out.map((r) => r.id), [1, 3, 4]);
  assert.equal(out[0].features, JSON.stringify(["Ücretsiz kurulum"]));
  assert.equal(out[1].features, JSON.stringify(["Ücretsiz kurulum"]));
  // Değişmeyen satır AYNI nesnedir; girdi mutasyona uğramaz
  assert.equal(out[2], rows[3]);
  assert.equal(rows[0].features, metin);

  assert.equal(campaignExpired({ campaignEndsAt: null }, now), false);
  assert.equal(campaignExpired({ features: metin }, now), false, "metinden satır gizlenmez");
});

test("campaignEndOf: açık sütun önceliklidir, yoksa metindeki en erken gelecek tarih", () => {
  const now = new Date("2026-12-04T09:00:00Z");
  const features = JSON.stringify(["Teklif 01.01.2027'ye kadar", "Kampanya 31.12.2026'ya kadar", "Eski 31.10.2026'ya kadar"]);
  assert.equal(campaignEndOf({ features }, now)?.toISOString(), "2026-12-31T20:59:59.999Z");
  assert.equal(
    campaignEndOf({ features, campaignEndsAt: "2027-03-31T20:59:59.999Z" }, now)?.toISOString(),
    "2027-03-31T20:59:59.999Z"
  );
  assert.equal(campaignEndOf({ features: JSON.stringify(["Taahhütsüz"]) }, now), null);
  assert.equal(campaignEndOf({ features: "bozuk json" }, now), null);
});

test("başlangıç verisindeki kampanya cümleleri ayrıştırılabilir", () => {
  // "…kadar" diyen her özellik bir tarihe çözülmeli; çözülemeyen cümle sessizce
  // sonsuza dek yayında kalırdı.
  for (const row of [...SEED_PACKAGES, ...SEED_MOBILE]) {
    const list: string[] = row.features ? JSON.parse(row.features) : [];
    for (const f of list) {
      if (/\d{1,2}\.\d{1,2}\.\d{4}.{0,4}kadar/i.test(f)) {
        assert.ok(parseCampaignEnd(f), `${row.operatorSlug} / ${row.name}: "${f}"`);
      }
    }
  }
});

// ─── "Son kontrol" tarihi ─────────────────────────────────────────────────────

const d = (s: string) => new Date(s);

test("son kontrol = max(lastScrapedAt, lastVerifiedAt)", () => {
  const base = { createdAt: d("2026-09-01T00:00:00Z"), updatedAt: d("2026-12-01T00:00:00Z") };
  assert.equal(
    checkedAt({ ...base, lastScrapedAt: d("2026-11-01T00:00:00Z"), lastVerifiedAt: d("2026-11-20T09:00:00Z") })?.toISOString(),
    "2026-11-20T09:00:00.000Z"
  );
  assert.equal(
    checkedAt({ ...base, lastScrapedAt: d("2026-11-25T00:00:00Z"), lastVerifiedAt: d("2026-11-20T09:00:00Z") })?.toISOString(),
    "2026-11-25T00:00:00.000Z"
  );
  // Yalnız doğrulama var — dağıtım anı (updatedAt) GÖSTERİLMEZ
  assert.equal(
    checkedAt({ ...base, lastVerifiedAt: "2026-11-20T09:00:00.000Z" })?.toISOString(),
    "2026-11-20T09:00:00.000Z"
  );
});

test("ikisi de yoksa null: updatedAt 'son kontrol' sayılmaz (fiyat dışı düzenleme tarihi bugüne çekmez)", () => {
  // Fiyatı değiştirmeyen PUT (isFeatured, ad…) yalnız updatedAt'i ilerletir
  const edited = { createdAt: d("2026-09-01T00:00:00Z"), updatedAt: d("2026-10-01T00:00:00Z") };
  assert.equal(checkedAt(edited), null);
  assert.equal(checkedLabel(edited), UNVERIFIED_TEXT);
  // Doğrulanmış satırda sonradan yapılan düzenleme tarihi DEĞİŞTİRMEZ
  assert.equal(
    checkedAt({ ...edited, lastVerifiedAt: d("2026-09-20T09:00:00Z"), updatedAt: d("2026-12-04T10:00:00Z") })?.toISOString(),
    "2026-09-20T09:00:00.000Z"
  );
  const fresh = { createdAt: d("2026-09-01T00:00:00Z"), updatedAt: d("2026-09-01T00:00:00.500Z") };
  assert.equal(checkedAt(fresh), null);
  assert.equal(checkedLabel(fresh), UNVERIFIED_TEXT);
  assert.equal(checkedAt({ lastScrapedAt: null, lastVerifiedAt: null }), null);
});

test("etiket Türkiye gününü yazar (sunucu UTC olsa da)", () => {
  // 07.12.2026 00:30 İstanbul = 06.12 21:30 UTC
  const now = Date.parse("2026-12-07T10:00:00Z");
  assert.equal(checkedLabel({ lastVerifiedAt: d("2026-12-06T21:30:00Z") }, now), "Son kontrol: 07.12.2026");
  assert.equal(checkedLabel({ lastVerifiedAt: verifiedDate("2026-12-07") }, now), "Son kontrol: 07.12.2026");
});

test("gün farkı Türkiye TAKVİM gününe göre (24 saatlik dilim değil; gece yarısı sınırı)", () => {
  // 04.12 23:50 İstanbul (20:50 UTC) → 05.12 00:10 İstanbul (21:10 UTC): 20 dk sonra ama "1 gün önce"
  const then = Date.parse("2026-12-04T20:50:00Z");
  assert.equal(daysAgoTr(then, Date.parse("2026-12-04T20:59:59Z")), 0);
  assert.equal(daysAgoTr(then, Date.parse("2026-12-04T21:00:00Z")), 1);
  assert.equal(daysAgoTr(then, Date.parse("2026-12-04T21:10:00Z")), 1);
  // 05.12 00:10 İstanbul → aynı günün 23:59'u (20:59 UTC): ~24 saat ama 0 gün
  assert.equal(daysAgoTr(Date.parse("2026-12-04T21:10:00Z"), Date.parse("2026-12-05T20:59:00Z")), 0);
  // UTC gece yarısı sınır DEĞİLDİR (sunucu UTC çalışır): 02:59 → 03:01 İstanbul aynı gün
  assert.equal(daysAgoTr(Date.parse("2026-12-04T23:59:00Z"), Date.parse("2026-12-05T00:01:00Z")), 0);

  // Bayatlık eşiği takvim günüyle: 27.11 23:50 İst. kontrolü 05.12 00:10 İst.'de 8 gün önce → bayat
  // (24 saatlik dilimle 7 gün 20 dk = "7 gün", bayat sayılmazdı)
  const old = Date.parse("2026-11-27T20:50:00Z");
  const now = Date.parse("2026-12-04T21:10:00Z");
  assert.equal(Math.floor((now - old) / 864e5), STALE_AFTER_DAYS);
  assert.equal(daysAgoTr(old, now), STALE_AFTER_DAYS + 1);
  assert.equal(isStale(old, now), true);
  assert.equal(isStale(old, now - 20 * 60e3), false);
  assert.match(freshnessInfo([{ lastVerifiedAt: new Date(old) }], now)!.text, /27 Kasım 2026 tarihinde \(8 gün önce\)/);
  assert.doesNotMatch(freshnessInfo([{ lastVerifiedAt: new Date(old) }], now - 20 * 60e3)!.text, /gün önce/);
});

test("bayat 'Son kontrol' etiketi kısa uyarı taşır; taze ve doğrulanmamış etiket değişmez", () => {
  const now = Date.parse("2026-12-05T09:00:00Z");
  const row = (day: string) => ({ lastVerifiedAt: verifiedDate(day) });
  assert.equal(checkedLabel(row("2026-12-05"), now), "Son kontrol: 05.12.2026");
  // Tam eşikte (7 gün) henüz taze; 8. günde bayat
  assert.equal(checkedLabel(row("2026-11-28"), now), "Son kontrol: 28.11.2026");
  assert.equal(checkedLabel(row("2026-11-27"), now), "Son kontrol: 27.11.2026" + STALE_LABEL_NOTE);
  assert.equal(
    checkedLabel(row("2026-11-04"), now),
    "Son kontrol: 04.11.2026 — güncel fiyatı operatör sitesinden doğrulayın"
  );
  assert.equal(checkedLabel({}, now), UNVERIFIED_TEXT);
  // Etiket ile sayfa cümlesi aynı ölçüyle bayat der
  assert.equal(freshnessInfo([row("2026-11-27")], now)!.stale, true);
  assert.equal(freshnessInfo([row("2026-11-28")], now)!.stale, false);
});

test("doğrulama kaydı hangi satırları etkiler: tablo, operatör, exclude, yalnız aktif, tarih geri alınmaz", () => {
  assert.deepEqual(verifyTables("all"), ["packages", "mobile"]);
  assert.deepEqual(verifyTables("packages"), ["packages"]);
  assert.deepEqual(verifyTables("mobile"), ["mobile"]);

  const day = verifiedDate("2026-12-05")!;
  const rows = [
    { id: 1, operatorSlug: "turknet", name: "A", isActive: true, lastVerifiedAt: null },
    { id: 2, operatorSlug: "turknet", name: "B", isActive: false, lastVerifiedAt: null }, // pasif
    { id: 3, operatorSlug: "superonline", name: "C", isActive: true, lastVerifiedAt: verifiedDate("2026-12-01") },
    { id: 4, operatorSlug: "superonline", name: "D", isActive: true, lastVerifiedAt: verifiedDate("2026-12-08") }, // daha yeni
    { id: 5, operatorSlug: "superonline", name: "E", isActive: true, lastVerifiedAt: verifiedDate("2026-12-05") }, // aynı gün
    { id: 6, operatorSlug: "vodafone", name: "A", isActive: true, lastVerifiedAt: "2026-11-01T09:00:00.000Z" }, // metin tarih
  ];
  // Operatörsüz: tüm AKTİF satırlar kapsanır; pasif hiç sayılmaz; yeni/aynı tarih yazılmaz ama kapsamdadır
  assert.deepEqual(selectVerifyRows(rows, {}, day), { matched: 5, ids: [1, 3, 6] });
  // Yalnız o operatör
  assert.deepEqual(selectVerifyRows(rows, { operatorSlug: "superonline" }, day), { matched: 3, ids: [3] });
  // Yalnız pasif satırı olan / hiç satırı olmayan operatör → eşleşme yok (kayıt "atlandı" olur)
  assert.deepEqual(selectVerifyRows(rows.filter((r) => r.id === 2), { operatorSlug: "turknet" }, day), { matched: 0, ids: [] });
  assert.deepEqual(selectVerifyRows(rows, { operatorSlug: "yok" }, day), { matched: 0, ids: [] });
  // exclude operatör + ad ÇİFTİYLE eşleşir: turknet/A çıkar, aynı adlı vodafone/A kalır
  assert.deepEqual(
    selectVerifyRows(rows, { exclude: [{ operatorSlug: "turknet", name: "A" }, { operatorSlug: "superonline", name: "C" }] }, day),
    { matched: 3, ids: [6] }
  );
  // Eski tarihli kayıt hiçbir tarihi GERİ almaz
  assert.deepEqual(selectVerifyRows(rows.filter((r) => r.lastVerifiedAt), {}, verifiedDate("2026-10-01")!), { matched: 4, ids: [] });
  assert.deepEqual(selectVerifyRows([], {}, day), { matched: 0, ids: [] });
});

test("verifiedDate: 'YYYY-MM-DD' → İstanbul öğlesi; geçersiz → null", () => {
  assert.equal(verifiedDate("2026-12-07")?.toISOString(), "2026-12-07T09:00:00.000Z");
  assert.equal(verifiedDate("2026-02-31"), null);
  assert.equal(verifiedDate("07.12.2026"), null);
  assert.equal(verifiedDate(""), null);
});

// ─── Veri güncelleme kayıtları ────────────────────────────────────────────────

test("DATA_UPDATES: kimlikler tekil, tarihler geçerli, kayıt biçimi tutarlı", () => {
  const ids = new Set<string>();
  for (const u of DATA_UPDATES) {
    assert.ok(!ids.has(u.id), `yinelenen id: ${u.id}`);
    ids.add(u.id);
    assert.ok(u.source.trim().length > 0, `${u.id}: kaynak boş`);

    if (u.verifiedAt !== undefined) assert.ok(verifiedDate(u.verifiedAt), `${u.id}: verifiedAt geçersiz`);

    if (isVerifyUpdate(u)) {
      assert.ok(["packages", "mobile", "all"].includes(u.verify.table), u.id);
      assert.ok(!("set" in u) && !("match" in u), `${u.id}: doğrulama kaydı fiyat değiştiremez`);
    } else {
      assert.ok(Number.isFinite(u.expectPrice), u.id);
      const end = u.set.campaignEndsAt;
      if (typeof end === "string") assert.ok(campaignEndFromDay(end), `${u.id}: campaignEndsAt geçersiz`);
    }
  }
});

test("isVerifyUpdate doğrulama kaydını ayırır", () => {
  assert.equal(
    isVerifyUpdate({ id: "x", verify: { table: "all" }, verifiedAt: "2026-12-07", source: "s" }),
    true
  );
  assert.equal(
    isVerifyUpdate({
      id: "y", table: "packages", match: { operatorSlug: "turknet", name: "TurkNet 100 Mbps" },
      expectPrice: 950, set: { priceMonthly: 960 }, verifiedAt: "2026-12-07", source: "s",
    }),
    false
  );
});

// ─── Metinler veriden / tek sabitten ──────────────────────────────────────────

test("kontrol sıklığı tek sabitten gelir ve otomatik tarama vaat etmez", () => {
  assert.equal(CHECK_EVERY_DAYS, 3);
  assert.ok(STALE_AFTER_DAYS > CHECK_EVERY_DAYS);
  assert.ok(CHECK_FREQUENCY_TEXT.includes(`${CHECK_EVERY_DAYS} günde bir`));

  const sss = FAQ["/"].find((f) => f.q.includes("ne sıklıkla"))!;
  const about = ABOUT_SECTIONS.find((s) => s.key === "refresh")!;
  // Hedef olarak yazılır; hiç doğrulama yokken kartlarla çelişen kesin iddia yok
  assert.match(CHECK_FREQUENCY_TEXT, /hedeflenir/);
  assert.doesNotMatch(CHECK_FREQUENCY_TEXT, /Tüm paket|yeniden doğrulanır\.|son kontrol tarihi yazar/);
  assert.match(CHECK_FREQUENCY_TEXT, /son kontrol tarihi, fiyatı henüz doğrulanmamışsa bunun notu yazar\./);
  assert.ok(sss.a.startsWith(CHECK_FREQUENCY_TEXT));
  assert.equal(about.text, CHECK_FREQUENCY_TEXT);

  for (const text of [sss.a, about.text]) {
    assert.doesNotMatch(text, /12 saatte bir/);
    assert.doesNotMatch(text, /otomatik taran/i);
  }
});

test("en-ucuz sayfası metninde sabit paket sayısı yok", () => {
  const l = LANDINGS.find((x) => x.path === "/internet/en-ucuz")!;
  const text = [l.title, l.description, l.h1, ...l.intro].join(" ");
  assert.doesNotMatch(text, /İlk 10|10 paket|\b10\b/);
  assert.ok(l.title.length >= 20 && l.title.length <= 75, `başlık ${l.title.length} karakter`);
  assert.ok(l.description.length >= 50 && l.description.length <= 170);
});
