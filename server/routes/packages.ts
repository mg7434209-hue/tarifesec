import { Router } from "express";
import { db } from "../../drizzle/db";
import { packages } from "../../drizzle/schema";
import { eq } from "drizzle-orm";
import { requireAdmin } from "../middleware/auth";
import { recordPrice, priceChangeFields } from "../priceHistory";
import { invalidateData, getPackages } from "../seo/data";
import { publicRow, sendDataError } from "./publicData";
import { sortPackages } from "../../shared/copy";

const router = Router();

// GET /api/packages?operator=superonline&type=fiber&minSpeed=100&sort=price_asc
// Veri SSR ile AYNI önbellekten gelir (server/seo/data.ts getPackages): yalnız
// aktif satırlar, kampanya kuralları uygulanmış (shared/campaign.ts), fiyat
// artan + id sırasında. Veritabanı kesintisinde son iyi veri döner; o da yoksa
// 503 + Retry-After. affiliateUrl herkese açık yanıtta yer almaz.
router.get("/", async (req, res) => {
  try {
    const { operator, type, minSpeed, sort } = req.query;
    const min = Number(minSpeed);

    let rows = await getPackages();
    if (operator) rows = rows.filter((p) => p.operatorSlug === operator);
    if (type) rows = rows.filter((p) => p.type === type);
    if (minSpeed && Number.isFinite(min)) rows = rows.filter((p) => p.downloadSpeed >= min);

    // Sıra SALT seçilen ölçüte göredir (varsayılan fiyat artan), eşitlikte id.
    // isFeatured satırlar öne ALINMAZ: "sıralama ücret karşılığı değişmez".
    const data = sortPackages(rows, typeof sort === "string" ? sort : "").map(publicRow);

    res.json({ data, total: data.length });
  } catch (err) {
    sendDataError(res, err, "Paketler yüklenemedi");
  }
});

// GET /api/packages/:id
router.get("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(404).json({ error: "Bulunamadı" });
    // Liste ucuyla AYNI kaynak ve kural: pasif ya da açık kampanya bitişi
    // geçmiş satır yayında değildir → 404.
    const row = (await getPackages()).find((p) => p.id === id);
    if (!row) return res.status(404).json({ error: "Bulunamadı" });
    res.json(publicRow(row));
  } catch (err) {
    sendDataError(res, err, "Hata");
  }
});

// POST /api/packages (admin)
router.post("/", requireAdmin, async (req, res) => {
  try {
    const ALLOWED = [
      "operator","operatorSlug","type","name","downloadSpeed","uploadSpeed",
      "priceMonthly","priceNoCommitment","commitmentMonths","dataLimit",
      "modemIncluded","installationFee","features","isFeatured",
      "affiliateUrl","officialUrl","isActive","sortOrder"
    ];
    const clean: any = Object.fromEntries(
      Object.entries(req.body ?? {}).filter(([k]) => ALLOWED.includes(k))
    );
    if (!clean.operator || !clean.name || clean.priceMonthly == null) {
      return res.status(400).json({ error: "operator, name ve priceMonthly zorunlu" });
    }
    const result = await db.insert(packages).values(clean).returning();
    if (result[0]) {
      await recordPrice({
        table: "packages",
        itemId: result[0].id,
        operatorSlug: result[0].operatorSlug,
        name: result[0].name,
        price: result[0].priceMonthly,
        previousPrice: null,
        source: "admin",
      });
    }
    // SSR önbelleği (liste + fiyat geçmişi) hemen yenilensin — istemciyle aynı fiyat
    invalidateData();
    // Değişen liste sayfalarını Bing/Yandex'e bildir (IndexNow) — yanıtı bekletmez, hata fırlatmaz
    void import("../seo/indexnow").then((m) => m.pingIndexNow(["/", "/paket-karsilastir", "/ev-interneti-fiyatlari"])).catch(() => {});
    res.status(201).json(result[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Eklenemedi" });
  }
});

// PUT /api/packages/:id (admin)
router.put("/:id", requireAdmin, async (req, res) => {
  try {
    const ALLOWED = [
      "name","priceMonthly","priceNoCommitment","downloadSpeed","uploadSpeed",
      "commitmentMonths","features","isFeatured","affiliateUrl","isActive","sortOrder"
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
        ? await db.select().from(packages).where(eq(packages.id, Number(req.params.id)))
        : [];
    const change = before ? priceChangeFields(before.priceMonthly, clean.priceMonthly) : null;
    // Fiyat gerçekten değiştiyse "Son kontrol" de ilerler; aksi hâlde dokunulmaz (shared/freshness.ts)
    if (change) Object.assign(clean, change, { lastVerifiedAt: new Date() });
    const result = await db
      .update(packages)
      .set(clean)
      .where(eq(packages.id, Number(req.params.id)))
      .returning();
    if (change && result[0]) {
      await recordPrice({
        table: "packages",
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
    void import("../seo/indexnow").then((m) => m.pingIndexNow(["/", "/paket-karsilastir", "/ev-interneti-fiyatlari"])).catch(() => {});
    res.json(result[0]);
  } catch (err) {
    res.status(500).json({ error: "Güncellenemedi" });
  }
});

export default router;
