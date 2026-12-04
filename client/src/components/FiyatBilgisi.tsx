import { AlertTriangle, TrendingDown, TrendingUp } from "lucide-react";
import { priceChangeInfo } from "@shared/cards";
import { freshnessInfo } from "@shared/freshness";

/**
 * Liste sayfasının tazelik cümlesi. Metin shared/freshness.ts freshnessInfo'dan
 * (SSR content.ts freshnessLine ile AYNI); `rows` sayfanın TAM listesidir —
 * süzgeç değişince cümle değişmez. Hiç doğrulanmış satır yoksa çizilmez.
 */
export function Tazelik({ rows, className = "" }: { rows: any[]; className?: string }) {
  const f = freshnessInfo(rows);
  if (!f) return null;
  return (
    <p data-tazelik className={`text-xs ${f.stale ? "text-amber-700" : "text-gray-500"} ${className}`}>
      {f.stale && <AlertTriangle className="w-3 h-3 inline mr-1 -mt-0.5" aria-hidden="true" />}
      {f.text}
    </p>
  );
}

/**
 * Onaylanmamış fiyat değişimi: rozet · önceki fiyat · uyarı. Metin
 * shared/cards.ts priceChangeInfo'dan — SSR (content.ts priceChangeLine) AYNI
 * parçaları AYNI sırayla, kart başlığının hemen altında basar.
 */
export function FiyatDegisimi({ row }: { row: any }) {
  const c = priceChangeInfo(row);
  if (!c) return null;
  const up = c.direction === "up";
  const tone =
    c.direction === "up"
      ? "bg-red-50 text-red-700 border-red-200"
      : c.direction === "down"
      ? "bg-green-50 text-green-700 border-green-200"
      : "bg-amber-50 text-amber-800 border-amber-200";
  return (
    <p data-fiyat-degisimi className="text-xs text-gray-500 mb-2 flex flex-wrap items-center gap-x-2 gap-y-1">
      <strong className={`inline-flex items-center gap-1 font-semibold px-2 py-0.5 rounded-full border ${tone}`}>
        {c.direction && (up ? <TrendingUp className="w-3 h-3" aria-hidden="true" /> : <TrendingDown className="w-3 h-3" aria-hidden="true" />)}
        {c.badge}
      </strong>
      {c.previous && <span>{c.previous}</span>}
      <small className="text-xs">{c.note}</small>
    </p>
  );
}
