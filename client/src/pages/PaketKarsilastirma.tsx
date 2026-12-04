import { useEffect, useState } from "react";
import { Link } from "wouter";
import { Wifi, ExternalLink, SlidersHorizontal, TrendingUp, TrendingDown, AlertTriangle } from "lucide-react";
import PartnerCard from "@/components/PartnerCard";
import { useRouteSeo, parseFeatures } from "@/lib/hooks";
import LandingLinks from "@/components/LandingLinks";
import Sss from "@/components/Sss";
import { FAQ } from "@shared/faq";
import { checkedLabel, checkedAt, STALE_AFTER_DAYS } from "@shared/freshness";
import AdSlot from "@/components/AdSlot";
import { speedText } from "@shared/format";
import { OFFICIAL_REL, PRICES_PATH, fullName, monthLabel, officialLink, pathIndex, tl, typeLabel } from "@shared/pages";
import {
  PACKAGES_H1, officialLabel, operatorsOf, packageTypes, packagesIntro, packagesSummaryText, sortPackages, speedOptions,
} from "@shared/copy";
import { useAllPackages } from "@/lib/landing";
import VeriHatasi from "@/components/VeriHatasi";

// Operatör, tür ve hız seçenekleri SABİT değildir: yalnız veride bulunan ve o anki
// diğer süzgeçlerle EN AZ BİR sonuç veren seçenekler listelenir (boş sonuç veren
// kombinasyon seçilemez) — bkz. bileşen içinde OPERATORS / TYPES / SPEEDS.

const SORTS = [
  { value: "price_asc", label: "Fiyat (Düşük → Yüksek)" },
  { value: "price_desc", label: "Fiyat (Yüksek → Düşük)" },
  { value: "speed_desc", label: "Hız (Yüksek → Düşük)" },
];

const OP_COLORS: Record<string, string> = {
  superonline: "#0097a7",
  "turk-telekom": "#002d72",
  vodafone: "#e60000",
  turknet: "#ff6b00",
};

function PriceBadge({ pkg }: { pkg: any }) {
  if (!pkg.priceChanged) return null;
  const isUp = pkg.priceChangeDirection === "up";
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${
      isUp ? "bg-red-50 text-red-700 border border-red-200" : "bg-green-50 text-green-700 border border-green-200"
    }`}>
      {isUp ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
      {isUp ? "Fiyat arttı" : "Fiyat düştü"}
    </span>
  );
}

export default function PaketKarsilastirma() {
  const [operator, setOperator] = useState("");
  const [type, setType] = useState("");
  const [minSpeed, setMinSpeed] = useState("");
  const [sort, setSort] = useState("price_asc");

  // TEK istek: tam liste (SSR'ın bastığı listeyle aynı). Süzme ve sıralama
  // istemcide yapılır; API hatasında sayfa "0 paket"e DÜŞMEZ (aşağıda bildirim).
  const q = useAllPackages();
  const { isLoading, isError } = q;
  const all: any[] = q.data?.data ?? [];
  // Detay yolları süzülmüş listeden DEĞİL tam listeden hesaplanır (sunucuyla aynı slug)
  const paths = pathIndex("internet", all);

  const byOperator = operator ? all.filter((p) => p.operatorSlug === operator) : all;
  const byType = type ? all.filter((p) => p.type === type) : all;
  // Operatör seçenekleri seçili TÜRE, tür seçenekleri seçili OPERATÖRE göre daralır
  const OPERATORS = [{ value: "", label: "Tüm Operatörler" }, ...operatorsOf(byType).map((o) => ({ value: o.slug, label: o.name }))];
  const TYPES = [{ value: "", label: "Tüm Türler" }, ...packageTypes(byOperator).map((t) => ({ value: t, label: typeLabel(t) }))];

  // Hız seçenekleri operatör + tür süzgecinden SONRAKİ listeden türetilir
  // (shared/copy.ts speedOptions): boş sonuç veren ya da bir öncekiyle aynı
  // listeyi veren eşik gösterilmez; hiç anlamlı eşik yoksa süzgeç gizlenir.
  const context = byOperator.filter((p) => !type || p.type === type);
  const speedSteps = speedOptions(context);
  const speed = speedSteps.includes(Number(minSpeed)) ? Number(minSpeed) : 0;
  const SPEEDS = [{ value: "", label: "Tüm Hızlar" }, ...speedSteps.map((v) => ({ value: String(v), label: `${v}+ Mbps` }))];
  // Geçersiz kalan hız seçimi sıfırlanır (ör. tür "Kablosuz" seçilince)
  useEffect(() => {
    if (q.isSuccess && minSpeed && !speed) setMinSpeed("");
  }, [q.isSuccess, minSpeed, speed]);

  const pkgs = sortPackages(speed ? context.filter((p) => p.downloadSpeed >= speed) : context, sort);
  // Giriş ve özet SSR ile AYNI saf fonksiyonlardan (shared/copy.ts), TAM listeden
  const ozet = packagesSummaryText(all);

  /**
   * Verinin tazeliği kullanıcıya da gösterilir.
   * Veri eskiyse bunu saklamak yerine açıkça söylüyoruz — yanlış fiyatla
   * operatöre başvuran kullanıcı, sitenin güvenini bir daha kazanmaz.
   */
  const tazelik = (() => {
    const stamps = pkgs
      .map((p: any) => checkedAt(p))
      .filter(Boolean)
      .map((d: any) => new Date(d).getTime());
    if (!stamps.length) return null;

    const son = new Date(Math.max(...stamps));
    const gun = Math.floor((Date.now() - son.getTime()) / 864e5);
    return {
      metin: son.toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" }),
      gun,
      eski: gun > STALE_AFTER_DAYS,
    };
  })();

  useRouteSeo("/paket-karsilastir");

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">{PACKAGES_H1}</h1>
      <p className="text-sm text-gray-500 mb-1">{packagesIntro(all)}</p>
      <p className="text-sm text-gray-500 mb-6 min-h-5">{ozet}</p>

      <div className="bg-white border border-gray-200 rounded-xl p-4 mb-6 grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Operatör", value: operator, set: setOperator, opts: OPERATORS },
          { label: "Tür", value: type, set: setType, opts: TYPES },
          ...(speedSteps.length ? [{ label: "Hız", value: speed ? String(speed) : "", set: setMinSpeed, opts: SPEEDS }] : []),
          { label: "Sıralama", value: sort, set: setSort, opts: SORTS },
        ].map((f) => (
          <div key={f.label}>
            <label htmlFor={`f-${f.label}`} className="text-xs text-gray-500 font-medium block mb-1">{f.label}</label>
            <select
              id={`f-${f.label}`}
              value={f.value}
              onChange={(e) => f.set(e.target.value)}
              className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-[#0097a7]/30"
            >
              {f.opts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
        {isError ? (
          <VeriHatasi className="w-full" />
        ) : (
          <p className="text-sm text-gray-500">
            {isLoading ? "Yükleniyor..." : `${pkgs.length} paket bulundu`}
          </p>
        )}
        {tazelik && (
          <p className={`text-xs ${tazelik.eski ? "text-amber-700" : "text-gray-400"}`}>
            {tazelik.eski && <AlertTriangle className="w-3 h-3 inline mr-1 -mt-0.5" />}
            Fiyatlar son kontrol: {tazelik.metin}
            {tazelik.eski && (
              <> ({tazelik.gun} gün önce) — başvuru öncesi operatör sitesinden doğrulayın</>
            )}
          </p>
        )}
      </div>

      {all.length > 0 && (
        <p className="text-sm text-gray-600 mb-4">
          Operatöre ve hız kademesine göre özet tablo:{" "}
          <Link href={PRICES_PATH} className="text-[#0097a7] font-medium hover:underline">
            ev interneti fiyatları — {monthLabel()}
          </Link>
          .
        </p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {pkgs.map((pkg: any) => {
          const color = OP_COLORS[pkg.operatorSlug] ?? "#666";
          const features = parseFeatures(pkg.features);
          const borderClass = pkg.priceChanged
            ? pkg.priceChangeDirection === "up"
              ? "border-red-300 ring-1 ring-red-200"
              : "border-green-300 ring-1 ring-green-200"
            : "border-gray-200";

          return (
            <div key={pkg.id} className={`bg-white border rounded-xl p-5 flex flex-col hover:shadow-md transition-shadow ${borderClass}`}>
              <div className="flex items-start justify-between mb-2">
                <div className="flex flex-col gap-1">
                  <PriceBadge pkg={pkg} />
                </div>
                <span className="text-xs bg-gray-100 text-gray-600 rounded-full px-2 py-0.5">{pkg.type}</span>
              </div>

              <span className="text-xs font-bold uppercase tracking-wide mb-1" style={{ color }}>{pkg.operator}</span>
              <h2 className="font-semibold text-gray-900 mb-2">{pkg.name}</h2>

              <div className="flex items-baseline gap-2 mb-1">
                <span className={`text-2xl font-bold ${pkg.priceChangeDirection === "up" ? "text-red-600" : pkg.priceChangeDirection === "down" ? "text-green-600" : "text-gray-900"}`}>
                  {tl(pkg.priceMonthly)}
                </span>
                <span className="text-xs text-gray-400">/ay</span>
                {pkg.previousPrice && (
                  <span className="text-sm text-gray-400 line-through">{tl(pkg.previousPrice)}</span>
                )}
              </div>

              {pkg.priceChanged && (
                <p className="text-xs text-gray-400 mb-2">
                  Güncel fiyat için operatör sitesini ziyaret edin
                </p>
              )}

              <div className="flex items-center gap-3 text-sm text-gray-600 mb-3">
                <span className="flex items-center gap-1"><Wifi className="w-3.5 h-3.5 text-[#0097a7]" />{speedText(pkg.downloadSpeed)}</span>
                <span>{pkg.dataLimit ?? "Limitsiz"}</span>
              </div>

              {features.length > 0 && (
                <ul className="text-xs text-gray-500 space-y-1 mb-4 flex-1">
                  {features.map((f: string) => <li key={f}>✓ {f}</li>)}
                </ul>
              )}

              <div className="text-xs text-gray-400 mb-3">
                {checkedLabel(pkg)}
                {paths.has(pkg.id) && (
                  <Link href={paths.get(pkg.id)!} className="ml-2 text-[#0097a7] font-medium hover:underline">
                    Detay<span className="sr-only"> — {fullName(pkg.operator, pkg.name)}</span>
                  </Link>
                )}
              </div>

              {/* Operatörün RESMİ sayfası — iş ortaklığı bağlantısı değildir; SSR ile aynı adres, rel ve metin */}
              {officialLink(pkg) && (
                <a
                  href={officialLink(pkg)!}
                  target="_blank"
                  rel={OFFICIAL_REL}
                  className="mt-auto flex items-center justify-center gap-1.5 text-sm font-semibold py-2.5 rounded-lg transition-colors border border-gray-300 text-gray-700 hover:bg-gray-50"
                >
                  {officialLabel(pkg.operator)} <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          );
        })}
      </div>

      <LandingLinks kind="internet" />

      <div className="mt-10">
        <PartnerCard context="internet" placement="sonucAlti" />
        <AdSlot slot="liste" className="mt-6" />
      </div>


      <Sss items={FAQ["/paket-karsilastir"] ?? []} />

      {!isLoading && !isError && pkgs.length === 0 && (
        <div className="text-center py-16 text-gray-400">
          <SlidersHorizontal className="w-10 h-10 mx-auto mb-3 opacity-50" />
          <p>Filtrelere uyan paket bulunamadı.</p>
        </div>
      )}
    </div>
  );
}
