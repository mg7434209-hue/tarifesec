import { Router } from "express";
import { db } from "../../drizzle/db";
import { mobileTariffs } from "../../drizzle/schema";
import { eq, and, asc, desc } from "drizzle-orm";
import { requireAdmin } from "../middleware/auth";
import { applyCampaignRules } from "../../shared/campaign";
import { recordPrice } from "../priceHistory";
import { invalidateData } from "../seo/data";

const router = Router();

// GET /api/mobile?operator=turkcell&isContract=true&sort=price_asc
router.get("/", async (req, res) => {
  try {
    const { operator, isContract, sort } = req.query;

    const conditions = [eq(mobileTariffs.isActive, true)];
    if (operator) conditions.push(eq(mobileTariffs.operatorSlug, operator as string));
    if (isContract !== undefined)
      conditions.push(eq(mobileTariffs.isContract, isContract === "true"));

    const orderBy =
      sort === "price_desc"
        ? desc(mobileTariffs.priceMonthly)
        : asc(mobileTariffs.priceMonthly);

    const result = await db
      .select()
      .from(mobileTariffs)
      .where(and(...conditions))
      // Salt fiyat sırası (eşitlikte id); isFeatured öne alınmaz — SSR ile AYNI sıra
      .orderBy(orderBy, asc(mobileTariffs.id));

    // Okuma anında kampanya kuralları — bkz. shared/campaign.ts
    const data = applyCampaignRules(result);

    res.json({ data, total: data.length });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Tarifeler yüklenemedi" });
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
    // Fiyat geçmişi için güncelleme öncesi fiyat
    const [before] =
      clean.priceMonthly != null
        ? await db.select().from(mobileTariffs).where(eq(mobileTariffs.id, Number(req.params.id)))
        : [];
    const result = await db
      .update(mobileTariffs)
      .set(clean)
      .where(eq(mobileTariffs.id, Number(req.params.id)))
      .returning();
    if (before && result[0] && result[0].priceMonthly !== before.priceMonthly) {
      await recordPrice({
        table: "mobile",
        itemId: result[0].id,
        operatorSlug: result[0].operatorSlug,
        name: result[0].name,
        price: result[0].priceMonthly,
        previousPrice: before.priceMonthly,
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
