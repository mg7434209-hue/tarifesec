import type { ReactNode } from "react";
import { Link, useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, ExternalLink } from "lucide-react";
import { LANDINGS } from "@shared/landings";
import {
  COST_NOTE, OFFICIAL_REL, checkedLabel, commitmentCost, featuresOf, findByPath, historyLine, pkgDisplayName,
  historyStartText, officialLink, pathIndex, pkgFacts, pkgIntro, pkgLine, pkgMeta, pkgRelated, similarPackages,
  type Fact, type PageLink, type PkgRow, type PriceEvent,
} from "@shared/pages";
import { fetchItemHistory, fetchLiveHistory } from "@/lib/api";
import { useSeo } from "@/lib/hooks";
import { useAllPackages, useLiveLandings } from "@/lib/landing";
import HouseAd from "@/components/HouseAd";
import AdSlot from "@/components/AdSlot";
import NotFound from "./NotFound";

/**
 * Paket detay — /internet/{operatör}/{paket}
 *
 * Sunucu aynı sayfayı aynı shared/pages.ts fonksiyonlarıyla basar
 * (server/seo/pages/detail.ts); bot ile kullanıcı aynı bilgiyi görür.
 * Bu dosya ayrıca diğer veri sayfalarının (tarife detay, fiyat özeti, fiyat
 * geçmişi, karşılaştırma) paylaştığı küçük parçaları dışa verir.
 */

// ── Paylaşılan parçalar ──────────────────────────────────────────────────────

export function Konum({ trail }: { trail: { name: string; path?: string }[] }) {
  return (
    <nav aria-label="Konum" className="text-xs text-gray-500 mb-4">
      <ol className="flex flex-wrap items-center gap-1">
        <li><Link href="/" className="hover:text-[#0097a7]">Ana Sayfa</Link></li>
        {trail.map((c) => (
          <li key={c.name} className="flex items-center gap-1" aria-current={c.path ? undefined : "page"}>
            <ChevronRight className="w-3 h-3" aria-hidden="true" />
            {c.path ? (
              <Link href={c.path} className="hover:text-[#0097a7]">{c.name}</Link>
            ) : (
              <span className="text-gray-700">{c.name}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function Bilgiler({ facts }: { facts: Fact[] }) {
  return (
    <dl className="bg-white border border-gray-200 rounded-xl divide-y divide-gray-100">
      {facts.map((f) => (
        <div key={f.label} className="flex flex-wrap justify-between gap-x-6 gap-y-1 px-5 py-3 text-sm">
          <dt className="text-gray-500">{f.label}</dt>
          <dd className="font-semibold text-gray-900 text-right">{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Tablo({ caption, head, rows }: { caption: string; head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto bg-white border border-gray-200 rounded-xl">
      <table className="w-full text-sm text-left">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
          <tr>{head.map((h, i) => <th key={i} scope="col" className="px-4 py-2.5 font-semibold">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) =>
                j === 0 ? (
                  <th key={j} scope="row" className="px-4 py-2.5 font-medium text-gray-900">{c}</th>
                ) : (
                  <td key={j} className="px-4 py-2.5 text-gray-700">{c}</td>
                )
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const ic = "text-[#0097a7] hover:underline font-medium";

/** Fiyat olayları tablosu (verildiği sırayla). `nameOf` verilirse ilk sütun paket/tarife adıdır. */
export function GecmisTablosu({
  caption, events, nameOf,
}: { caption: string; events: PriceEvent[]; nameOf?: (e: PriceEvent) => ReactNode }) {
  const head = ["Tarih", "Kayıt", "Önceki fiyat", "Yeni fiyat", "Fark"];
  return (
    <Tablo
      caption={caption}
      head={nameOf ? ["Paket / tarife", ...head] : head}
      rows={events.map((e) => {
        const l = historyLine(e);
        const base: ReactNode[] = [l.date, l.kind, l.previous, l.price, l.diff];
        return nameOf ? [nameOf(e), ...base] : base;
      })}
    />
  );
}

export function IlgiliSayfalar({ title, links }: { title: string; links: PageLink[] }) {
  if (!links.length) return null;
  return (
    <nav aria-label={title} className="mt-10">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500 mb-3">{title}</h2>
      <ul className="flex flex-wrap gap-2">
        {links.map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              className="inline-block text-sm bg-white border border-gray-200 rounded-full px-3 py-1.5 text-gray-700 hover:border-[#0097a7] hover:text-[#0097a7] transition-colors"
            >
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export const H2 = ({ children }: { children: ReactNode }) => (
  <h2 className="text-xl font-bold text-gray-900 mt-10 mb-3">{children}</h2>
);

export const Not = ({ children }: { children: ReactNode }) => (
  <p className="text-xs text-gray-500 mt-2 max-w-3xl">{children}</p>
);

/** Fiyat geçmişi sayfası yayında olan operatörler — sunucudaki liveHistoryOperators ile aynı liste */
export function useLiveHistory(): { slug: string; name: string }[] {
  return useQuery({ queryKey: ["history-live"], queryFn: fetchLiveHistory }).data ?? [];
}

export function useItemHistory(table: "packages" | "mobile", id: number | undefined): PriceEvent[] {
  return (
    useQuery({
      queryKey: ["history", table, id],
      queryFn: () => fetchItemHistory(table, id as number),
      enabled: typeof id === "number",
    }).data ?? []
  );
}

/** Operatörün açılış sayfası (varsa ve verisi varsa) — breadcrumb'da kullanılır */
export function useOperatorLanding(kind: "internet" | "mobil", operatorSlug: string | undefined) {
  const live = useLiveLandings();
  const path = `${kind === "internet" ? "/internet" : "/mobil-tarifeler"}/${operatorSlug}`;
  const l = LANDINGS.find((x) => x.path === path);
  return l && live.has(path) ? { name: l.label, path } : null;
}

export function Gecmis({ events }: { events: PriceEvent[] }) {
  if (!events.length) return null;
  const start = historyStartText(events);
  return (
    <section>
      <H2>Fiyat geçmişi</H2>
      {start ? (
        <p className="text-sm text-gray-600 max-w-3xl">{start}</p>
      ) : (
        <GecmisTablosu caption="Kayıtlı fiyat olayları" events={[...events].reverse()} />
      )}
    </section>
  );
}

export function ResmiKaynak({ row }: { row: { officialUrl?: string | null; operator: string } }) {
  const url = officialLink(row);
  if (!url) return null;
  return (
    <p className="text-sm text-gray-600 mt-3">
      Resmi kaynak:{" "}
      <a href={url} target="_blank" rel={OFFICIAL_REL} className={`${ic} inline-flex items-center gap-1`}>
        {row.operator} resmi sayfası <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
      </a>
    </p>
  );
}

export function Ozellikler({ raw }: { raw: unknown }) {
  const feats = featuresOf(raw);
  if (!feats.length) return null;
  return (
    <section>
      <H2>Özellikler</H2>
      <ul className="text-sm text-gray-700 space-y-1.5 list-disc pl-5">
        {feats.map((f) => <li key={f}>{f}</li>)}
      </ul>
    </section>
  );
}

export function Benzerler({ title, items }: { title: string; items: { href: string; name: string; line: string }[] }) {
  if (!items.length) return null;
  return (
    <section>
      <H2>{title}</H2>
      <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {items.map((x) => (
          <li key={x.href} className="bg-white border border-gray-200 rounded-xl p-4 text-sm">
            <Link href={x.href} className={ic}>{x.name}</Link>
            <span className="text-gray-600"> — {x.line}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Reklamlar({ pageType, path }: { pageType: string; path: string }) {
  return (
    <div className="mt-10">
      {/* SSR ile AYNI seçim: houseAdBlock(pageType, path) */}
      <HouseAd pageType={pageType} slot="icerik-alti" hints={{ text: path }} />
      <AdSlot slot="icerik" className="mt-6" />
    </div>
  );
}

export const Yukleniyor = () => (
  <div className="max-w-4xl mx-auto px-4 py-16 text-sm text-gray-400" role="status">Yükleniyor…</div>
);

export const YuklenemediMesaji = () => (
  <div className="max-w-4xl mx-auto px-4 py-16 text-sm text-red-600">Sayfa yüklenemedi. Lütfen yenileyin.</div>
);

/** Veri gelene kadar sunucunun bastığı başlık korunur */
export const mevcutBaslik = () => (typeof document !== "undefined" ? document.title : "tarifesec.net.tr");

// ── Sayfa ────────────────────────────────────────────────────────────────────

export default function PaketDetay() {
  const { op, slug } = useParams<{ op: string; slug: string }>();
  const q = useAllPackages();
  const pkgs: PkgRow[] = q.data?.data ?? [];
  const p = findByPath("internet", pkgs, op ?? "", slug ?? "");
  const paths = pathIndex("internet", pkgs);
  const path = p ? paths.get(p.id) : undefined;
  const meta = p ? pkgMeta(p, pkgs) : null;

  const events = useItemHistory("packages", p?.id);
  const liveHistory = useLiveHistory();
  const landing = useOperatorLanding("internet", op);

  useSeo({ title: meta?.title ?? mevcutBaslik(), description: meta?.description, canonicalPath: path });

  if (q.isLoading) return <Yukleniyor />;
  if (q.isError) return <YuklenemediMesaji />;
  if (!p || !path || !meta) return <NotFound />;

  const name = pkgDisplayName(p, pkgs);
  const similar = similarPackages(p, pkgs).filter((x) => paths.has(x.id));

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <Konum trail={[{ name: "Ev İnterneti", path: "/paket-karsilastir" }, ...(landing ? [landing] : []), { name }]} />
      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-3">{meta.h1}</h1>
      <p className="text-gray-600 max-w-3xl">{pkgIntro(p)}</p>

      <section>
        <H2>Fiyat ve koşullar</H2>
        <Bilgiler facts={pkgFacts(p)} />
        {commitmentCost(p) && <Not>{COST_NOTE}</Not>}
        <Not>{checkedLabel(p)}</Not>
        <ResmiKaynak row={p} />
      </section>

      <Ozellikler raw={p.features} />
      <Gecmis events={events} />
      <Benzerler
        title="Benzer paketler"
        items={similar.map((x) => ({ href: paths.get(x.id)!, name: pkgDisplayName(x, pkgs), line: pkgLine(x) }))}
      />
      <IlgiliSayfalar title="İlgili sayfalar" links={pkgRelated(p, pkgs, liveHistory.map((o) => o.slug))} />
      <Reklamlar pageType="paket-detay" path={path} />
    </div>
  );
}
