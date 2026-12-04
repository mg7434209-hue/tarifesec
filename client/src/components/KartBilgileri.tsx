import type { ComponentType } from "react";

/**
 * Kartın bilgi satırları + özellik listesi.
 *
 * Metinler shared/cards.ts'ten gelir (pkgCardFacts / mobileCardFacts /
 * cardFeatures) — sunucu (content.ts pkgRow / mobileRow) AYNI dizileri AYNI
 * sırayla basar. Buraya metin EKLENMEZ; yalnız görünüm.
 */
export default function KartBilgileri({
  facts,
  features = [],
  icon: Icon,
  grow = false,
}: {
  facts: string[];
  features?: string[];
  icon?: ComponentType<{ className?: string }>;
  /** Özellik listesi kalan yüksekliği doldursun (alt düğme hizası) */
  grow?: boolean;
}) {
  return (
    <>
      <ul data-kart-bilgi className="text-sm text-gray-600 mb-3 flex flex-wrap gap-x-3 gap-y-1">
        {facts.map((f, i) => (
          <li key={f} className="inline-flex items-center gap-1">
            {i === 0 && Icon ? <Icon className="w-3.5 h-3.5 text-[#0097a7]" /> : null}
            {f}
          </li>
        ))}
      </ul>
      {features.length > 0 && (
        <ul data-kart-ozellik className={`text-xs text-gray-500 space-y-1 mb-4 ${grow ? "flex-1" : ""}`}>
          {features.map((f) => (
            <li key={f}><span aria-hidden="true">✓ </span>{f}</li>
          ))}
        </ul>
      )}
    </>
  );
}
