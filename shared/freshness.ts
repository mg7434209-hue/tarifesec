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
 */
export const CHECK_FREQUENCY_TEXT =
  `Tüm paket ve tarife fiyatları ${CHECK_EVERY_DAYS} günde bir operatörlerin resmi sayfalarında yayınlanan güncel fiyatlarla karşılaştırılarak yeniden doğrulanır. ` +
  "Doğrulama elle ve yarı otomatik yapılır; anlık otomatik fiyat takibi değildir. Her paketin yanında son kontrol tarihi yazar.";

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

export const UNVERIFIED_TEXT = "Fiyat henüz doğrulanmadı — başvuru öncesi operatör sitesinden kontrol edin";

export function checkedLabel(r: Row): string {
  const d = checkedAt(r);
  // Gün, sunucu (UTC) ve tarayıcıda aynı çıksın diye Türkiye saatine sabitlenir
  return d ? `Son kontrol: ${d.toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul" })}` : UNVERIFIED_TEXT;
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
  const gun = Math.floor((now - oldest) / 864e5);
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

/** /ev-interneti-fiyatlari ve /karsilastir/*: freshnessInfo cümlesi; hiç doğrulama yoksa bunu söyler */
export const freshnessText = (rows: Row[], now: number = Date.now()): string =>
  freshnessInfo(rows, now)?.text ?? NONE_VERIFIED_TEXT;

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
