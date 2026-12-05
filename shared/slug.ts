/**
 * Paket / tarife detay sayfası slug'ları — sunucu ve istemci AYNI kuralı kullanır.
 *
 * packages ve mobile_tariffs tablolarında slug sütunu YOKTUR; slug addan
 * türetilir. Sonuçları:
 *  - Ad değişirse slug da değişir; eski adres 404 döner (yönlendirme tablosu yok).
 *  - Aynı operatörde iki satır aynı slug'ı üretirse id sırasına göre ayrılır:
 *    en küçük id eki almaz, sonrakiler "-2", "-3"… alır. Ayırıcı YALNIZ verilen
 *    listeye (yayındaki aktif satırlar) göre hesaplanır; bu yüzden slug her
 *    zaman tablonun TAM listesiyle hesaplanmalıdır (süzülmüş listeyle değil).
 *
 * Çıktı her zaman ASCII: [a-z0-9-].
 */
import { slugify } from "./blog-format";

export type SlugRow = { id: number; operator: string; operatorSlug: string; name: string };

/** Operatör yolu güvenli mi? (yönetim panelinden serbest metin girilebilir) */
export const validOperatorSlug = (s: unknown): s is string =>
  typeof s === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s) && s.length <= 50;

/** Addan ham slug. Ad operatör adıyla başlıyorsa yinelenmez. */
export function baseSlug(row: SlugRow): string {
  const op = row.operator.trim().toLocaleLowerCase("tr");
  let name = row.name.trim();
  if (op && name.toLocaleLowerCase("tr").startsWith(op + " ")) name = name.slice(op.length).trim();
  return slugify(name) || slugify(row.name) || `kayit-${row.id}`;
}

/** id → slug (operatör içinde tekil). Geçersiz operatör yolu olan satır haritaya girmez. */
export function slugIndex(rows: SlugRow[]): Map<number, string> {
  const out = new Map<number, string>();
  const used = new Map<string, Set<string>>();
  for (const r of [...rows].sort((a, b) => a.id - b.id)) {
    if (!validOperatorSlug(r.operatorSlug)) continue;
    let taken = used.get(r.operatorSlug);
    if (!taken) used.set(r.operatorSlug, (taken = new Set()));
    const base = baseSlug(r);
    let slug = base;
    for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
    taken.add(slug);
    out.set(r.id, slug);
  }
  return out;
}

/** Tek satırın slug'ı — `all` tablonun tam (yayındaki) listesi olmalı. */
export function itemSlug(row: SlugRow, all: SlugRow[]): string | null {
  return slugIndex(all.some((r) => r.id === row.id) ? all : [...all, row]).get(row.id) ?? null;
}

export function findBySlug<T extends SlugRow>(rows: T[], operatorSlug: string, slug: string): T | null {
  const idx = slugIndex(rows);
  return rows.find((r) => r.operatorSlug === operatorSlug && idx.get(r.id) === slug) ?? null;
}
