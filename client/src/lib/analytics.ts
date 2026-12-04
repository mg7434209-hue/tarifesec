/**
 * Ölçüm (GA4) ve çerez onayı — TEK YER.
 *
 * KURALLAR
 *  - `VITE_GA4_ID` BOŞSA: hiçbir betik, hiçbir ağ isteği, hiçbir çerez. Kimlik
 *    koda YAZILMAZ; yalnız build değişkeninden gelir.
 *  - Kimlik doluyken bile ziyaretçi ONAY VERMEDEN gtag.js yüklenmez ve olay
 *    kuyruğa alınmaz. Consent Mode varsayılanı "denied"dir.
 *  - Olaylara kişisel veri GİRMEZ: dış bağlantıda yalnız hedef ALAN ADI
 *    (yol ve sorgu dizesi yok), hız testinde yuvarlanmış sayılar (IP yok).
 *
 * VITE_* değişkenleri build anında gömülür; Railway'de değiştirince yeniden
 * derleme gerekir.
 */

const GA4_ID = (() => {
  const v = (import.meta.env.VITE_GA4_ID ?? "").trim();
  return /^G-[A-Z0-9]{4,}$/i.test(v) ? v : "";
})();

const ADSENSE_CLIENT = (() => {
  const v = (import.meta.env.VITE_ADSENSE_CLIENT ?? "").trim();
  return /^ca-pub-\d{6,}$/.test(v) ? v : "";
})();

/** Onay seçimi: "granted" | "denied" (yoksa henüz seçilmedi) */
const CONSENT_KEY = "tsec.consent";
const CONSENT_EVENT = "tsec:consent";

type Gtag = (...args: unknown[]) => void;
declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
  }
}

export const measurementEnabled = () => GA4_ID !== "";
export const adsEnabled = () => ADSENSE_CLIENT !== "";
export const adsenseClient = () => ADSENSE_CLIENT;
/** Ölçüm ya da reklam tanımlıysa gerçek onay (Kabul et / Reddet) gerekir. */
export const consentRequired = () => measurementEnabled() || adsEnabled();

export function consentChoice(): "granted" | "denied" | null {
  try {
    const v = localStorage.getItem(CONSENT_KEY);
    return v === "granted" || v === "denied" ? v : null;
  } catch {
    return null; // depolama kapalıysa onay yok sayılır
  }
}

export const hasConsent = () => consentRequired() && consentChoice() === "granted";

let gaLoaded = false;

// gtag.js `arguments` nesnesi bekler; dizi itilirse komutlar işlenmez.
function gtag(..._args: unknown[]) {
  window.dataLayer = window.dataLayer ?? [];
  // eslint-disable-next-line prefer-rest-params
  window.dataLayer.push(arguments);
}

function loadGa() {
  if (!GA4_ID || gaLoaded || typeof document === "undefined") return;
  gaLoaded = true;
  (window as unknown as Record<string, unknown>)[`ga-disable-${GA4_ID}`] = false;
  window.gtag = gtag;
  gtag("consent", "default", {
    analytics_storage: "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  gtag("consent", "update", { analytics_storage: "granted" });
  gtag("js", new Date());
  gtag("config", GA4_ID);
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA4_ID)}`;
  document.head.appendChild(s);
}

function clearGaCookies() {
  try {
    const host = location.hostname;
    const domains = ["", host, "." + host, "." + host.replace(/^www\./, "")];
    for (const c of document.cookie.split(";")) {
      const name = c.split("=")[0].trim();
      if (!/^_ga/.test(name)) continue;
      for (const d of domains) {
        document.cookie = `${name}=; Max-Age=0; path=/${d ? `; domain=${d}` : ""}`;
      }
    }
  } catch {
    /* yoksay */
  }
}

/** Ziyaretçinin seçimini kaydeder ve hemen uygular. */
export function setConsent(granted: boolean) {
  try {
    localStorage.setItem(CONSENT_KEY, granted ? "granted" : "denied");
  } catch {
    /* depolama kapalı: seçim yalnız bu sayfa için geçerli olmaz, onay yok sayılır */
  }
  if (granted) {
    loadGa();
  } else if (GA4_ID) {
    (window as unknown as Record<string, unknown>)[`ga-disable-${GA4_ID}`] = true;
    if (gaLoaded) gtag("consent", "update", { analytics_storage: "denied" });
    clearGaCookies();
  }
  try {
    window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: granted }));
  } catch {
    /* yoksay */
  }
}

/** Onay değişimini dinler (AdSlot gibi bileşenler için). Aboneliği kaldıran işlev döner. */
export function onConsentChange(cb: () => void): () => void {
  window.addEventListener(CONSENT_EVENT, cb);
  return () => window.removeEventListener(CONSENT_EVENT, cb);
}

/** Uygulama açılışında bir kez: daha önce onay verilmişse GA4'ü yükler. */
export function initAnalytics() {
  if (hasConsent()) loadGa();
}

/**
 * Olay gönderir. Kimlik yoksa ya da onay yoksa SESSİZCE hiçbir şey yapmaz.
 * Bilinen olaylar: outbound_click {link_domain, ad_slot, page_type} ·
 * tool_use {tool} · speedtest_complete {download_mbps, upload_mbps, ping_ms}
 */
export function track(event: string, params: Record<string, string | number | boolean> = {}) {
  if (!GA4_ID || !hasConsent()) return;
  loadGa();
  gtag("event", event, params);
}

/**
 * Belge düzeyinde TEK tıklama dinleyicisi: başka alan adına giden <a>
 * tıklamalarını `outbound_click` olarak yazar. Yalnız alan adı gönderilir.
 */
export function initOutboundTracking() {
  if (typeof document === "undefined") return;
  document.addEventListener(
    "click",
    (e) => {
      const el = e.target instanceof Element ? e.target.closest("a[href]") : null;
      if (!el) return;
      const a = el as HTMLAnchorElement;
      let url: URL;
      try {
        url = new URL(a.href, location.href);
      } catch {
        return;
      }
      if (!/^https?:$/.test(url.protocol) || url.hostname === location.hostname) return;
      track("outbound_click", {
        link_domain: url.hostname,
        ad_slot: a.dataset.adSlot ?? "",
        page_type: a.dataset.pageType ?? "",
      });
    },
    true
  );
}
