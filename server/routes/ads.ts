/**
 * GET /ads.txt — reklam ağlarının yetkili satıcı dosyası.
 *
 * İçerik `ADS_TXT` ortam değişkeninden gelir (Railway Variables); koda yayıncı
 * kimliği YAZILMAZ. Değişken boşsa 404 döner (dosya yokmuş gibi).
 * Birden çok satır için değişkende gerçek satır sonu ya da "\n" kullanılabilir:
 *   ADS_TXT=google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0
 * (XXXX yer tutucudur; AdSense panelindeki satır aynen yapıştırılır.)
 *
 * server/config.ts'e dokunulmadığı için process.env doğrudan okunur.
 */
import { Router } from "express";

const router = Router();

router.get("/ads.txt", (_req, res) => {
  const body = (process.env.ADS_TXT ?? "").replace(/\\n/g, "\n").trim();
  if (!body) {
    res.status(404).type("text/plain; charset=utf-8").send("Not found\n");
    return;
  }
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.type("text/plain; charset=utf-8").send(body + "\n");
});

export default router;
