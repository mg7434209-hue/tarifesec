/**
 * Liste / açılış / ana sayfa KARTLARININ bilgi satırları — TEK KAYNAK.
 *
 * Sunucu (server/seo/content.ts pkgRow / mobileRow) ve istemci kartları
 * (client/src/components/KartBilgileri.tsx → PaketKarsilastirma, MobilTarifeler,
 * Landing, Home) AYNI fonksiyonun çıktısını AYNI sırayla basar; kartta bilgi
 * eklemek/çıkarmak ya da ifadeyi değiştirmek = yalnız bu dosya.
 *
 * Saf fonksiyonlardır; yalnız veride DOLU alanlardan satır üretir (değer uydurulmaz).
 */
import { speedTextLong } from "./format";
import { featuresOf, tl, typeLabel } from "./pages";

type PkgCard = {
  type?: string | null;
  downloadSpeed?: number | null;
  uploadSpeed?: number | null;
  priceMonthly: number;
  priceNoCommitment?: number | null;
  commitmentMonths?: number | null;
  dataLimit?: string | null;
  modemIncluded?: boolean | null;
};

type MobileCard = {
  gbLimit?: number | null;
  minuteLimit?: number | null;
  smsLimit?: number | null;
  isContract?: boolean | null;
};

/** Ev interneti kartı: tür · hız · yükleme · kota · taahhüt · taahhütsüz fiyat · modem */
export function pkgCardFacts(p: PkgCard): string[] {
  const nc = Number(p.priceNoCommitment ?? 0);
  const months = Number(p.commitmentMonths ?? 0);
  const up = Number(p.uploadSpeed ?? 0);
  return [
    p.type ? typeLabel(p.type) : "",
    speedTextLong(p.downloadSpeed),
    up > 0 ? `${up} Mbps yükleme` : "",
    p.dataLimit ?? "Limitsiz",
    months > 0 ? `${months} ay taahhüt` : "",
    nc > 0 ? `taahhütsüz ${tl(nc)}/ay${nc > p.priceMonthly ? ` (+${tl(nc - p.priceMonthly)})` : ""}` : "",
    p.modemIncluded ? "modem dahil" : "",
  ].filter(Boolean);
}

/** Mobil tarife kartı: internet · dakika · SMS · hat türü */
export function mobileCardFacts(t: MobileCard): string[] {
  return [
    t.gbLimit ? `${t.gbLimit} GB internet` : "Sınırsız internet",
    t.minuteLimit ? `${t.minuteLimit} dakika` : "sınırsız dakika",
    t.smsLimit ? `${t.smsLimit} SMS` : "",
    t.isContract ? "faturalı hat" : "faturasız hat",
  ].filter(Boolean);
}

/** Kartın özellik listesi (features sütunu; bozuk JSON → boş) */
export const cardFeatures = (row: { features?: string | null }): string[] => featuresOf(row.features);

type PriceChangeRow = {
  priceMonthly: number;
  previousPrice?: number | null;
  priceChanged?: boolean | null;
  priceChangeDirection?: string | null;
};

/** Fiyatı yeni değişmiş kartın altındaki uyarı (SSR = istemci) */
export const PRICE_CHANGE_NOTE = "Güncel fiyat için operatör sitesini ziyaret edin";

/**
 * Onaylanmamış fiyat değişimi (priceChanged) — paket ve mobil kartlarında,
 * tüm liste / açılış / ana sayfa kartlarında SSR ve istemci AYNI metni basar:
 * rozet ("Fiyat arttı" / "Fiyat düştü") · "önceki fiyat X ₺" · uyarı.
 * Değişim yoksa null. Yön alanı boşsa önceki fiyattan çıkarılır; o da yoksa
 * nötr "Fiyat değişti" yazılır (yön uydurulmaz).
 */
export function priceChangeInfo(
  row: PriceChangeRow
): { direction: "up" | "down" | null; badge: string; previous: string; note: string } | null {
  if (!row.priceChanged) return null;
  const prev = Number(row.previousPrice ?? 0);
  const direction =
    row.priceChangeDirection === "up" || row.priceChangeDirection === "down"
      ? row.priceChangeDirection
      : prev > 0 && prev !== row.priceMonthly
      ? row.priceMonthly > prev ? "up" : "down"
      : null;
  return {
    direction,
    badge: direction === "up" ? "Fiyat arttı" : direction === "down" ? "Fiyat düştü" : "Fiyat değişti",
    previous: prev > 0 ? `önceki fiyat ${tl(prev)}` : "",
    note: PRICE_CHANGE_NOTE,
  };
}

/** Aynı bilginin sıralı metin parçaları (SSR satırı ve testler) */
export const priceChangeParts = (row: PriceChangeRow): string[] => {
  const i = priceChangeInfo(row);
  return i ? [i.badge, i.previous, i.note].filter(Boolean) : [];
};
