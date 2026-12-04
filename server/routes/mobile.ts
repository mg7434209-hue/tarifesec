import { Router } from "express";
import { db } from "../../drizzle/db";
import { mobileTariffs } from "../../drizzle/schema";
import { eq } from "drizzle-orm";
import { requireAdmin } from "../middleware/auth";
import { recordPrice, priceChangeFields } from "../priceHistory";
import { invalidateData, getMobile } from "../seo/data";
import { publicRow, sendDataError } from "./publicData";
import { sortMobile } from "../../shared/copy";

const router = Router();

// GET /api/mobile?operator=turkcell&isContract=true&sort=price_asc
// Veri SSR ile AYNI önbellekten gelir (server/seo/data.ts getMobile) — bkz.
// routes/packages.ts. Kesintide son iyi veri; o da yoksa 503 + Retry-After.
router.get("/", async (req, res) => {
  try {
    const { operator, isContract, sort } = req.query;

    let rows = await getMobile();
    if (operator) rows = rows.filter((t) => t.operatorSlug === operator);
    if (isContract !== undefined) rows = rows.filter((t) => Boolean(t.isContract) === (isContract === "true"));

    // Salt fiyat sırası (eşitlikte id); isFeatured öne alınmaz — SSR ile AYNI sıra
    const data = sortMobile(rows, typeof sort === "string" ? sort : "").map(publicRow);

    res.json({ data, total: data.length });
  } catch (err) {
    sendDataError(res, err, "Tarifeler yüklenemedi");
  }
});

// PUT /api/mobile/:id (admin)
router.put("/:id", requireAdmin, async (req, res) => {
  try {
    const ALLOWED = [
      "name","priceMonthly","pricePrePaid","gbLimit","minuteLimit",
      "features","isFeatured","affiliateUrl","isActive","sortOrder"
    ];
    const clean: any = Object.fromEntries(
      Object.entries(req.body ?? {}).filter(([k]) => ALLOWED.includes(k))
    );
    clean.updatedAt = new Date();
    // Fiyat değiştiyse rozet alanları (previousPrice / priceChanged / yön) admin
    // ucuyla AYNI kuralla yazılır (server/priceHistory.ts priceChangeFields);
    // fiyat aynıysa bu alanlara dokunulmaz ve geçmişe kayıt düşülmez.
    const [before] =
      clean.priceMonthly != null
        ? await db.select().from(mobileTariffs).where(eq(mobileTariffs.id, Number(req.params.id)))
        : [];
    const change = before ? priceChangeFields(before.priceMonthly, clean.priceMonthly) : null;
    // Fiyat gerçekten değiştiyse "Son kontrol" de ilerler; aksi hâlde dokunulmaz (shared/freshness.ts)
    if (change) Object.assign(clean, change, { lastVerifiedAt: new Date() });
    const result = await db
      .update(mobileTariffs)
      .set(clean)
      .where(eq(mobileTariffs.id, Number(req.params.id)))
      .returning();
    if (change && result[0]) {
      await recordPrice({
        table: "mobile",
        itemId: result[0].id,
        operatorSlug: result[0].operatorSlug,
        name: result[0].name,
        price: result[0].priceMonthly,
        previousPrice: change.previousPrice,
        source: "admin",
      });
    }
    // SSR önbelleği (liste + fiyat geçmişi) hemen yenilensin — istemciyle aynı fiyat
    invalidateData();
    // Değişen liste sayfalarını Bing/Yandex'e bildir (IndexNow) — yanıtı bekletmez, hata fırlatmaz
    void import("../seo/indexnow").then((m) => m.pingIndexNow(["/", "/mobil-tarifeler"])).catch(() => {});
    res.json(result[0]);
  } catch (err) {
    res.status(500).json({ error: "Güncellenemedi" });
  }
});

export default router;
