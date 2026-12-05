/**
 * Fiyatın GERÇEKTEN ne zaman kontrol edildiği — sunucu ve istemci aynı kural.
 *
 * - Doğrulama tarihi (last_verified_at) ve otomatik tarama tarihi
 *   (last_scraped_at) varsa İKİSİNDEN YENİ OLANI.
 * - İkisi de yoksa → null: "doğrulanmayı bekliyor".
 *
 * updatedAt KULLANILMAZ: ad/özellik/öne çıkarma gibi fiyatla ilgisiz bir
 * düzenleme (ya da aynı fiyatla PUT) "Son kontrol"ü bugüne çekerdi.
 * last_verified_at'i yazan yerler (hepsi GERÇEK doğrulama):
 *   - 3 günlük rutin: drizzle/data-updates.ts `verifiedAt` / `verify` kaydı
 *   - fiyatı DEĞİŞTİREN yazımlar: admin PUT uçları, data-updates fiyat kaydı
 *   - admin fiyat onayı (POST /api/admin/confirm-price)
 * Eski kuralla (updatedAt yedeği) tarih gösteren satırlar açılışta BİR KEZ
 * last_verified_at'e taşınır (server/bootstrap.ts → backfillCheckedAt).
 */

/** Fiyat doğrulama rutininin aralığı (gün) — metinler bu sabitten üretilir. */
export const CHECK_EVERY_DAYS = 3;

/**
 * Son doğrulama bu kadar günden eskiyse veri "bayat" sayılır (/api/health).
 * Bir tur kaçırılmış + bir günlük pay: 3 günlük rutinde 7 gün.
 */
export const STALE_AFTER_DAYS = CHECK_EVERY_DAYS * 2 + 1;

/**
 * "Fiyatlar ne sıklıkla güncelleniyor?" sorusunun TEK cümlesi (SSS, Hakkımızda,
 * llms.txt). Gerçek süreçle aynı olmalı: docs/fiyat-guncelleme.md. Otomatik
 * tarayıcı canlıda doğrulanmış bir kaynak değildir; burada vaat edilmez.
 *
 * HEDEF olarak yazılır, olmuş gibi değil: hiçbir fiyat doğrulanmamışken de
 * (kartlar "henüz doğrulanmadı" derken) doğru kalmalıdır. Kesin "tüm fiyatlar
 * doğrulanır / her paketin yanında tarih yazar" iddiası YAZILMAZ.
 */
export const CHECK_FREQUENCY_TEXT =
  `Paket ve tarife fiyatlarının ${CHECK_EVERY_DAYS} günde bir operatörlerin resmi sayfalarında yayınlanan güncel fiyatlarla karşılaştırılarak yeniden doğrulanması hedeflenir. ` +
  "Doğrulama elle ve yarı otomatik yapılır; anlık otomatik fiyat takibi değildir. " +
  "Her paketin yanında son kontrol tarihi, fiyatı henüz doğrulanmamışsa bunun notu yazar.";

type Row = {
  lastScrapedAt?: Date | string | null;
  lastVerifiedAt?: Date | string | null;
  updatedAt?: Date | string | null;
  createdAt?: Date | string | null;
};

const ms = (d: Date | string | null | undefined): number => {
  if (!d) return 0;
  const t = new Date(d).getTime();
  return Number.isFinite(t) ? t : 0;
};

export function checkedAt(r: Row): Date | null {
  const checked = Math.max(ms(r.lastScrapedAt), ms(r.lastVerifiedAt));
  return checked ? new Date(checked) : null;
}

/**
 * Türkiye TAKVİM günü sırası (Europe/Istanbul; Türkiye yıl boyu UTC+3 — bkz.
 * verifiedDate). Sabit kaydırmayla hesaplanır: sunucunun ve tarayıcının saat
 * diliminden bağımsızdır, iki tarafta aynı sonucu verir.
 */
const TR_OFFSET_MS = 3 * 36e5;
const trDay = (t: number): number => Math.floor((t + TR_OFFSET_MS) / 864e5);

/**
 * İki an arasındaki Türkiye takvim günü farkı ("N gün önce"). 24 saatlik dilim
 * DEĞİL: 4 Aralık 23:50'de yapılan kontrol 5 Aralık 00:10'da "1 gün önce"dir.
 */
export const daysAgoTr = (then: number, now: number = Date.now()): number => trDay(now) - trDay(then);

/** Kontrol tarihi bayat mı? (Türkiye takvim gününe göre STALE_AFTER_DAYS'ten eski) */
export const isStale = (then: number, now: number = Date.now()): boolean => daysAgoTr(then, now) > STALE_AFTER_DAYS;

/**
 * Doğrulanamayan fiyat ilkesi — TEK cümle (Hakkımızda, llms.txt). Gerçek
 * davranışla aynı olmalı: paket listeden ÇIKARILMAZ; son bilinen fiyatıyla ve
 * UNVERIFIED_TEXT notuyla gösterilir.
 */
export const UNVERIFIED_POLICY_TEXT =
  "Resmi kaynaklar çelişirse veya fiyat doğrulanamazsa tahmini rakam yazılmaz; paket son bilinen fiyatıyla ve 'fiyat henüz doğrulanmadı' notuyla gösterilir.";

export const UNVERIFIED_TEXT = "Fiyat henüz doğrulanmadı — başvuru öncesi operatör sitesinden kontrol edin";

/** Bayat "Son kontrol" etiketinin sonuna eklenen kısa uyarı */
export const STALE_LABEL_NOTE = " — güncel fiyatı operatör sitesinden doğrulayın";

/**
 * Kart / satır / detay / llms satırının kontrol etiketi — TEK KAYNAK.
 *  - doğrulanmamış → UNVERIFIED_TEXT
 *  - taze          → "Son kontrol: GG.AA.YYYY"
 *  - bayat         → aynı + STALE_LABEL_NOTE (eski tarih taze gibi okunmasın)
 */
export function checkedLabel(r: Row, now: number = Date.now()): string {
  const d = checkedAt(r);
  if (!d) return UNVERIFIED_TEXT;
  // Gün, sunucu (UTC) ve tarayıcıda aynı çıksın diye Türkiye saatine sabitlenir
  const label = `Son kontrol: ${d.toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul" })}`;
  return isStale(d.getTime(), now) ? label + STALE_LABEL_NOTE : label;
}

/**
 * Sayfanın tazelik cümlesi — TEK KAYNAK (SSR content.ts freshnessLine ve
 * fiyat/karşılaştırma sayfaları = istemci <Tazelik> / freshnessText).
 * `rows` sayfanın TAM listesidir (süzgeçten bağımsız).
 *
 * Kural: cümle listedeki EN ESKİ kontrol tarihini esas alır (en yenisini
 * değil — üç paketi doğrulanmış bir liste "hepsi kontrol edildi" diye
 * okunmasın). Hiç doğrulanmamış satır varsa sayısı açıkça yazılır. En eski
 * kontrol bayatsa ya da doğrulanmamış satır varsa `stale` (uyarı tonu).
 * Hiçbir satır doğrulanmamışsa null (liste sayfasında cümle basılmaz;
 * kartlar zaten söyler — tablolu sayfalar için bkz. freshnessText).
 */
export function freshnessInfo(rows: Row[], now: number = Date.now()): { text: string; stale: boolean } | null {
  const times = rows.map((r) => checkedAt(r)?.getTime() ?? 0).filter(Boolean);
  if (!times.length) return null;
  const oldest = Math.min(...times);
  const unverified = rows.length - times.length;
  const fmt = (t: number) =>
    new Date(t).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Istanbul" });
  const tarih = fmt(oldest);
  // Türkiye takvim gününe göre (24 saatlik dilim değil) — checkedLabel ile aynı ölçü
  const gun = daysAgoTr(oldest, now);
  const old = gun > STALE_AFTER_DAYS;
  const ago = old ? ` (${gun} gün önce)` : "";
  const who = unverified ? "Doğrulanan fiyatlar" : "Fiyatlar";
  const when =
    fmt(Math.max(...times)) === tarih
      ? `${who} son olarak ${tarih} tarihinde${ago} kontrol edildi.`
      : `${who} farklı tarihlerde kontrol edildi; en eski kontrol ${tarih} tarihinde${ago} yapıldı.`;
  const missing = unverified ? ` Listedeki ${rows.length} fiyattan ${unverified} tanesi henüz doğrulanmadı.` : "";
  const stale = old || unverified > 0;
  return {
    stale,
    text:
      when +
      missing +
      (stale
        ? " Başvuru öncesi güncel fiyatı operatörün resmi sayfasından doğrulayın."
        : " Kesin fiyat için operatörün resmi sayfasını ziyaret edin."),
  };
}

/** Hiçbir satır doğrulanmamışken tablolu sayfaların (fiyat özeti, karşılaştırma) cümlesi */
export const NONE_VERIFIED_TEXT =
  "Fiyatlar henüz doğrulanmadı; başvuru öncesi operatörün resmi sayfasından kontrol edin.";

/**
 * /ev-interneti-fiyatlari, /karsilastir/* ve llms: cümle HER ZAMAN vardır —
 * hiç doğrulama yoksa NONE_VERIFIED_TEXT (uyarı tonunda).
 */
export const freshnessState = (rows: Row[], now: number = Date.now()): { text: string; stale: boolean } =>
  freshnessInfo(rows, now) ?? { text: NONE_VERIFIED_TEXT, stale: true };

export const freshnessText = (rows: Row[], now: number = Date.now()): string => freshnessState(rows, now).text;

/**
 * "YYYY-MM-DD" doğrulama gününü zaman damgasına çevirir: o günün İstanbul
 * saatiyle 12:00'si (Türkiye yıl boyu UTC+3). Öğle seçilir ki tarih hangi
 * saat diliminde biçimlenirse biçimlensin aynı gün görünsün. Geçersizse null.
 */
export function verifiedDate(day: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day.trim());
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = new Date(Date.UTC(y, mo - 1, d, 9, 0, 0));
  // 2026-02-31 gibi taşan tarihleri reddet
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d ? t : null;
}
