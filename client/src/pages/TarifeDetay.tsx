import { useParams } from "wouter";
import {
  YEAR_NOTE, checkedLabel, findByPath, mobileDisplayName, mobileFacts, mobileIntro, mobileLine, mobileMeta, mobileRelated,
  pathIndex, similarMobile, type MobileRow,
} from "@shared/pages";
import { useSeo } from "@/lib/hooks";
import { useAllMobile } from "@/lib/landing";
import NotFound from "./NotFound";
import {
  Benzerler, Bilgiler, Gecmis, H2, IlgiliSayfalar, Konum, Not, Ozellikler, Reklamlar, ResmiKaynak, Yukleniyor,
  YuklenemediMesaji, mevcutBaslik, useItemHistory, useLiveHistory, useOperatorLanding,
} from "./PaketDetay";

/**
 * Tarife detay — /mobil-tarifeler/{operatör}/{tarife}
 * Sunucu karşılığı: server/seo/pages/detail.ts (mobileDetail) — aynı bilgi.
 */
export default function TarifeDetay() {
  const { op, slug } = useParams<{ op: string; slug: string }>();
  const q = useAllMobile();
  const rows: MobileRow[] = q.data?.data ?? [];
  const t = findByPath("mobil", rows, op ?? "", slug ?? "");
  const paths = pathIndex("mobil", rows);
  const path = t ? paths.get(t.id) : undefined;
  const meta = t ? mobileMeta(t, rows) : null;

  const events = useItemHistory("mobile", t?.id);
  const liveHistory = useLiveHistory();
  const landing = useOperatorLanding("mobil", op);

  useSeo({ title: meta?.title ?? mevcutBaslik(), description: meta?.description, canonicalPath: path });

  if (q.isLoading) return <Yukleniyor />;
  if (q.isError) return <YuklenemediMesaji />;
  if (!t || !path || !meta) return <NotFound />;

  const name = mobileDisplayName(t, rows);
  const similar = similarMobile(t, rows).filter((x) => paths.has(x.id));

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <Konum trail={[{ name: "Mobil Tarifeler", path: "/mobil-tarifeler" }, ...(landing ? [landing] : []), { name }]} />
      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-3">{meta.h1}</h1>
      <p className="text-gray-600 max-w-3xl">{mobileIntro(t)}</p>

      <section>
        <H2>Fiyat ve koşullar</H2>
        <Bilgiler facts={mobileFacts(t)} />
        <Not>{YEAR_NOTE}</Not>
        <Not>{checkedLabel(t)}</Not>
        <ResmiKaynak row={t} />
      </section>

      <Ozellikler raw={t.features} />
      <Gecmis events={events} />
      <Benzerler
        title="Benzer tarifeler"
        items={similar.map((x) => ({ href: paths.get(x.id)!, name: mobileDisplayName(x, rows), line: mobileLine(x) }))}
      />
      <IlgiliSayfalar title="İlgili sayfalar" links={mobileRelated(t, liveHistory.map((o) => o.slug))} />
      <Reklamlar pageType="tarife-detay" path={path} />
    </div>
  );
}
