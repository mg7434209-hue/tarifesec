/**
 * Herkese açık salt-okunur uçların (GET /api/packages, /api/mobile, /api/blog)
 * ortak yardımcıları.
 *
 * Bu uçlar veriyi SSR ile AYNI önbellekten okur (server/seo/data.ts): bot ile
 * kullanıcı aynı listeyi görür ve veritabanı kesintisinde SSR son iyi veriyle
 * 200 dönerken API 500 verip istemcinin sayfayı "0 sonuç"a çevirmesi önlenir.
 * Son iyi veri de yoksa 503 + Retry-After döner ("kayıt yok" değil, geçici hata).
 */
import type { Response } from "express";
import { DataUnavailable, RETRY_AFTER_SECONDS } from "../seo/data";

/** affiliateUrl herkese açık yanıtta yer almaz (yalnız yönetim uçlarında) */
export function publicRow<T extends object>(row: T): Omit<T, "affiliateUrl"> {
  const { affiliateUrl: _gizli, ...rest } = row as T & { affiliateUrl?: unknown };
  return rest as Omit<T, "affiliateUrl">;
}

/** Hata yanıtı: veri okunamadıysa 503 + Retry-After, diğer hatalarda 500 */
export function sendDataError(res: Response, err: unknown, message: string): void {
  if (err instanceof DataUnavailable) {
    res.setHeader("Retry-After", String(RETRY_AFTER_SECONDS));
    res.setHeader("Cache-Control", "no-store");
    res.status(503).json({ error: "Veriler şu an yüklenemiyor", retryAfter: RETRY_AFTER_SECONDS });
    return;
  }
  console.error(err);
  res.status(500).json({ error: message });
}
