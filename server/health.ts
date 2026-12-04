/**
 * Veri tazeliği ve tarama sağlığı.
 *
 * Tarama sessizce başarısız olabilir (operatör sayfası değişir, bot koruması
 * devreye girer). Günlük tutuluyordu ama kimse bakmıyordu; bu modül durumu
 * hem admin paneline hem de dışarıdan izlenebilir bir uca taşır.
 */
import { db } from "../drizzle/db";
import { packages, mobileTariffs, scrapeLog, settings } from "../drizzle/schema";
import { eq, desc, and, max } from "drizzle-orm";
import { SOURCES, ROUND_STATE_KEY, type RoundState } from "../scraper/sources";
import { SKIPPED_KEY, type SkippedUpdate } from "./bootstrap";
import { CHECK_EVERY_DAYS, STALE_AFTER_DAYS, checkedAt } from "../shared/freshness";

export type OperatorHealth = {
  operatorSlug: string;
  label: string;
  mode: "otomatik" | "manuel";
  /** Son BAŞARILI tarama */
  lastSuccessAt: string | null;
  lastStatus: string | null;
  lastError: string | null;
  packageCount: number;
  /** Bu operatörün paketlerinin en yeni kontrol zamanı */
  lastCheckedAt: string | null;
  stale: boolean;
};

export type HealthReport = {
  ok: boolean;
  /** Bayat eşiği (gün) — shared/freshness.ts STALE_AFTER_DAYS */
  staleAfterDays: number;
  /** Geriye uyum (eski izleme betikleri): staleAfterDays × 24 */
  staleAfterHours: number;
  checkedAt: string;
  totals: { packages: number; stale: number; operators: number; staleOperators: number };
  operators: OperatorHealth[];
  /** İnsan tarafından okunabilir özet — panelde ve uyarılarda gösterilir */
  summary: string;
};

const hoursAgo = (d: Date | string | null) =>
  d === null ? Infinity : (Date.now() - new Date(d).getTime()) / 36e5;

export async function healthReport(): Promise<HealthReport> {
  // "Bayat" ölçütü: son KONTROL (tarama VEYA doğrulama rutini → checkedAt) +
  // STALE_AFTER_DAYS. Eskiden yalnız last_scraped_at + STALE_AFTER_HOURS'a
  // bakılıyordu; rutinle doğrulanan veri tarayıcı çalışmadığı için "bayat"
  // görünüyor, /api/health/data sürekli 503 veriyordu.
  const staleAfter = STALE_AFTER_DAYS * 24;
  const rows = await db.select().from(packages).where(eq(packages.isActive, true));

  const operators: OperatorHealth[] = [];

  for (const src of SOURCES) {
    const own = rows.filter((r) => r.operatorSlug === src.operatorSlug);

    const [lastSuccess] = await db
      .select()
      .from(scrapeLog)
      .where(and(eq(scrapeLog.operator, src.operatorSlug), eq(scrapeLog.status, "success")))
      .orderBy(desc(scrapeLog.createdAt))
      .limit(1);

    const [lastAny] = await db
      .select()
      .from(scrapeLog)
      .where(eq(scrapeLog.operator, src.operatorSlug))
      .orderBy(desc(scrapeLog.createdAt))
      .limit(1);

    const stamps = own
      .map((p) => checkedAt(p))
      .filter(Boolean)
      .map((d) => (d as Date).getTime());
    const lastChecked = stamps.length ? new Date(Math.max(...stamps)) : null;

    operators.push({
      operatorSlug: src.operatorSlug,
      label: src.label,
      mode: src.manual ? "manuel" : "otomatik",
      lastSuccessAt: lastSuccess?.createdAt ? new Date(lastSuccess.createdAt).toISOString() : null,
      lastStatus: lastAny?.status ?? null,
      lastError: lastAny?.errorMessage ?? null,
      packageCount: own.length,
      lastCheckedAt: lastChecked ? lastChecked.toISOString() : null,
      // Elle yönetilen operatörler tarama başarısızlığından sayılmaz
      stale: !src.manual && hoursAgo(lastChecked) > staleAfter,
    });
  }

  const stalePackages = rows.filter((p) => hoursAgo(checkedAt(p)) > staleAfter);
  const staleOperators = operators.filter((o) => o.stale);

  const summary = staleOperators.length
    ? `${staleOperators.map((o) => o.label).join(", ")} ${STALE_AFTER_DAYS} günden uzun süredir kontrol edilmedi (tarama ya da doğrulama).`
    : "Tüm otomatik operatörler güncel.";

  return {
    ok: staleOperators.length === 0,
    staleAfterDays: STALE_AFTER_DAYS,
    staleAfterHours: staleAfter,
    checkedAt: new Date().toISOString(),
    totals: {
      packages: rows.length,
      stale: stalePackages.length,
      operators: operators.length,
      staleOperators: staleOperators.length,
    },
    operators,
    summary,
  };
}

/**
 * Veri güncelliği özeti — /api/health çıktısına eklenir (`out.veri`).
 *
 * Fiyatların asıl güncelleme yolu 3 günlük doğrulama rutinidir
 * (docs/fiyat-guncelleme.md → last_verified_at); otomatik tarayıcı buluttan
 * operatör sitelerine çoğu zaman erişemez. Bu özet ikisini ayrı gösterir ki
 * "tarayıcı çalışmıyor" ile "veri bayat" birbirine karışmasın.
 */
export type DataSummary = {
  /** scrape_log'daki son BAŞARILI tarama (hiç yoksa null) */
  sonBasariliTarama: string | null;
  /** Aktif paket + tarifelerde en yeni last_verified_at (hiç yoksa null) */
  sonDogrulama: string | null;
  /** Art arda kaç tarama turunda hiçbir operatör başarıyla taranamadı */
  ardisikBasarisizTur: number;
  sonTaramaHatasi: string | null;
  /** Son doğrulama yok ya da `bayatEsikGun` günden eski */
  bayat: boolean;
  bayatEsikGun: number;
  dogrulamaAralikGun: number;
  /** Henüz hiç doğrulama tarihi almamış aktif satır sayısı */
  dogrulanmamisSatir: number;
  /** expectPrice tutmadığı / satır bulunamadığı için atlanan data-update sayısı */
  atlananGuncelleme: number;
  /** Atlananların son 10'u */
  atlananlar: SkippedUpdate[];
};

/** Tek sorgu hata verirse özetin tamamı düşmesin */
async function safe<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch {
    return fallback;
  }
}

export async function dataSummary(now: Date = new Date()): Promise<DataSummary> {
  const iso = (d: Date | string | null | undefined) => (d ? new Date(d).toISOString() : null);

  const lastSuccess = await safe(async () => {
    const [r] = await db.select({ at: max(scrapeLog.createdAt) }).from(scrapeLog).where(eq(scrapeLog.status, "success"));
    return r?.at ?? null;
  }, null);

  const verified = await safe(async () => {
    const [p] = await db.select({ at: max(packages.lastVerifiedAt) }).from(packages).where(eq(packages.isActive, true));
    const [m] = await db
      .select({ at: max(mobileTariffs.lastVerifiedAt) })
      .from(mobileTariffs)
      .where(eq(mobileTariffs.isActive, true));
    const stamps = [p?.at, m?.at].filter(Boolean).map((d) => new Date(d as Date).getTime());
    return stamps.length ? new Date(Math.max(...stamps)) : null;
  }, null);

  const unverified = await safe(async () => {
    const p = await db.select({ at: packages.lastVerifiedAt }).from(packages).where(eq(packages.isActive, true));
    const m = await db.select({ at: mobileTariffs.lastVerifiedAt }).from(mobileTariffs).where(eq(mobileTariffs.isActive, true));
    return [...p, ...m].filter((r) => !r.at).length;
  }, 0);

  const readSetting = <T>(key: string, fallback: T) =>
    safe(async () => {
      const [row] = await db.select().from(settings).where(eq(settings.key, key));
      return row ? (JSON.parse(row.value) as T) : fallback;
    }, fallback);

  const round = await readSetting<Partial<RoundState>>(ROUND_STATE_KEY, {});
  const skippedRaw = await readSetting<SkippedUpdate[]>(SKIPPED_KEY, []);
  const skipped = Array.isArray(skippedRaw) ? skippedRaw : [];

  const ageDays = verified ? (now.getTime() - verified.getTime()) / 864e5 : Infinity;

  return {
    sonBasariliTarama: iso(lastSuccess),
    sonDogrulama: iso(verified),
    ardisikBasarisizTur: Number(round.consecutiveFailures ?? 0),
    sonTaramaHatasi: round.lastError ?? null,
    bayat: ageDays > STALE_AFTER_DAYS,
    bayatEsikGun: STALE_AFTER_DAYS,
    dogrulamaAralikGun: CHECK_EVERY_DAYS,
    dogrulanmamisSatir: unverified,
    atlananGuncelleme: skipped.length,
    atlananlar: skipped.slice(-10),
  };
}
