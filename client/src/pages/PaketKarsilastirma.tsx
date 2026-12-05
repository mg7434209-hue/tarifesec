import { useEffect, useState } from "react";
import { Link } from "wouter";
import { Wifi, ExternalLink, SlidersHorizontal } from "lucide-react";
import PartnerCard from "@/components/PartnerCard";
import { useRouteSeo } from "@/lib/hooks";
import KartBilgileri from "@/components/KartBilgileri";
import { cardFeatures, pkgCardFacts } from "@shared/cards";
import LandingLinks from "@/components/LandingLinks";
import Sss from "@/components/Sss";
import { FAQ } from "@shared/faq";
import { checkedLabel } from "@shared/freshness";
import { FiyatDegisimi, Tazelik } from "@/components/FiyatBilgisi";
import AdSlot from "@/components/AdSlot";
import { OFFICIAL_REL, PRICES_PATH, fullName, monthLabel, officialLink, pathIndex, tl, typeLabel } from "@shared/pages";
import {
  PACKAGES_H1, PACKAGE_TIPS, PRICES_LINK_LEAD, officialLabel, packagesFoundText, operatorsOf, packageTypes, packagesIntro, packagesSummaryText, sortPackages, speedOptions,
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
            {isLoading ? "Yükleniyor..." : packagesFoundText(pkgs.length)}
          </p>
        )}
        {/* SSR ile AYNI cümle, TAM listeden (süzgeçten bağımsız) — shared/freshness.ts */}
        <Tazelik rows={all} />
      </div>

      {all.length > 0 && (
        <p className="text-sm text-gray-600 mb-4">
          {PRICES_LINK_LEAD}
          <Link href={PRICES_PATH} className="text-[#0097a7] font-medium hover:underline">
            ev interneti fiyatları — {monthLabel()}
          </Link>
          .
        </p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {pkgs.map((pkg: any) => {
          const color = OP_COLORS[pkg.operatorSlug] ?? "#666";
          const borderClass = pkg.priceChanged
            ? pkg.priceChangeDirection === "up"
              ? "border-red-300 ring-1 ring-red-200"
              : "border-green-300 ring-1 ring-green-200"
            : "border-gray-200";

          return (
            <div key={pkg.id} className={`bg-white border rounded-xl p-5 flex flex-col hover:shadow-md transition-shadow ${borderClass}`}>
              {/* Başlık SSR ile AYNI: operatör + paket adı (fullName). Renkli şerit yalnız süs. */}
              <span className="block w-8 h-1 rounded-full mb-2" style={{ backgroundColor: color }} aria-hidden="true" />
              <h2 className="font-semibold text-gray-900 mb-2">{fullName(pkg.operator, pkg.name)}</h2>
              {/* Rozet · önceki fiyat · uyarı — SSR pkgRow ile AYNI metin (shared/cards.ts) */}
              <FiyatDegisimi row={pkg} />

              <div className="flex items-baseline gap-2 mb-1">
                <span className={`text-2xl font-bold ${!pkg.priceChanged ? "text-gray-900" : pkg.priceChangeDirection === "up" ? "text-red-600" : pkg.priceChangeDirection === "down" ? "text-green-600" : "text-gray-900"}`}>
                  {tl(pkg.priceMonthly)}
                </span>
                <span className="text-xs text-gray-400">/ay</span>
              </div>

              {/* Bilgi satırları + özellikler: shared/cards.ts (SSR pkgRow ile AYNI metin ve sıra) */}
              <KartBilgileri facts={pkgCardFacts(pkg)} features={cardFeatures(pkg)} icon={Wifi} grow />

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

      {!isLoading && !isError && pkgs.length === 0 && (
        <div className="text-center py-16 text-gray-400">
          <SlidersHorizontal className="w-10 h-10 mx-auto mb-3 opacity-50" />
          <p>Filtrelere uyan paket bulunamadı.</p>
        </div>
      )}

      {/* SSR ile AYNI bölüm (shared/copy.ts PACKAGE_TIPS) — listenin altında */}
      <section className="mt-10 max-w-3xl">
        <h2 className="text-xl font-bold text-gray-900 mb-2">{PACKAGE_TIPS.title}</h2>
        <p className="text-sm text-gray-600 mb-3">{PACKAGE_TIPS.intro}</p>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-gray-600">
          {PACKAGE_TIPS.items.map((t) => (
            <li key={t.ad}>
              <strong className="text-gray-900">{t.ad}</strong> {t.once}
              {t.href && (
                <>
                  <Link href={t.href} className="text-[#0097a7] font-medium hover:underline">{t.metin}</Link>
                  {t.sonra}
                </>
              )}
            </li>
          ))}
        </ul>
      </section>

      <LandingLinks kind="internet" />

      <div className="mt-10">
        <PartnerCard context="internet" placement="sonucAlti" />
        <AdSlot slot="liste" className="mt-6" />
      </div>


      <Sss items={FAQ["/paket-karsilastir"] ?? []} />
    </div>
  );
}
