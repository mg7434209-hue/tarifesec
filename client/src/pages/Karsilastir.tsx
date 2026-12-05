import type { ReactNode } from "react";
import { Link, Redirect, useParams } from "wouter";
import {
  checkedLabel, compareMeta, compareModel, comparePath, compareRelated, compareRows, fullName, operatorSummaries,
  parseCompare, pathIndex, pkgLine, tl, type OperatorSummary, type PkgRow,
} from "@shared/pages";
import { useSeo } from "@/lib/hooks";
import { useAllPackages } from "@/lib/landing";
import NotFound from "./NotFound";
import { Tazelik } from "@/components/FiyatBilgisi";
import { H2, IlgiliSayfalar, Konum, Reklamlar, Tablo, Yukleniyor, YuklenemediMesaji, ic, useLiveHistory } from "./PaketDetay";

/**
 * /karsilastir/{a}-vs-{b} — iki operatörün ev interneti karşılaştırması.
 * Yalnız rakamlar; öznel hüküm yok. Ters sıra kanonik adrese yönlenir
 * (sunucuda 301). Sunucu karşılığı: server/seo/pages/compare.ts
 */
export default function Karsilastir() {
  const { pair = "" } = useParams<{ pair: string }>();
  const q = useAllPackages();
  const pkgs: PkgRow[] = q.data?.data ?? [];
  const liveHistory = useLiveHistory();

  const parsed = parseCompare(pair, operatorSummaries(pkgs).map((o) => o.slug));
  const m = parsed ? compareModel(parsed.a < parsed.b ? parsed.a : parsed.b, parsed.a < parsed.b ? parsed.b : parsed.a, pkgs) : null;
  const meta = m ? compareMeta(m) : null;
  const path = m ? comparePath(m.a.slug, m.b.slug) : undefined;

  useSeo({ title: meta?.title, description: meta?.description, canonicalPath: path });

  if (q.isLoading) return <Yukleniyor />;
  if (q.isError) return <YuklenemediMesaji />;
  if (!parsed || !m || !meta || !path) return <NotFound />;
  if (!parsed.canonical) return <Redirect to={path} replace />;

  const paths = pathIndex("internet", pkgs);
  const to = (p: PkgRow, text: string): ReactNode =>
    paths.has(p.id) ? <Link href={paths.get(p.id)!} className={ic}>{text}</Link> : text;
  const crumb = `${m.a.name} ve ${m.b.name}`;

  const liste = (o: OperatorSummary) => (
    <section key={o.slug}>
      <h3 className="font-semibold text-gray-900 mt-5 mb-2">{o.name} paketleri</h3>
      <ul className="bg-white border border-gray-200 rounded-xl divide-y divide-gray-100 text-sm">
        {o.list.map((p) => (
          <li key={p.id} className="px-4 py-3">
            {to(p, fullName(p.operator, p.name))}
            <span className="text-gray-700"> — {pkgLine(p)}</span>
            <span className="text-xs text-gray-400"> · {checkedLabel(p)}</span>
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <Konum trail={[{ name: "Ev İnterneti", path: "/paket-karsilastir" }, { name: crumb }]} />
      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-3">{meta.h1}</h1>
      <p className="text-gray-600 max-w-3xl">
        {m.a.name} için {m.a.count}, {m.b.name} için {m.b.count} ev interneti paketi listeleniyor. En düşük aylık ücret{" "}
        {m.a.name} tarafında {tl(m.a.min)}, {m.b.name} tarafında {tl(m.b.min)}. Bu sayfa yalnız listelenen fiyat ve
        koşulları yan yana gösterir; hangisinin uygun olduğu adresinizdeki altyapıya ve kullanımınıza bağlıdır.
      </p>
      <Tazelik rows={[...m.a.list, ...m.b.list]} always className="mt-2 max-w-3xl"> Fiyatlar aylık ve KDV dahildir.</Tazelik>

      <section>
        <H2>Yan yana özet</H2>
        <Tablo caption={`${crumb} ev interneti özeti`} head={["", m.a.name, m.b.name]} rows={compareRows(m)} />
      </section>

      <section>
        <H2>Hız kademesine göre en düşük fiyat</H2>
        <Tablo
          caption="Hız kademesine göre en düşük aylık ücret"
          head={["Hız", m.a.name, m.b.name]}
          rows={m.tiers.map((t) => [
            t.label,
            ...[m.a, m.b].map((o) => (t.cells[o.slug] ? to(t.cells[o.slug], tl(t.cells[o.slug].priceMonthly)) : "—")),
          ])}
        />
        {m.shared.length ? (
          <>
            <p className="text-sm text-gray-600 mt-4">İki operatörde de bulunan hız kademeleri:</p>
            <ul className="text-sm text-gray-700 list-disc pl-5 mt-2 space-y-1">
              {m.shared.map((s) => <li key={s}>{s}</li>)}
            </ul>
          </>
        ) : (
          <p className="text-sm text-gray-600 mt-4">
            İki operatörün listelenen paketleri arasında aynı hız kademesinde olan yok; fiyatlar doğrudan aynı hızda
            karşılaştırılamaz.
          </p>
        )}
      </section>

      <section>
        <H2>Listelenen paketler</H2>
        {liste(m.a)}
        {liste(m.b)}
      </section>

      <IlgiliSayfalar title="İlgili sayfalar" links={compareRelated(m, pkgs, liveHistory)} />
      <Reklamlar pageType="paket-liste" path={path} />
    </div>
  );
}
