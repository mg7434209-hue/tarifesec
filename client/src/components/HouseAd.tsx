import { ExternalLink } from "lucide-react";
import { pickHouseAd, withUtm, byId, PARTNER_REL } from "@shared/partners";

/**
 * Kendi sitelerimize giden TEK reklam kartı.
 *
 *  - Hangi sitenin gösterileceğini shared/partners.ts `pickHouseAd` seçer
 *    (deterministik; sunucu çıktısıyla aynı sonuç).
 *  - Görünür "Reklam" etiketi + rel="sponsored": kendi sitemiz de olsa ticari
 *    tanıtımdır.
 *  - Yükseklik rezervlidir; kart eşzamanlı çizilir, sayfa zıplamaz (CLS yok).
 *  - `data-outbound` / `data-ad-slot` / `data-page-type`: main.tsx'teki tek
 *    tıklama dinleyicisi `outbound_click` olayına bunları yazar.
 */
export default function HouseAd({
  pageType,
  slot,
  hints,
  compact,
  only,
}: {
  pageType: string;
  slot: string;
  hints?: { text?: string };
  /** Tanıtım cümlesini gizler (dar alanlar) */
  compact?: boolean;
  /** Seçimi atla, belirli ortağı göster (PartnerCard geriye uyumluluğu) */
  only?: string;
}) {
  const forced = only ? byId(only) : undefined;
  const ad = only
    ? forced && {
        id: forced.id,
        name: forced.name,
        tagline: forced.description,
        cta: forced.cta,
        href: withUtm(forced.url, pageType, slot),
      }
    : pickHouseAd(pageType, slot, hints);
  if (!ad) return null;
  const color = byId(ad.id)?.color ?? "#0097a7";

  return (
    <aside aria-label="Reklam" className={compact ? "min-h-[76px]" : "min-h-[124px]"}>
      <a
        href={ad.href}
        target="_blank"
        rel={PARTNER_REL}
        data-outbound={ad.id}
        data-ad-slot={slot}
        data-page-type={pageType}
        className="group block bg-white border border-gray-200 rounded-2xl p-5 hover:shadow-md hover:border-gray-300 transition-all h-full"
      >
        <div className="flex items-start gap-3">
          <span
            className="w-10 h-10 rounded-xl flex-shrink-0 flex items-center justify-center text-white font-bold"
            style={{ backgroundColor: color }}
            aria-hidden="true"
          >
            {ad.name[0].toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 mb-1">
              <h3 className="font-semibold text-gray-900 truncate">{ad.name}</h3>
              <span className="text-[10px] uppercase tracking-wide text-gray-500 border border-gray-200 rounded px-1 py-0.5 flex-shrink-0">
                Reklam
              </span>
            </div>
            {!compact && <p className="text-sm text-gray-500 mb-3">{ad.tagline}</p>}
            <span
              className="text-sm font-semibold inline-flex items-center gap-1 group-hover:gap-2 transition-all"
              style={{ color }}
            >
              {ad.cta} <ExternalLink className="w-3.5 h-3.5" />
            </span>
          </div>
        </div>
      </a>
    </aside>
  );
}
