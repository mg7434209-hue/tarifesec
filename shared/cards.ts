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
