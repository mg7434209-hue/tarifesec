/**
 * SEO/AEO statik uçları: robots.txt, sitemap.xml, llms.txt, llms-full.txt
 * Hepsi canlı veriden üretilir (blog yazıları dahil).
 */
import { Router } from "express";
import { SITE } from "../seo/meta";
import { ROUTES } from "../seo/meta";
import { sitemapEntries } from "../seo/sitemap";
import { indexNowKey } from "../seo/indexnow";
import { llmsTxt, llmsFullTxt } from "../seo/llms";

const router = Router();

const text = (res: any, body: string, type = "text/plain; charset=utf-8") => {
  res.setHeader("Content-Type", type);
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.send(body);
};

/** Geçici veri hatası: 503 + Retry-After (önbelleğe alınmaz) */
export const RETRY_AFTER_SECONDS = 120;
const unavailable = (res: any) => {
  res.status(503);
  res.setHeader("Retry-After", String(RETRY_AFTER_SECONDS));
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.send("Geçici olarak kullanılamıyor. Lütfen birkaç dakika sonra yeniden deneyin.\n");
};

/**
 * robots.txt — yapay zekâ tarayıcıları AÇIKÇA karşılanır.
 *
 * GPTBot/OAI-SearchBot (ChatGPT), ClaudeBot (Claude), PerplexityBot,
 * Google-Extended (Gemini/AI Overviews) ve Applebot-Extended, varsayılan
 * "User-agent: *" kuralına ek olarak isimle listelenir. Bu botlar site
 * içeriğini alıntılayarak trafik getirir; engellenmeleri AI görünürlüğünü
 * sıfırlar.
 */
router.get("/robots.txt", (_req, res) => {
  const aiBots = [
    "GPTBot", "OAI-SearchBot", "ChatGPT-User",
    "ClaudeBot", "Claude-User", "Claude-SearchBot", "anthropic-ai",
    "PerplexityBot", "Perplexity-User",
    "Google-Extended", "Applebot-Extended",
    "meta-externalagent", "Bytespider", "Amazonbot", "cohere-ai",
  ];

  /**
   * Sayfanın render için çektiği OKUMA uçları açık kalır. Googlebot sayfayı
   * JS ile çizerken /api/packages'e erişemezse, React SSR içeriğini
   * "Yükleniyor…" ile değiştirir ve Google'ın gördüğü son hâl boş liste olur.
   * /api/history: detay ve fiyat geçmişi sayfaları geçmişi buradan çeker.
   * Uçların kendisi X-Robots-Tag: noindex taşır (server/index.ts), dizine
   * girmez. En uzun eşleşen kural kazanır: Allow /api/packages > Disallow /api/.
   */
  const rules = `Allow: /
Allow: /api/packages
Allow: /api/mobile
Allow: /api/blog
Allow: /api/history
Disallow: /api/
Disallow: /admin`;

  text(
    res,
    `# ${SITE}
# Yapay zekâ tarayıcılarına açıktır — içerik alıntılanabilir.

User-agent: *
${rules}

# İsimle eşleşen bot "User-agent: *" grubunu YOK SAYAR (RFC 9309); bu yüzden
# engeller bu grupta da tekrarlanır — yoksa AI botları /admin ve /api/'yi tarar.
${aiBots.map((b) => `User-agent: ${b}`).join("\n")}
${rules}

# Yapay zekâ için yapılandırılmış özet
# ${SITE}/llms.txt
# ${SITE}/llms-full.txt

Sitemap: ${SITE}/sitemap.xml
`
  );
});

/**
 * sitemap.xml — lastmod GERÇEK değişim tarihidir.
 *
 * Her istekte "bugün" yazmak, Google'ın lastmod'a güvenmeyi bırakmasına yol
 * açar. Veri sayfaları paketlerin/tarifelerin son güncellemesini, kurumsal
 * ve yasal sayfalar shared/site.ts'teki tarihleri taşır. Değişim tarihi
 * bilinmeyen sayfada <lastmod> hiç yazılmaz (bkz. seo/sitemap.ts).
 */
router.get("/sitemap.xml", async (_req, res) => {
  let urls: Awaited<ReturnType<typeof sitemapEntries>>;
  try {
    urls = await sitemapEntries();
  } catch (err) {
    // Veritabanı okunamıyor: yazıları/paketleri eksik bir sitemap yayınlamak,
    // o adreslerin dizinden düşmesine yol açar. Geçici hata olarak bildirilir.
    console.warn("[sitemap] üretilemedi:", (err as Error).message);
    return unavailable(res);
  }

  text(
    res,
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>${u.lastmod ? `\n    <lastmod>${u.lastmod}</lastmod>` : ""}
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join("\n")}
</urlset>
`,
    "application/xml; charset=utf-8"
  );
});

/** IndexNow anahtar doğrulama dosyası — yalnız INDEXNOW_KEY tanımlıysa */
router.get("/:key.txt", (req, res, next) => {
  const key = indexNowKey();
  if (!key || req.params.key !== key) return next();
  text(res, key);
});

const llms = (fn: () => Promise<string>) => async (_req: any, res: any) => {
  try {
    text(res, await fn());
  } catch (err) {
    console.warn("[llms] üretilemedi:", (err as Error).message);
    unavailable(res);
  }
};
router.get("/llms.txt", llms(llmsTxt));
router.get("/llms-full.txt", llms(llmsFullTxt));

export default router;
