/**
 * Kampanya bitişi — saf fonksiyonlar (sunucu ve istemci aynı kuralı kullanır).
 *
 * Kampanya bitişi iki yerde durur:
 *  1. `campaign_ends_at` sütunu — AÇIKÇA girilmiş bitiş (data-updates `set`).
 *  2. `features` içindeki serbest metin: "Kampanya 31.12.2026'ya kadar",
 *     "Teklif 01.01.2027'ye kadar", "… (kampanya 31.10.2026'ya kadar)".
 *
 * KURAL (okuma anında uygulanır, veritabanına YAZILMAZ):
 *  - Metinden okunan tarih geçmişse yalnız O CÜMLE gizlenir. Satır kalır:
 *    metindeki tarih bir yan avantaja (ör. "ilk 3 ay indirim") ait olabilir,
 *    satırın fiyatının geçersizleştiği anlamına gelmez.
 *  - `campaign_ends_at` AÇIKÇA doluysa ve geçmişse SATIR listelerden gizlenir:
 *    bu sütun "satırdaki fiyat kampanya fiyatıdır ve şu güne kadar geçerlidir"
 *    demektir; süresi dolmuş fiyatı göstermek yanlış fiyat yayınlamaktır.
 *    `isActive`'e dokunulmaz — rutin fiyatı doğrulayıp tarihi uzatınca ya da
 *    temizleyince satır kendiliğinden geri gelir.
 *
 * Bitiş günü DAHİLDİR: "31.12.2026'ya kadar" → 31.12.2026 23:59:59.999
 * (Europe/Istanbul; Türkiye yıl boyu UTC+3).
 */

/** İstanbul'da verilen günün son milisaniyesi; tarih geçersizse null. */
function istanbulEndOfDay(y: number, mo: number, d: number): Date | null {
  // Önce takvim geçerliliği (31.02 gibi taşan tarihler reddedilir)
  const probe = new Date(Date.UTC(y, mo - 1, d));
  if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== mo - 1 || probe.getUTCDate() !== d) return null;
  // 23:59:59.999 +03:00 = 20:59:59.999 UTC
  return new Date(Date.UTC(y, mo - 1, d, 20, 59, 59, 999));
}

// "31.12.2026'ya kadar" · "01.01.2027'ye kadar" · "5.6.2027 e kadar" (düz/kıvrık kesme ya da kesmesiz)
const END_RE = /(\d{1,2})\.(\d{1,2})\.(\d{4})\s*['’ʼ`´]?\s*(?:ye|ya|e|a)\s+kadar/i;

/** Metindeki "GG.AA.YYYY'ye kadar" bitişini (gün sonu, İstanbul) döndürür. */
export function parseCampaignEnd(text: string | null | undefined): Date | null {
  if (!text) return null;
  const m = END_RE.exec(text);
  if (!m) return null;
  return istanbulEndOfDay(Number(m[3]), Number(m[2]), Number(m[1]));
}

/** "YYYY-MM-DD" → o günün İstanbul gün sonu (data-updates `campaignEndsAt`). */
export function campaignEndFromDay(day: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day.trim());
  return m ? istanbulEndOfDay(Number(m[1]), Number(m[2]), Number(m[3])) : null;
}

/** Süresi geçmiş kampanya cümlelerini ayırır; sıra korunur. */
export function splitFeatures(
  features: string[],
  now: Date = new Date()
): { visible: string[]; expired: string[] } {
  const visible: string[] = [];
  const expired: string[] = [];
  for (const f of features) {
    const end = parseCampaignEnd(f);
    if (end && end.getTime() < now.getTime()) expired.push(f);
    else visible.push(f);
  }
  return { visible, expired };
}

/**
 * `features` sütunu (JSON dizi metni) → süresi geçmiş cümleler çıkarılmış
 * JSON dizi metni. Biçim korunur; değişiklik yoksa girdi AYNEN döner.
 * JSON değilse (elle girilmiş düz metin) dokunulmaz.
 */
export function pruneFeaturesJson(raw: string | null | undefined, now: Date = new Date()): string | null {
  if (raw == null) return null;
  let list: unknown;
  try {
    list = JSON.parse(raw);
  } catch {
    return raw;
  }
  if (!Array.isArray(list) || !list.every((x) => typeof x === "string")) return raw;
  const { visible, expired } = splitFeatures(list as string[], now);
  return expired.length ? JSON.stringify(visible) : raw;
}

type CampaignRow = { features?: string | null; campaignEndsAt?: Date | string | null };

/** `campaign_ends_at` AÇIKÇA dolu ve geçmiş mi? (metinden çıkarım YAPMAZ) */
export function campaignExpired(row: CampaignRow, now: Date = new Date()): boolean {
  if (!row.campaignEndsAt) return false;
  const t = new Date(row.campaignEndsAt).getTime();
  return Number.isFinite(t) && t < now.getTime();
}

/**
 * Satırın bilinen en yakın GELECEK kampanya bitişi: açık sütun önceliklidir,
 * yoksa features metinlerindeki en erken gelecek tarih. Yoksa null.
 */
export function campaignEndOf(row: CampaignRow, now: Date = new Date()): Date | null {
  if (row.campaignEndsAt) {
    const d = new Date(row.campaignEndsAt);
    return Number.isFinite(d.getTime()) && d.getTime() >= now.getTime() ? d : null;
  }
  let list: unknown = [];
  try {
    list = row.features ? JSON.parse(row.features) : [];
  } catch {
    return null;
  }
  if (!Array.isArray(list)) return null;
  let best: Date | null = null;
  for (const f of list) {
    const end = typeof f === "string" ? parseCampaignEnd(f) : null;
    if (end && end.getTime() >= now.getTime() && (!best || end < best)) best = end;
  }
  return best;
}

/**
 * Herkese açık listeler için: açık bitişi geçmiş satırları çıkarır, kalanların
 * features alanından süresi geçmiş kampanya cümlelerini siler. Girdi değişmez.
 */
export function applyCampaignRules<T extends CampaignRow>(rows: T[], now: Date = new Date()): T[] {
  const out: T[] = [];
  for (const r of rows) {
    if (campaignExpired(r, now)) continue;
    const pruned = pruneFeaturesJson(r.features, now);
    out.push(pruned === (r.features ?? null) ? r : { ...r, features: pruned });
  }
  return out;
}
