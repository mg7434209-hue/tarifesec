/**
 * Fiyat geçmişi — salt-okunur uçlar (istemcideki detay ve fiyat geçmişi
 * sayfaları için). Yalnız YAYINDAKİ (aktif) satırların geçmişi verilir;
 * veri, sunucu gövdesiyle AYNI kaynaktan (server/seo/pages/sources.ts,
 * 5 dk önbellekli) gelir — bot ile kullanıcı aynı tabloyu görür.
 *
 *   GET /api/history/live              → fiyat geçmişi sayfası yayında olan operatörler
 *   GET /api/history/operator/:slug    → operatörün olayları (yeniden eskiye)
 *   GET /api/history/:table/:id        → tek paket/tarife (eskiden yeniye); table = packages | mobile
 */
import { Router } from "express";
import { sources, itemHistory, operatorEvents, liveHistoryOperators } from "../seo/pages/sources";
import { isRealChange, type PriceEvent } from "../../shared/pages";
import { validOperatorSlug } from "../../shared/slug";
import { sendDataError } from "./publicData";

const router = Router();

const cacheable = (res: any) => res.setHeader("Cache-Control", "public, max-age=300");

router.get("/live", async (_req, res) => {
  try {
    const live = await liveHistoryOperators();
    cacheable(res);
    res.json({ data: live.map((o) => ({ slug: o.slug, name: o.name })) });
  } catch (err) {
    sendDataError(res, err, "Fiyat geçmişi okunamadı");
  }
});

router.get("/operator/:slug", async (req, res) => {
  try {
    const slug = String(req.params.slug);
    if (!validOperatorSlug(slug)) return res.status(404).json({ error: "Bulunamadı" });
    const data = await operatorEvents(slug);
    if (!data.length) return res.status(404).json({ error: "Bulunamadı" });
    cacheable(res);
    res.json({ data, total: data.length, live: data.some((e) => isRealChange(e as PriceEvent)) });
  } catch (err) {
    sendDataError(res, err, "Fiyat geçmişi okunamadı");
  }
});

router.get("/:table/:id", async (req, res) => {
  try {
    const table = req.params.table;
    const id = Number(req.params.id);
    if ((table !== "packages" && table !== "mobile") || !Number.isInteger(id) || id <= 0) {
      return res.status(404).json({ error: "Bulunamadı" });
    }
    const rows: { id: number }[] = table === "packages" ? await sources.packages() : await sources.mobile();
    if (!rows.some((r) => r.id === id)) return res.status(404).json({ error: "Bulunamadı" });
    const data = await itemHistory(table, id);
    cacheable(res);
    res.json({ data, total: data.length });
  } catch (err) {
    sendDataError(res, err, "Fiyat geçmişi okunamadı");
  }
});

export default router;
