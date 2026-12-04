/**
 * Taranacak kaynaklar — BİLDİRİMSEL yapılandırma.
 * Yeni operatör eklemek için koda değil, bu listeye satır eklenir.
 *
 * NOT: Turkcell ve Vodafone güçlü bot korumasına sahiptir; otomatik tarama
 * güvenilir çalışmaz. Bunlar `manual: true` ile işaretlenir ve admin
 * panelinden elle güncellenir (bkz. /admin).
 */
export type Source = {
  operatorSlug: string;
  label: string;
  /** HEPSİ gezilir; kayıtlar birleştirilir (çelişen hız atlanır — parse.ts mergeScraped). */
  urls: string[];
  /** true → otomatik taranmaz, admin panelinde "elle güncelle" olarak görünür */
  manual?: boolean;
};

export const SOURCES: Source[] = [
  {
    operatorSlug: "superonline",
    label: "Superonline",
    urls: [
      "https://www.superonline.net/ev-interneti/100-mbps",
      "https://www.superonline.net/ev-interneti/fiber-internet",
      "https://www.superonline.net/bireysel/internet/fiber-internet-paketleri",
      "https://www.superonline.net/fiber-internet",
    ],
  },
  {
    operatorSlug: "turknet",
    label: "TurkNet",
    urls: [
      // TurkNet'in alan adı turk.net'tir; eski turknet.net.tr yedekte kalır
      "https://www.turk.net/tarifelerimiz",
      "https://www.turk.net/gigafiber",
      "https://www.turknet.net.tr/internet-paketleri",
    ],
  },
  {
    operatorSlug: "turk-telekom",
    label: "Türk Telekom",
    urls: [
      // Resmi bireysel sayfalar — drizzle/seed-data.ts officialUrl ile AYNI
      // (eski www.turktelekom.com.tr/ev-interneti/… adresleri yanlıştı)
      "https://bireysel.turktelekom.com.tr/evde-internet/yeni-musteri-kampanyalari/onlineda-12-ay-avantaj-kampanyasi-100-mbps",
      "https://bireysel.turktelekom.com.tr/evde-internet/yeni-musteri-kampanyalari/onlineda-12-ay-avantaj-kampanyasi-500-mbps",
    ],
  },
  { operatorSlug: "turkcell", label: "Turkcell", urls: [], manual: true },
  { operatorSlug: "vodafone", label: "Vodafone", urls: [], manual: true },
];

export const USER_AGENT =
  "Mozilla/5.0 (compatible; TarifeSecBot/1.0; +https://www.tarifesec.net.tr/robots.txt)";

/** Tek bir isteğin azami süresi */
export const FETCH_TIMEOUT_MS = 20_000;
/** Aynı operatöre art arda isteklerin arasındaki bekleme (nazik tarama) */
export const FETCH_GAP_MS = 1_500;

/** Tur özeti — settings anahtarı (scraper/index.ts yazar, server/health.ts okur) */
export const ROUND_STATE_KEY = "scrape_round_state";
export type RoundState = {
  /** Art arda kaç turda HİÇBİR operatör başarıyla taranamadı */
  consecutiveFailures: number;
  lastRunAt: string;
  lastSuccessAt: string | null;
  lastError: string | null;
};
