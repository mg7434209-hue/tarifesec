import { Router } from "express";
import { getPosts, getPostBySlug } from "../seo/data";
import { sendDataError } from "./publicData";

const router = Router();

// Yazılar SSR ile AYNI önbellekten okunur (server/seo/data.ts). Veritabanı
// kesintisinde son iyi veri döner; o da yoksa 503 + Retry-After — istemci
// bunu "yazı yok" (404) ile karıştırmaz.
router.get("/", async (_req, res) => {
  try {
    res.json(await getPosts());
  } catch (err) {
    sendDataError(res, err, "Hata");
  }
});

router.get("/:slug", async (req, res) => {
  try {
    const post = await getPostBySlug(req.params.slug);
    // SSR ile aynı kural (render.ts): yayınlanmamış yazı yoktur → 404
    if (!post || !post.isPublished) return res.status(404).json({ error: "Bulunamadı" });
    res.json(post);
  } catch (err) {
    sendDataError(res, err, "Hata");
  }
});

export default router;
