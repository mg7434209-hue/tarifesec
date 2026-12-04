/**
 * Fiyatın GERÇEKTEN ne zaman kontrol edildiği — sunucu ve istemci aynı kural.
 *
 * - Doğrulama tarihi (3 günlük rutin → last_verified_at) ve otomatik tarama
 *   tarihi (last_scraped_at) varsa İKİSİNDEN YENİ OLANI.
 * - İkisi de yoksa: satır oluşturulduktan SONRA güncellenmişse (admin
 *   düzeltmesi ya da drizzle/data-updates.ts) güncelleme tarihi.
 * - Hiç dokunulmamış başlangıç verisi → null: "doğrulanmayı bekliyor".
 *   Kurulum tarihini "son kontrol" diye göstermek yanıltıcı olurdu.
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
  if (checked) return new Date(checked);
  const up = ms(r.updatedAt);
  const cr = ms(r.createdAt);
  // Ekleme ile aynı işlemde yazılan zaman damgaları milisaniye farkı taşıyabilir
  return up && up - cr > 60_000 ? new Date(up) : null;
}

export const UNVERIFIED_TEXT = "Fiyat henüz doğrulanmadı — başvuru öncesi operatör sitesinden kontrol edin";

export function checkedLabel(r: Row): string {
  const d = checkedAt(r);
  // Gün, sunucu (UTC) ve tarayıcıda aynı çıksın diye Türkiye saatine sabitlenir
  return d ? `Son kontrol: ${d.toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul" })}` : UNVERIFIED_TEXT;
}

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
