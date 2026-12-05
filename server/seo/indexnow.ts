/**
 * IndexNow — Bing, Yandex, Seznam, Naver'e "bu sayfalar değişti" bildirimi.
 *
 * Bing dizini ChatGPT ve Copilot aramasını da besler; fiyat güncellemesi veya
 * yeni rehber yazısı haftalar yerine dakikalar içinde taranır. Google IndexNow
 * kullanmaz (onun için sitemap.xml + Search Console).
 *
 * Kurulum: Railway → Variables → INDEXNOW_KEY = 8–128 karakter harf/rakam
 * (ör. `openssl rand -hex 16`). Anahtar dosyası /<anahtar>.txt adresinde
 * otomatik yayımlanır. Anahtar tanımlı değilse hiçbir şey gönderilmez.
 *
 * Bildirim yalnız KANONİK alan adından gönderilir; *.up.railway.app veya yerel
 * ortamdan gönderilen bildirim, anahtar dosyası orada doğrulanamayacağı için
 * IndexNow tarafından reddedilir (ve bir süre önbelleğe alınır).
 *
 * KULLANIM (içerik değiştiren her yerden çağrılabilir; hata fırlatmaz):
 *
 *   import { pingIndexNow } from "../seo/indexnow";
 *   void pingIndexNow(["/blog/yeni-yazi", "/blog"]);   // yol ya da mutlak adres
 *   void pingIndexNow();                                // sitemap'in tamamı
 *
 * HIZ SINIRI: 10 dakikada en çok 1 bildirim (bellekte, süreç başına). Sınıra
 * takılan çağrının adresleri KAYBOLMAZ: biriktirilir ve pencere dolunca tek
 * bildirimde gönderilir (sonuçta `queued` döner).
 */
import { SITE } from "./meta";

export const indexNowKey = (): string | null => {
  const k = (process.env.INDEXNOW_KEY ?? "").trim();
  return /^[A-Za-z0-9-]{8,128}$/.test(k) ? k : null;
};

export type IndexNowResult = {
  sent: number;
  status: number | null;
  error?: string;
  /** Hız sınırı nedeniyle sıraya alınan adres sayısı */
  queued?: number;
};

export const INDEXNOW_MIN_INTERVAL_MS = 10 * 60 * 1000;

let lastPingAt = 0;
const pending = new Set<string>();
let flushTimer: ReturnType<typeof setTimeout> | null = null;

/** Yol ("/blog/x") ya da mutlak adres → kanonik mutlak adres; yabancı alan adı elenir */
function normalize(list: string[]): string[] {
  const out = new Set<string>();
  for (const raw of list) {
    if (typeof raw !== "string" || !raw) continue;
    const u = raw.startsWith("/") ? `${SITE}${raw}` : raw;
    if (u === SITE || u.startsWith(`${SITE}/`)) out.add(u);
  }
  return [...out];
}

async function send(list: string[], key: string): Promise<IndexNowResult> {
  try {
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: new URL(SITE).host, key, keyLocation: `${SITE}/${key}.txt`, urlList: list }),
      signal: AbortSignal.timeout(15_000),
    });
    // 200 = kabul, 202 = alındı (anahtar doğrulaması sürüyor)
    console.log(`[indexnow] ${list.length} adres bildirildi — HTTP ${res.status}`);
    return { sent: list.length, status: res.status };
  } catch (err) {
    console.warn("[indexnow] bildirim gönderilemedi:", (err as Error).message);
    return { sent: 0, status: null, error: (err as Error).message };
  }
}

/**
 * @param paths Değişen sayfalar (yol ya da mutlak adres). Verilmezse sitemap'teki
 *              bütün adresler bildirilir.
 */
export async function pingIndexNow(paths?: string[]): Promise<IndexNowResult> {
  const key = indexNowKey();
  if (!key) return { sent: 0, status: null, error: "INDEXNOW_KEY tanımlı değil" };
  if (process.env.NODE_ENV === "development") return { sent: 0, status: null, error: "geliştirme ortamı" };

  let urls = paths;
  if (!urls) {
    // Dinamik import: sitemap → data → db zinciri yalnız gerektiğinde yüklenir
    const { sitemapEntries } = await import("./sitemap");
    urls = (await sitemapEntries()).map((e) => e.loc);
  }
  for (const u of normalize(urls)) pending.add(u);
  if (!pending.size) return { sent: 0, status: null };

  const wait = lastPingAt + INDEXNOW_MIN_INTERVAL_MS - Date.now();
  if (wait > 0) {
    if (!flushTimer) {
      flushTimer = setTimeout(() => {
        flushTimer = null;
        void pingIndexNow([]);
      }, wait + 1000);
      flushTimer.unref?.();
    }
    return { sent: 0, status: null, queued: pending.size };
  }

  const list = [...pending].slice(0, 10_000);
  pending.clear();
  lastPingAt = Date.now();
  return send(list, key);
}

/** Yalnız testler için: hız sınırı durumunu sıfırlar */
export function __resetIndexNowForTests(): void {
  lastPingAt = 0;
  pending.clear();
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = null;
}
