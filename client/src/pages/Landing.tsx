import { Link, useLocation } from "wouter";
import { ExternalLink, Wifi, Phone, ChevronRight } from "lucide-react";
import { landingByPath, filterPackages, filterMobile, landingSummary } from "@shared/landings";
import { checkedLabel } from "@shared/freshness";
import { FiyatDegisimi, Tazelik } from "@/components/FiyatBilgisi";
import KartBilgileri from "@/components/KartBilgileri";
import { cardFeatures, mobileCardFacts, pkgCardFacts } from "@shared/cards";
import { useSeo } from "@/lib/hooks";
import { useAllPackages, useAllMobile } from "@/lib/landing";
import LandingLinks from "@/components/LandingLinks";
import PartnerCard from "@/components/PartnerCard";
import AdSlot from "@/components/AdSlot";
import Sss from "@/components/Sss";
import NotFound from "./NotFound";
import VeriHatasi from "@/components/VeriHatasi";
import { OFFICIAL_REL, fullName, officialLink, pathIndex, tl } from "@shared/pages";
import { officialLabel } from "@shared/copy";
import { TAAHHUT_LANDING_LINK, TAAHHUT_SAYFA, TAAHHUT_YAYINDA } from "@shared/tools/taahhut";


/**
 * Arama niyetine özel açılış sayfası (shared/landings.ts).
 *
 * Sunucu aynı sayfayı aynı süzgeçle basar (server/seo/content.ts →
 * landingContent); kullanıcı ile botun gördüğü liste birebir aynıdır.
 */
export default function Landing() {
  const [location] = useLocation();
  const landing = landingByPath(location);
  const isNet = landing?.kind === "internet";

  const pkgQ = useAllPackages();
  const mobQ = useAllMobile();
  const q = isNet ? pkgQ : mobQ;

  const rows: any[] = !landing
    ? []
    : isNet
    ? filterPackages(landing, pkgQ.data?.data ?? [])
    : filterMobile(landing, mobQ.data?.data ?? []);
  // Tanımsız yol ya da veri geldi ve liste boş → sunucu da 404 veriyor
  const yok = !landing || (!q.isLoading && !q.isError && rows.length === 0);

  // 404 durumunda açılışın başlığı/açıklaması YAZILMAZ (title: null → kanca boş):
  // NotFound kendi başlığını yazar; açılış başlığı onu ezmesin.
  useSeo({
    title: yok ? null : landing!.title,
    description: yok ? undefined : landing!.description,
    canonicalPath: yok ? undefined : landing!.path,
  });

  if (yok || !landing) return <NotFound />;

  // Detay yolları tablonun TAM listesinden (sunucuyla aynı slug)
  const paths = pathIndex(landing.kind, (isNet ? pkgQ.data?.data : mobQ.data?.data) ?? []);

  const parent = isNet
    ? { label: "Ev İnterneti", href: "/paket-karsilastir" }
    : { label: "Mobil Tarifeler", href: "/mobil-tarifeler" };
  const summary = landingSummary(landing, rows);

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <nav aria-label="Konum" className="text-xs text-gray-500 mb-4">
        <ol className="flex flex-wrap items-center gap-1">
          <li><Link href="/" className="hover:text-[#0097a7]">Ana Sayfa</Link></li>
          <li aria-hidden="true"><ChevronRight className="w-3 h-3" /></li>
          <li><Link href={parent.href} className="hover:text-[#0097a7]">{parent.label}</Link></li>
          <li aria-hidden="true"><ChevronRight className="w-3 h-3" /></li>
          <li aria-current="page" className="text-gray-700">{landing.label}</li>
        </ol>
      </nav>

      <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-3">{landing.h1}</h1>
      <div className="max-w-3xl space-y-3 text-gray-600 mb-4">
        {landing.intro.map((p) => <p key={p}>{p}</p>)}
      </div>
      {summary && <p className="max-w-3xl font-semibold text-gray-900 mb-3">{summary}</p>}
      {/* SSR landingContent ile AYNI cümle ve AYNI yer: sayfanın TAM (açılış) listesinden */}
      <Tazelik rows={rows} className="mb-6" />

      {q.isLoading ? (
        <p className="text-sm text-gray-400 py-10">Yükleniyor…</p>
      ) : q.isError ? (
        <VeriHatasi className="my-6 max-w-3xl" />
      ) : (
        <ol className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {rows.map((r) => (isNet ? <PkgCard key={r.id} p={r} detay={paths.get(r.id)} /> : <MobileCard key={r.id} t={r} detay={paths.get(r.id)} />))}
        </ol>
      )}

      <p className="text-sm text-gray-500 mt-6">
        Listelenen tüm operatörleri filtrelemek için{" "}
        <Link href={parent.href} className="text-[#0097a7] font-medium">
          {isNet ? "ev interneti karşılaştırma" : "mobil tarife karşılaştırma"}
        </Link>{" "}
        sayfasına bakın.
      </p>

      {/* SSR ile AYNI cümle: content.ts landingContent */}
      {TAAHHUT_YAYINDA && landing.path === TAAHHUT_LANDING_LINK.landingPath && (
        <p className="text-sm text-gray-500 mt-3">
          {TAAHHUT_LANDING_LINK.once}
          <Link href={TAAHHUT_SAYFA.path} className="text-[#0097a7] font-medium">{TAAHHUT_LANDING_LINK.metin}</Link>
          {TAAHHUT_LANDING_LINK.sonra}
        </p>
      )}

      <LandingLinks kind={landing.kind} exclude={landing.path} />

      <div className="mt-10">
        <PartnerCard context="internet" placement="sonucAlti" />
        <AdSlot slot="liste" className="mt-6" />
      </div>

      <Sss items={landing.faq} />

    </div>
  );
}

/**
 * Operatörün RESMİ sayfası (officialUrl) — iş ortaklığı bağlantısı değildir.
 * SSR (content.ts officialA) ile AYNI adres, AYNI rel ve AYNI metin.
 */
function ResmiSayfa({ row }: { row: { officialUrl?: string | null; operator: string } }) {
  const href = officialLink(row);
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel={OFFICIAL_REL}
      className="mt-auto flex items-center justify-center gap-1.5 text-sm font-semibold py-2.5 rounded-lg transition-colors border border-gray-300 text-gray-700 hover:bg-gray-50"
    >
      {officialLabel(row.operator)} <ExternalLink className="w-3.5 h-3.5" />
    </a>
  );
}

/** Son kontrol tarihi — sunucu çıktısıyla aynı kural */
function Kontrol({ r, detay }: { r: any; detay?: string }) {
  return (
    <p className="text-xs text-gray-400 mb-3">
      {checkedLabel(r)}
      {detay && (
        <Link href={detay} className="ml-2 text-[#0097a7] font-medium hover:underline">
          Detay<span className="sr-only"> — {fullName(r.operator, r.name)}</span>
        </Link>
      )}
    </p>
  );
}

function PkgCard({ p, detay }: { p: any; detay?: string }) {
  return (
    <li className="bg-white border border-gray-200 rounded-xl p-5 flex flex-col hover:shadow-md transition-shadow">
      <h2 className="font-semibold text-gray-900 mb-2">{fullName(p.operator, p.name)}</h2>
      <FiyatDegisimi row={p} />
      <div className="flex items-baseline gap-2 mb-2">
        <span className="text-2xl font-bold text-gray-900">{tl(p.priceMonthly)}</span>
        <span className="text-xs text-gray-400">/ay</span>
      </div>
      {/* SSR pkgRow ile AYNI bilgi satırları ve özellikler (shared/cards.ts) */}
      <KartBilgileri facts={pkgCardFacts(p)} features={cardFeatures(p)} icon={Wifi} />
      <Kontrol r={p} detay={detay} />
      <ResmiSayfa row={p} />
    </li>
  );
}

function MobileCard({ t, detay }: { t: any; detay?: string }) {
  return (
    <li className="bg-white border border-gray-200 rounded-xl p-5 flex flex-col hover:shadow-md transition-shadow">
      <h2 className="font-semibold text-gray-900 mb-2">{fullName(t.operator, t.name)}</h2>
      <FiyatDegisimi row={t} />
      <div className="flex items-baseline gap-1 mb-3">
        <span className="text-2xl font-bold text-gray-900">{tl(t.priceMonthly)}</span>
        <span className="text-xs text-gray-400">/ay</span>
      </div>
      {/* SSR mobileRow ile AYNI bilgi satırları ve özellikler (shared/cards.ts) */}
      <KartBilgileri facts={mobileCardFacts(t)} features={cardFeatures(t)} icon={Phone} />
      <Kontrol r={t} detay={detay} />
      <ResmiSayfa row={t} />
    </li>
  );
}
