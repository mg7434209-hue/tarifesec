import type { ReactNode } from "react";
import { Link } from "wouter";
import {
  PRICES_PATH, checkedLabel, fullName, operatorSummaries, pathIndex, pkgLine, pricesMeta, pricesRelated,
  pricesSummary, speedTiers, tl, type PkgRow,
} from "@shared/pages";
import { useSeo } from "@/lib/hooks";
import { useAllPackages } from "@/lib/landing";
import NotFound from "./NotFound";
import { Tazelik } from "@/components/FiyatBilgisi";
import { H2, IlgiliSayfalar, Konum, Not, Reklamlar, Tablo, Yukleniyor, YuklenemediMesaji, ic, useLiveHistory } from "./PaketDetay";

/**
 * /ev-interneti-fiyatlari — her ay kendiliğinden güncellenen fiyat özeti.
 * Sunucu karşılığı: server/seo/pages/prices.ts — aynı tablolar, aynı rakamlar.
 */
export default function EvInternetiFiyatlari() {
  const q = useAllPackages();
  const pkgs: PkgRow[] = q.data?.data ?? [];
  const liveHistory = useLiveHistory();
  const meta = pkgs.length ? pricesMeta(pkgs) : null;

  useSeo({ title: meta?.title, description: meta?.description, canonicalPath: PRICES_PATH });

  if (q.isLoading) return <Yukleniyor />;
  if (q.isError) return <YuklenemediMesaji />;
  if (!pkgs.length || !meta) return <NotFound />; // veri yok → sunucu da 404 verir

  const ops = operatorSummaries(pkgs);
  const tiers = speedTiers(pkgs);
  const paths = pathIndex("internet", pkgs);
  const to = (p: PkgRow, text: string): ReactNode =>
    paths.has(p.id) ? <Link href={paths.get(p.id)!} className={ic}>{text}</Link> : text;
  const sorted = [...pkgs].sort((a, b) => a.priceMonthly - b.priceMonthly || a.id - b.id);

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <Konum trail={[{ name: "Ev İnterneti", path: "/paket-karsilastir" }, { name: "Ev İnterneti Fiyatları" }]} />
      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-3">{meta.h1}</h1>
      <p className="text-gray-600 max-w-3xl">{pricesSummary(pkgs)}</p>
      <Tazelik rows={pkgs} always className="mt-2 max-w-3xl"> Fiyatlar aylık ve KDV dahildir.</Tazelik>

      <section>
        <H2>Operatöre göre en düşük ve en yüksek aylık ücret</H2>
        <Tablo
          caption="Operatör bazında ev interneti fiyat aralığı"
          head={["Operatör", "Paket sayısı", "En düşük", "En yüksek", "En ucuz paket"]}
          rows={ops.map((o) => [o.name, String(o.count), tl(o.min), tl(o.max), to(o.cheapest, fullName(o.name, o.cheapest.name))])}
        />
      </section>

      <section>
        <H2>Hız kademesine göre en düşük fiyat</H2>
        <Tablo
          caption="Hız kademesi ve operatöre göre en düşük aylık ücret"
          head={["Hız", ...ops.map((o) => o.name)]}
          rows={tiers.map((t) => [
            t.label,
            ...ops.map((o) => (t.cells[o.slug] ? to(t.cells[o.slug], tl(t.cells[o.slug].priceMonthly)) : "—")),
          ])}
        />
        <Not>
          Her hücre, operatörün o hız kademesinde listelenen en ucuz paketinin aylık ücretidir. “—”, operatörün o
          kademede listelenen paketi olmadığını gösterir.
        </Not>
      </section>

      <section>
        <H2>Tüm paketler (ucuzdan pahalıya)</H2>
        <ol className="bg-white border border-gray-200 rounded-xl divide-y divide-gray-100 text-sm">
          {sorted.map((p) => (
            <li key={p.id} className="px-4 py-3">
              {to(p, fullName(p.operator, p.name))}
              <span className="text-gray-700"> — {pkgLine(p)}</span>
              <span className="text-xs text-gray-400"> · {checkedLabel(p)}</span>
            </li>
          ))}
        </ol>
      </section>

      <IlgiliSayfalar title="Karşılaştırmalar ve fiyat geçmişi" links={pricesRelated(pkgs, liveHistory)} />
      <Reklamlar pageType="paket-liste" path={PRICES_PATH} />
    </div>
  );
}
