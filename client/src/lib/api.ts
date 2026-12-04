import type { PriceEvent } from "@shared/pages";

const BASE = "/api";

/** Sayaç API'si yoksa istemcinin göstereceği asgari değer. */
export const VISITOR_MIN = 1000;

async function getJson(url: string, errMsg: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(errMsg);
  return res.json();
}

export async function fetchPackages(params?: {
  operator?: string;
  type?: string;
  minSpeed?: number;
  sort?: string;
}) {
  const qs = new URLSearchParams();
  if (params?.operator) qs.set("operator", params.operator);
  if (params?.type) qs.set("type", params.type);
  if (params?.minSpeed) qs.set("minSpeed", String(params.minSpeed));
  if (params?.sort) qs.set("sort", params.sort);
  return getJson(`${BASE}/packages?${qs}`, "Paketler yüklenemedi");
}

export async function fetchMobile(params?: {
  operator?: string;
  isContract?: boolean;
  sort?: string;
}) {
  const qs = new URLSearchParams();
  if (params?.operator) qs.set("operator", params.operator);
  if (params?.isContract !== undefined) qs.set("isContract", String(params.isContract));
  if (params?.sort) qs.set("sort", params.sort);
  return getJson(`${BASE}/mobile?${qs}`, "Tarifeler yüklenemedi");
}

/** Ziyaretçi sayacı — gün içinde bir kez sayılır, toplam 1000'den başlar. */
export type VisitorStats = { total: number; today: number; online: number };

export async function fetchVisitors(): Promise<VisitorStats | null> {
  try {
    const data = await getJson(`${BASE}/visitors`, "Sayaç okunamadı");
    return {
      total: Number(data.total) || VISITOR_MIN,
      today: Number(data.today) || 0,
      online: Number(data.online) || 0,
    };
  } catch {
    return null;
  }
}

export async function fetchBlogPosts() {
  return getJson(`${BASE}/blog`, "Yazılar yüklenemedi");
}

export async function fetchSpeedStats(): Promise<{
  avgDownload: number;
  avgUpload: number;
  avgPing: number;
  total: number;
}> {
  try {
    return await getJson(`${BASE}/speedtest/stats`, "İstatistik okunamadı");
  } catch {
    return { avgDownload: 0, avgUpload: 0, avgPing: 0, total: 0 };
  }
}

export async function saveSpeedResult(r: {
  downloadSpeed: number;
  uploadSpeed: number;
  ping: number;
  /** Testin başlatıldığı yer — ana sayfa kartının etkisini ölçmek için */
  source?: "sayfa" | "anasayfa";
}) {
  try {
    await fetch(`${BASE}/speedtest/result`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(r),
    });
  } catch {
    /* sonuç kaydı kritik değil, sessiz geç */
  }
}

// ── Fiyat geçmişi (salt-okunur; server/routes/history.ts) ────────────────────

/** Tek paketin/tarifenin fiyat olayları — eskiden yeniye. Hata/404 → boş liste. */
export async function fetchItemHistory(table: "packages" | "mobile", id: number): Promise<PriceEvent[]> {
  try {
    const res = await fetch(`${BASE}/history/${table}/${id}`);
    if (!res.ok) return [];
    return (await res.json()).data ?? [];
  } catch {
    return [];
  }
}

/**
 * Operatörün yayındaki satırlarına ait fiyat olayları — yeniden eskiye.
 * 404 (kayıt yok) → null; `live` false ise fiyat geçmişi sayfası yayında değildir.
 */
export async function fetchOperatorHistory(slug: string): Promise<{ data: PriceEvent[]; live: boolean } | null> {
  const res = await fetch(`${BASE}/history/operator/${encodeURIComponent(slug)}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("Fiyat geçmişi yüklenemedi");
  const json = await res.json();
  return { data: json.data ?? [], live: Boolean(json.live) };
}

/** Fiyat geçmişi sayfası yayında olan operatörler (iç bağlantılar için). Hata → boş. */
export async function fetchLiveHistory(): Promise<{ slug: string; name: string }[]> {
  try {
    const res = await fetch(`${BASE}/history/live`);
    if (!res.ok) return [];
    return (await res.json()).data ?? [];
  } catch {
    return [];
  }
}
