import { useState } from "react";
import { Link } from "wouter";
import { Phone, ExternalLink } from "lucide-react";
import PartnerCard from "@/components/PartnerCard";
import AdSlot from "@/components/AdSlot";
import { useRouteSeo, parseFeatures } from "@/lib/hooks";
import LandingLinks from "@/components/LandingLinks";
import Sss from "@/components/Sss";
import { FAQ } from "@shared/faq";
import { checkedLabel } from "@shared/freshness";
import { OFFICIAL_REL, fullName, officialLink, pathIndex, tl } from "@shared/pages";
import { MOBILE_H1, contractKinds, mobileIntro, mobileSummaryText, officialLabel, operatorsOf, sortMobile } from "@shared/copy";
import { useAllMobile } from "@/lib/landing";
import VeriHatasi from "@/components/VeriHatasi";

// Operatör seçenekleri veriden türetilir (bileşen içinde); "Hat Türü" süzgeci
// yalnız veride hem faturalı hem faturasız tarife varsa gösterilir.

const CONTRACT_OPTS = [
  { value: "", label: "Tümü" },
  { value: "true", label: "Faturalı" },
  { value: "false", label: "Faturasız" },
];

const OPERATOR_COLORS: Record<string, string> = {
  turkcell: "#FFD700",
  vodafone: "#e60000",
  "turk-telekom": "#002d72",
};

const OPERATOR_TEXT: Record<string, string> = {
  turkcell: "#000",
  vodafone: "#fff",
  "turk-telekom": "#fff",
};

export default function MobilTarifeler() {
  const [operator, setOperator] = useState("");
  const [isContract, setIsContract] = useState("");
  const [sort, setSort] = useState("price_asc");

  // TEK istek: tam liste (SSR'ın bastığı listeyle aynı). Süzme ve sıralama
  // istemcide yapılır; API hatasında sayfa "0 tarife"ye DÜŞMEZ (aşağıda bildirim).
  const q = useAllMobile();
  const { isLoading, isError } = q;
  const all: any[] = q.data?.data ?? [];
  // Detay yolları süzülmüş listeden DEĞİL tam listeden hesaplanır (sunucuyla aynı slug)
  const paths = pathIndex("mobil", all);
  // Seçenekler birbirine göre daralır: boş sonuç veren kombinasyon seçilemez
  const byOperator = operator ? all.filter((t) => t.operatorSlug === operator) : all;
  const ikiTur = contractKinds(byOperator).length > 1;
  const byKind = ikiTur && isContract !== "" ? all.filter((t) => Boolean(t.isContract) === (isContract === "true")) : all;
  const OPERATORS = [{ value: "", label: "Tüm Operatörler" }, ...operatorsOf(byKind).map((o) => ({ value: o.slug, label: o.name }))];
  const tariffs = sortMobile(
    all.filter(
      (t) =>
        (!operator || t.operatorSlug === operator) &&
        (!ikiTur || isContract === "" || Boolean(t.isContract) === (isContract === "true"))
    ),
    sort
  );
  // Giriş ve özet SSR ile AYNI saf fonksiyonlardan (shared/copy.ts), TAM listeden
  const ozet = mobileSummaryText(all);

  useRouteSeo("/mobil-tarifeler");

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">{MOBILE_H1}</h1>
      <p className="text-sm text-gray-500 mb-1">{mobileIntro(all)}</p>
      <p className="text-sm text-gray-500 mb-6 min-h-5">{ozet}</p>

      {/* Filters */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 mb-6 flex flex-wrap gap-3">
        {[
          { label: "Operatör", value: operator, onChange: setOperator, options: OPERATORS },
          ...(ikiTur ? [{ label: "Hat Türü", value: isContract, onChange: setIsContract, options: CONTRACT_OPTS }] : []),
          { label: "Sıralama", value: sort, onChange: setSort, options: [
            { value: "price_asc", label: "Ucuzdan Pahalıya" },
            { value: "price_desc", label: "Pahalıdan Ucuza" },
          ]},
        ].map((f) => (
          <div key={f.label} className="flex-1 min-w-[150px]">
            <label className="text-xs text-gray-500 font-medium block mb-1">{f.label}</label>
            <select
              value={f.value}
              onChange={(e) => f.onChange(e.target.value)}
              className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-[#0097a7]/30"
            >
              {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        ))}
      </div>

      {isError ? (
        <VeriHatasi className="mb-4" />
      ) : (
        <p className="text-sm text-gray-500 mb-4">
          {isLoading ? "Yükleniyor..." : `${tariffs.length} tarife bulundu`}
        </p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {tariffs.map((t: any) => {
          const bgColor = OPERATOR_COLORS[t.operatorSlug] ?? "#666";
          const txtColor = OPERATOR_TEXT[t.operatorSlug] ?? "#fff";
          const features = parseFeatures(t.features);
          return (
            <div
              key={t.id}
              className="bg-white border border-gray-200 rounded-xl p-5 flex flex-col hover:shadow-md transition-shadow"
            >
              <div className="flex items-center justify-between mb-3">
                <span
                  className="text-xs font-bold uppercase tracking-wide px-2 py-0.5 rounded"
                  style={{ backgroundColor: bgColor, color: txtColor }}
                >
                  {t.operator}
                </span>
                <span className="text-xs bg-gray-100 text-gray-500 rounded-full px-2 py-0.5">
                  {t.isContract ? "Faturalı" : "Faturasız"}
                </span>
              </div>
              <h2 className="font-semibold text-gray-900 mb-1">{t.name}</h2>
              <div className="flex items-baseline gap-1 mb-3">
                <span className="text-2xl font-bold text-gray-900">{tl(t.priceMonthly)}</span>
                <span className="text-xs text-gray-400">/ay</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-gray-600 mb-3">
                <span className="flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-[#0097a7]" />
                  {t.gbLimit ? `${t.gbLimit} GB` : "Sınırsız"}
                </span>
                {!t.minuteLimit && <span>Sınırsız Dakika</span>}
              </div>
              {features.length > 0 && (
                <ul className="text-xs text-gray-500 space-y-1 mb-4 flex-1">
                  {features.map((f: string) => <li key={f}>✓ {f}</li>)}
                </ul>
              )}
              <p className="text-xs text-gray-400 mb-3">
                {checkedLabel(t)}
                {paths.has(t.id) && (
                  <Link href={paths.get(t.id)!} className="ml-2 text-[#0097a7] font-medium hover:underline">
                    Detay<span className="sr-only"> — {fullName(t.operator, t.name)}</span>
                  </Link>
                )}
              </p>
              {/* Operatörün RESMİ sayfası — SSR ile aynı adres, rel ve metin */}
              {officialLink(t) && (
                <a
                  href={officialLink(t)!}
                  target="_blank"
                  rel={OFFICIAL_REL}
                  className="mt-auto flex items-center justify-center gap-1.5 border border-gray-300 text-gray-700 text-sm font-medium py-2.5 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  {officialLabel(t.operator)} <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          );
        })}
      </div>

      <LandingLinks kind="mobil" />

      <div className="mt-10">
        <PartnerCard context="internet" placement="sonucAlti" />
        <AdSlot slot="liste" className="mt-6" />
      </div>


      <Sss items={FAQ["/mobil-tarifeler"] ?? []} />
    </div>
  );
}