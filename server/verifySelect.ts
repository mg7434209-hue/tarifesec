/**
 * Toplu "doğrulandı" kaydının (drizzle/data-updates.ts VerifyUpdate) HANGİ
 * satırlara uygulanacağı — saf mantık, veritabanı GEREKMEZ (tests/veri.test.ts).
 * server/bootstrap.ts applyVerify bu iki işlevi kullanır.
 */
import type { VerifyUpdate } from "../drizzle/data-updates";

export type VerifyTable = "packages" | "mobile";

/** Kaydın kapsadığı tablolar ("all" = ikisi de) */
export const verifyTables = (t: VerifyUpdate["verify"]["table"]): VerifyTable[] =>
  t === "all" ? ["packages", "mobile"] : [t];

export type VerifyRow = {
  id: number;
  operatorSlug: string;
  name: string;
  isActive?: boolean | null;
  lastVerifiedAt?: Date | string | null;
};

/**
 * Bir tablonun satırlarından:
 *  - `matched`: kaydın KAPSADIĞI satır sayısı — yalnız AKTİF, (verildiyse) o
 *    operatör, `exclude` listesinde olmayan
 *  - `ids`: last_verified_at'i YAZILACAK satırlar — kapsananlardan tarihi boş
 *    ya da `day`'den ESKİ olanlar (tarih geriye alınmaz, aynı gün yeniden yazılmaz)
 */
export function selectVerifyRows(
  rows: VerifyRow[],
  spec: Pick<VerifyUpdate["verify"], "operatorSlug" | "exclude">,
  day: Date
): { matched: number; ids: number[] } {
  const excluded = new Set((spec.exclude ?? []).map((e) => `${e.operatorSlug}|${e.name}`));
  const own = rows.filter(
    (r) =>
      r.isActive === true &&
      (!spec.operatorSlug || r.operatorSlug === spec.operatorSlug) &&
      !excluded.has(`${r.operatorSlug}|${r.name}`)
  );
  const ids = own
    .filter((r) => !r.lastVerifiedAt || new Date(r.lastVerifiedAt).getTime() < day.getTime())
    .map((r) => r.id);
  return { matched: own.length, ids };
}
