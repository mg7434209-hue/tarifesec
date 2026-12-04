import type { ReactNode } from "react";
import { Link, useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  fullName, historyMeta, historyPath, historyRelated, isRealChange, pathIndex, trDate,
  type MobileRow, type PkgRow, type PriceEvent,
} from "@shared/pages";
import { fetchOperatorHistory } from "@/lib/api";
import { useSeo } from "@/lib/hooks";
import { useAllMobile, useAllPackages } from "@/lib/landing";
import NotFound from "./NotFound";
import { GecmisTablosu, H2, IlgiliSayfalar, Konum, Not, Reklamlar, Yukleniyor, YuklenemediMesaji, ic, mevcutBaslik } from "./PaketDetay";

/**
 * /fiyat-gecmisi/{operatör} — kayıtlı fiyat olayları.
 * Yalnız en az bir GERÇEK fiyat değişimi varsa yayınlanır (aksi 404).
 * Sunucu karşılığı: server/seo/pages/history.ts
 */
export default function FiyatGecmisi() {
  const { op = "" } = useParams<{ op: string }>();
  const pkgQ = useAllPackages();
  const mobQ = useAllMobile();
  const hQ = useQuery({ queryKey: ["history-operator", op], queryFn: () => fetchOperatorHistory(op) });

  const pkgs: PkgRow[] = pkgQ.data?.data ?? [];
  const mob: MobileRow[] = mobQ.data?.data ?? [];
  const events: PriceEvent[] = hQ.data?.data ?? [];
  const real = events.filter(isRealChange);

  const rowOf = (e: PriceEvent) =>
    e.itemTable === "packages" ? pkgs.find((p) => p.id === e.itemId) : mob.find((t) => t.id === e.itemId);
  const operatorName = (events[0] && rowOf(events[0])?.operator) || op;
  const ready = !pkgQ.isLoading && !mobQ.isLoading && !hQ.isLoading;
  const meta = ready && real.length ? historyMeta(operatorName, real.length) : null;
  const path = historyPath(op);

  useSeo({ title: meta?.title ?? mevcutBaslik(), description: meta?.description, canonicalPath: path });

  if (!ready) return <Yukleniyor />;
  if (pkgQ.isError || mobQ.isError || hQ.isError) return <YuklenemediMesaji />;
  if (!meta) return <NotFound />; // kayıt yok ya da yalnız başlangıç kaydı → sunucu da 404 verir

  const netPaths = pathIndex("internet", pkgs);
  const mobPaths = pathIndex("mobil", mob);
  const nameOf = (e: PriceEvent): ReactNode => {
    const row = rowOf(e);
    const name = row ? fullName(row.operator, row.name) : e.name;
    const href = e.itemTable === "packages" ? netPaths.get(e.itemId) : mobPaths.get(e.itemId);
    return href ? <Link href={href} className={ic}>{name}</Link> : name;
  };
  const net = events.filter((e) => e.itemTable === "packages");
  const mobile = events.filter((e) => e.itemTable === "mobile");

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <Konum trail={[{ name: `${operatorName} Fiyat Geçmişi` }]} />
      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-3">{meta.h1}</h1>
      <p className="text-gray-600 max-w-3xl">
        {operatorName} için şu anda listelenen paket ve tarifelerde kayda geçen{" "}
        <strong>{real.length} fiyat değişimi</strong> var. Son değişim {trDate(real[0].changedAt)} tarihli.
      </p>
      <Not>
        Tablo yalnız bu sitenin kayıt altına aldığı fiyat olaylarını gösterir; “Kayıt başlangıcı” satırı takibin
        başladığı günkü fiyattır, daha önceki fiyatlar kayıtlı değildir.
      </Not>

      {net.length > 0 && (
        <section>
          <H2>Ev interneti paketleri</H2>
          <GecmisTablosu caption={`${operatorName} ev interneti fiyat olayları`} events={net} nameOf={nameOf} />
        </section>
      )}
      {mobile.length > 0 && (
        <section>
          <H2>Mobil tarifeler</H2>
          <GecmisTablosu caption={`${operatorName} mobil tarife fiyat olayları`} events={mobile} nameOf={nameOf} />
        </section>
      )}

      <IlgiliSayfalar title="İlgili sayfalar" links={historyRelated(op, pkgs, mob.some((t) => t.operatorSlug === op))} />
      <Reklamlar pageType="paket-liste" path={path} />
    </div>
  );
}
