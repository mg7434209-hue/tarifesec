import { useLocation } from "wouter";
import { AD_PLACEMENTS, type PartnerContext } from "@shared/partners";
import HouseAd from "@/components/HouseAd";

/**
 * İş ortağı / reklam alanı — geriye uyumluluk sarmalayıcısı.
 *
 * Dış API (context, placement, compact, only) eskisiyle AYNIDIR; içeride
 * HouseAd'e devreder ve HER ZAMAN TEK reklam gösterir (eskiden bağlama uyan
 * bütün ortaklar yan yana basılıyordu). Hangi sitenin çıkacağını
 * shared/partners.ts `pickHouseAd` belirler.
 *
 * Sayfa türü önce adresten çıkarılır (aynı `context="internet"` hem ev
 * interneti hem mobil sayfalarında kullanılıyor); adres tanınmazsa context'e
 * düşülür. Yeni kodda doğrudan <HouseAd pageType slot /> kullanın.
 */
const CONTEXT_PAGE: Record<PartnerContext, string> = {
  internet: "paket-liste",
  genel: "anasayfa",
  donusum: "paket-liste",
};

function pageTypeOf(path: string): string | null {
  if (path === "/") return "anasayfa";
  if (path === "/paket-karsilastir") return "paket-liste";
  if (path === "/mobil-tarifeler") return "mobil-liste";
  if (path.startsWith("/internet/") || path.startsWith("/mobil-tarifeler/")) return "landing";
  if (path === "/hiz-testi") return "hiz-testi";
  if (path === "/blog") return "blog";
  if (path.startsWith("/blog/")) return "blog-yazi";
  return null;
}

export default function PartnerCard({
  context = "genel",
  placement,
  compact,
  only,
}: {
  context?: PartnerContext;
  /** AD_PLACEMENTS anahtarı — reklam alanının adı (utm_content / ad_slot) */
  placement?: keyof typeof AD_PLACEMENTS;
  compact?: boolean;
  /** Yalnızca belirli ortağı göster */
  only?: string;
}) {
  const [path] = useLocation();
  const pageType = pageTypeOf(path) ?? CONTEXT_PAGE[context];
  const slot = placement ? AD_PLACEMENTS[placement].id : "kart";

  return (
    <HouseAd
      pageType={pageType}
      slot={slot}
      // Adres, anahtar kelime eşlemesi için ipucudur (ör. /internet/kablosuz)
      hints={{ text: path }}
      compact={compact}
      only={only}
    />
  );
}
