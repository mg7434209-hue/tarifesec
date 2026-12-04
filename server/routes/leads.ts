/**
 * /api/leads — teklif talep formunun eski ucu.
 *
 * POST KAPALIDIR (410 Gone). Site ücretsiz bir karşılaştırma sitesidir; gelir
 * reklam ve yönlendirmeden gelir. "Size en uygun tarifeyi bulalım" formu
 * 01.10.2026'da arayüzden kaldırıldı, ama uç açık kaldığı için isteyen herkes
 * tabloya ad/telefon yazabiliyordu: toplanmaması gereken kişisel veri ve KVKK
 * metniyle çelişki. Telefon/başvuru toplama geri GETİRİLMEYECEK.
 *
 * Tablo (leads) ve admin okuma ucu duruyor: eski kayıtlar panelden
 * görülebilsin/silinebilsin diye.
 */
import { Router } from "express";
import { db } from "../../drizzle/db";
import { leads } from "../../drizzle/schema";
import { desc } from "drizzle-orm";
import { requireAdmin } from "../middleware/auth";

const router = Router();

// POST /api/leads — kapatıldı; gövde okunmaz, hiçbir şey kaydedilmez.
router.post("/", (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.status(410).json({ error: "Bu form kaldırıldı; site başvuru veya telefon numarası toplamaz." });
});

// GET /api/leads — KİŞİSEL VERİ (eski kayıtlar). Yalnızca admin.
router.get("/", requireAdmin, async (_req, res) => {
  try {
    const result = await db.select().from(leads).orderBy(desc(leads.createdAt));
    res.json(result);
  } catch {
    res.status(500).json({ error: "Hata" });
  }
});

export default router;
