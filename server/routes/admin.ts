/**
 * Admin API — x-admin-secret başlığı ile korunur (server/middleware/auth.ts).
 * ADMIN_SECRET tanımlı değilse uçlar fail-closed çalışır (503).
 */
import { Router } from "express";
import { db } from "../../drizzle/db";
import { packages, mobileTariffs, scrapeLog, leads } from "../../drizzle/schema";
import { eq, desc } from "drizzle-orm";
import { requireAdmin } from "../middleware/auth";
import { schedulerStatus, triggerScrape } from "../scheduler";
import { checkedAt, STALE_AFTER_DAYS } from "../../shared/freshness";
import { SOURCES } from "../../scraper/sources";
import { healthReport, dataSummary } from "../health";
import { recordPrice, priceChangeFields } from "../priceHistory";
import { invalidateData } from "../seo/data";

const router = Router();

router.use(requireAdmin);

// ─── Fiyat değişiklikleri — onay bekleyenler ─────────────────────────────────
router.get("/price-changes", async (_req, res) => {
  try {
    const changedPackages = await db.select().from(packages)
      .where(eq(packages.priceChanged, true))
      .orderBy(desc(packages.updatedAt));

    const changedMobile = await db.select().from(mobileTariffs)
      .where(eq(mobileTariffs.priceChanged, true))
      .orderBy(desc(mobileTariffs.updatedAt));

    res.json({
      packages: changedPackages,
      mobile: changedMobile,
      total: changedPackages.length + changedMobile.length,
    });
  } catch (err) {
    res.status(500).json({ error: "Hata" });
  }
});

// ─── Fiyat değişikliğini onayla (kart normale döner) ─────────────────────────
router.post("/confirm-price/:table/:id", async (req, res) => {
  try {
    const { table, id } = req.params;
    // Bilinmeyen tablo adı sessizce "packages" sayılmaz (yanlış satır onaylanmasın)
    if (table !== "packages" && table !== "mobile") {
      return res.status(400).json({ error: 'Geçersiz tablo: "packages" ya da "mobile" olmalı' });
    }
    const rowId = Number(id);
    if (!Number.isInteger(rowId) || rowId <= 0) return res.status(400).json({ error: "Geçersiz id" });
    const tbl = table === "mobile" ? mobileTariffs : packages;

    const updated = await db.update(tbl).set({
      priceChanged: false,
      previousPrice: null,
      priceChangeDirection: "none",
      // Fiyat onayı gerçek bir doğrulamadır → "Son kontrol" (shared/freshness.ts)
      lastVerifiedAt: new Date(),
    }).where(eq(tbl.id, rowId)).returning({ id: tbl.id });
    if (!updated.length) return res.status(404).json({ error: "Kayıt bulunamadı" });

    // Rozet SSR ve API önbelleğinde 5 dk kalmasın
    invalidateData();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: "Hata" });
  }
});

// ─── Fiyatı elle güncelle (Turkcell/Vodafone için) ───────────────────────────
router.put("/package/:id", async (req, res) => {
  try {
    const ALLOWED = ["priceMonthly", "priceNoCommitment", "name", "features",
                     "isFeatured", "isActive", "affiliateUrl", "sortOrder"];
    const clean: any = Object.fromEntries(
      Object.entries(req.body ?? {}).filter(([k]) => ALLOWED.includes(k))
    );

    if (clean.priceMonthly) {
      const current = await db.select().from(packages)
        .where(eq(packages.id, Number(req.params.id)));
      // Ortak kural (server/priceHistory.ts) — PUT /api/... uçlarıyla AYNI
      if (current.length) Object.assign(clean, priceChangeFields(current[0].priceMonthly, clean.priceMonthly) ?? {});
    }

    clean.updatedAt = new Date();
    // "Son kontrol" yalnız fiyat GERÇEKTEN değiştiyse ilerler (shared/freshness.ts);
    // aynı fiyat ya da fiyat dışı düzenleme (isFeatured, ad…) tarihi bugüne çekmez.
    if (clean.priceChangeDirection) clean.lastVerifiedAt = new Date();
    const result = await db.update(packages).set(clean)
      .where(eq(packages.id, Number(req.params.id))).returning();
    // Fiyat gerçekten değiştiyse geçmişe yaz (previousPrice yukarıda dolduruldu)
    if (result[0] && clean.priceChangeDirection) {
      await recordPrice({
        table: "packages", itemId: result[0].id, operatorSlug: result[0].operatorSlug,
        name: result[0].name, price: result[0].priceMonthly,
        previousPrice: clean.previousPrice, source: "admin",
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

router.put("/mobile/:id", async (req, res) => {
  try {
    const ALLOWED = ["priceMonthly", "pricePrePaid", "name", "gbLimit",
                     "features", "isFeatured", "isActive", "sortOrder"];
    const clean: any = Object.fromEntries(
      Object.entries(req.body ?? {}).filter(([k]) => ALLOWED.includes(k))
    );

    if (clean.priceMonthly) {
      const current = await db.select().from(mobileTariffs)
        .where(eq(mobileTariffs.id, Number(req.params.id)));
      // Ortak kural (server/priceHistory.ts) — PUT /api/... uçlarıyla AYNI
      if (current.length) Object.assign(clean, priceChangeFields(current[0].priceMonthly, clean.priceMonthly) ?? {});
    }

    clean.updatedAt = new Date();
    // "Son kontrol" yalnız fiyat GERÇEKTEN değiştiyse ilerler (shared/freshness.ts);
    // aynı fiyat ya da fiyat dışı düzenleme (isFeatured, ad…) tarihi bugüne çekmez.
    if (clean.priceChangeDirection) clean.lastVerifiedAt = new Date();
    const result = await db.update(mobileTariffs).set(clean)
      .where(eq(mobileTariffs.id, Number(req.params.id))).returning();
    if (result[0] && clean.priceChangeDirection) {
      await recordPrice({
        table: "mobile", itemId: result[0].id, operatorSlug: result[0].operatorSlug,
        name: result[0].name, price: result[0].priceMonthly,
        previousPrice: clean.previousPrice, source: "admin",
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

// ─── Scrape log geçmişi ───────────────────────────────────────────────────────
router.get("/scrape-log", async (_req, res) => {
  try {
    const logs = await db.select().from(scrapeLog)
      .orderBy(desc(scrapeLog.createdAt))
      .limit(50);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: "Hata" });
  }
});

// ─── Scraper'ı manuel tetikle ─────────────────────────────────────────────────
router.post("/run-scraper", (_req, res) => {
  triggerScrape();
  res.json({ message: "Tarama başlatıldı — birkaç dakika sürebilir." });
});

// ─── Tarama durumu + veri tazeliği ────────────────────────────────────────────
router.get("/status", async (_req, res) => {
  try {
    const health = await healthReport();
    const all = await db.select().from(packages).where(eq(packages.isActive, true));
    // Son kontrol = tarama VEYA doğrulama (shared/freshness.ts checkedAt);
    // eşik STALE_AFTER_DAYS — /api/health/data ile aynı ölçüt.
    const staleMs = STALE_AFTER_DAYS * 24 * 60 * 60 * 1000;
    const now = Date.now();

    const stale = all.filter((p) => {
      const c = checkedAt(p);
      return !c || now - c.getTime() > staleMs;
    });

    res.json({
      scheduler: schedulerStatus(),
      staleAfterDays: STALE_AFTER_DAYS,
      staleAfterHours: STALE_AFTER_DAYS * 24,
      health,
      // Doğrulama rutini + tarayıcı tur özeti + atlanan veri güncellemeleri
      veri: await dataSummary(),
      counts: {
        total: all.length,
        stale: stale.length,
        pendingApproval: all.filter((p) => p.priceChanged).length,
      },
      sources: SOURCES.map((s) => ({
        operatorSlug: s.operatorSlug,
        label: s.label,
        mode: s.manual ? "manuel" : "otomatik",
      })),
      staleItems: stale.map((p) => ({
        id: p.id,
        operator: p.operator,
        name: p.name,
        priceMonthly: p.priceMonthly,
        lastScrapedAt: p.lastScrapedAt,
        lastCheckedAt: checkedAt(p),
      })),
    });
  } catch (err) {
    console.error("[admin] durum hatası:", (err as Error).message);
    res.status(500).json({ error: "Durum okunamadı" });
  }
});

// ─── Leadler ──────────────────────────────────────────────────────────────────
router.get("/leads", async (_req, res) => {
  try {
    const result = await db.select().from(leads).orderBy(desc(leads.createdAt));
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: "Hata" });
  }
});

// ─── Tüm paketler (admin view) ────────────────────────────────────────────────
router.get("/packages", async (_req, res) => {
  try {
    const all = await db.select().from(packages).orderBy(packages.operatorSlug, packages.sortOrder);
    res.json(all);
  } catch (err) {
    res.status(500).json({ error: "Hata" });
  }
});

router.get("/mobile", async (_req, res) => {
  try {
    const all = await db.select().from(mobileTariffs).orderBy(mobileTariffs.operatorSlug);
    res.json(all);
  } catch (err) {
    res.status(500).json({ error: "Hata" });
  }
});

export default router;
