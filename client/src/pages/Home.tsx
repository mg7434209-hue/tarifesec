import { Link } from "wouter";
import { lazy, Suspense } from "react";

const HizTestiKart = lazy(() => import("@/components/HizTestiKart"));
import { Zap, Smartphone, BarChart3, BookOpen, ArrowRight, CheckCircle, Shield } from "lucide-react";
import PartnerCard from "@/components/PartnerCard";
import AdSlot from "@/components/AdSlot";
import VeriHatasi from "@/components/VeriHatasi";
import { useRouteSeo } from "@/lib/hooks";
import LandingLinks from "@/components/LandingLinks";
import Sss from "@/components/Sss";
import { FAQ } from "@shared/faq";
import { useAllPackages, useAllMobile } from "@/lib/landing";
import { HOME, homeMobileText, homeOperatorChip, homePackagesText, operatorsOf } from "@shared/copy";
import { fullName, homeFeatured, pathIndex, tl } from "@shared/pages";
import KartBilgileri from "@/components/KartBilgileri";
import { cardFeatures, pkgCardFacts } from "@shared/cards";
import { checkedLabel } from "@shared/freshness";
import { FiyatDegisimi } from "@/components/FiyatBilgisi";

// Operatör şeridi veriden türetilir (yalnız listede paketi/tarifesi olanlar);
// bu tablo yalnız renk verir.
const OP_STYLE: Record<string, { color: string; text?: string }> = {
  superonline: { color: "#0097a7" },
  turkcell: { color: "#FFD700", text: "#000" },
  vodafone: { color: "#E60000" },
  "turk-telekom": { color: "#002D72" },
  turknet: { color: "#FF6B00" },
};

// Kutuların başlığı, metni ve bağlantısı shared/copy.ts HOME.features (SSR ile AYNI);
// bu tablo yalnız simge verir.
const FEATURE_ICONS = { paket: BarChart3, mobil: Smartphone, hiz: Zap, rehber: BookOpen } as const;

export default function Home() {
  useRouteSeo("/");

  // En uygun fiyatlı paketler — sunucudaki homeContent ile AYNI seçim ve AYNI detay
  // bağlantıları (yollar tablonun TAM listesinden hesaplanır)
  const pkgQ = useAllPackages();
  const mobQ = useAllMobile();
  const allPkgs: any[] = pkgQ.data?.data ?? [];
  const featured = homeFeatured(allPkgs);
  const detailPaths = pathIndex("internet", allPkgs);
  const allMobile: any[] = mobQ.data?.data ?? [];
  // Operatörler ve özet cümleleri veriden (SSR homeContent ile AYNI fonksiyonlar)
  const OPERATORS = operatorsOf([...allPkgs, ...allMobile]);
  const pkgText = homePackagesText(allPkgs);
  const mobText = homeMobileText(allMobile);

  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-[#1a237e] to-[#0097a7] text-white py-8 sm:py-14 md:py-20 px-4">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-[1fr_420px] gap-10 items-center">
        <div className="text-center lg:text-left">
          <span className="hidden sm:inline-flex items-center gap-1.5 bg-white/10 border border-white/20 rounded-full px-3 py-1 text-xs font-medium mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse"></span>
            {HOME.badge}
          </span>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4 sm:mb-5 leading-tight">
            {HOME.h1a}{" "}<br />
            <span className="text-[#4dd0e1]">{HOME.h1b}</span>
          </h1>
          <p className="text-base sm:text-lg text-blue-100 mb-6 sm:mb-8 max-w-2xl mx-auto lg:mx-0">
            {HOME.intro}
          </p>
          <div className="flex flex-wrap justify-center lg:justify-start gap-3">
            <Link
              href={HOME.cta[0].href}
              className="bg-[#0097a7] hover:bg-[#00838f] text-white font-semibold px-6 py-3 rounded-xl transition-colors flex items-center gap-2"
            >
              {HOME.cta[0].label} <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href={HOME.cta[1].href}
              className="bg-white/10 hover:bg-white/20 border border-white/30 text-white font-semibold px-6 py-3 rounded-xl transition-colors"
            >
              {HOME.cta[1].label}
            </Link>
          </div>
          <div className="hidden sm:flex flex-wrap justify-center lg:justify-start gap-5 mt-8 text-sm text-blue-100">
            {[homeOperatorChip(OPERATORS.length), ...HOME.chips].filter(Boolean).map((c) => (
              <span key={c} className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-green-400" />{c}</span>
            ))}
          </div>
        </div>

        {/* Hız testi kartı — ayrı parça, geç yüklenir; yer önceden ayrılır (CLS yok) */}
        <div className="min-h-[430px] flex items-center">
          <Suspense fallback={<div className="w-full max-w-md mx-auto h-[430px] rounded-2xl bg-white/10" aria-hidden="true" />}>
            <HizTestiKart />
          </Suspense>
        </div>
        </div>
      </section>

      {/* Operatör şeridi — SSR homeContent aynı yerde aynı adları (veriden) liste olarak basar */}
      {OPERATORS.length > 0 && (
        <section className="bg-white border-b border-gray-100 py-5 px-4">
          <ul aria-label={HOME.operatorsLabel} className="max-w-4xl mx-auto flex flex-wrap justify-center items-center gap-6 md:gap-10">
            {OPERATORS.map((op) => (
              <li key={op.slug} className="flex flex-col items-center gap-1">
                <span
                  aria-hidden="true"
                  className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold"
                  style={{ backgroundColor: OP_STYLE[op.slug]?.color ?? "#666", color: OP_STYLE[op.slug]?.text ?? "#fff" }}
                >
                  {op.name[0]}
                </span>
                <span className="text-xs text-gray-500">{op.name}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* "Ne yapabilirsiniz?" — SSR homeContent ile AYNI başlık, dört kutu ve sıra (shared/copy.ts) */}
      <section className="max-w-5xl mx-auto px-4 py-16">
        <h2 className="text-xl font-bold text-gray-900 mb-6">{HOME.featuresTitle}</h2>
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {HOME.features.map((f) => {
            const Icon = FEATURE_ICONS[f.key];
            return (
              <li
                key={f.key}
                className="bg-white border border-gray-200 rounded-2xl p-6 hover:shadow-md transition-shadow flex flex-col"
              >
                <div className="w-10 h-10 rounded-xl bg-[#e0f7fa] flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5 text-[#0097a7]" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">{f.title}</h3>
                <p className="text-sm text-gray-500 flex-1 mb-4">{f.desc}</p>
                <Link
                  href={f.href}
                  className="text-sm font-semibold text-[#0097a7] flex items-center gap-1 hover:gap-2 transition-all"
                >
                  {f.cta} <ArrowRight className="w-4 h-4" />
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* API hatası: özet ve liste çizilemedi — sessizce boş bırakma, bildir */}
      {(pkgQ.isError || mobQ.isError) && (
        <section className="max-w-5xl mx-auto px-4 pb-10 -mt-6">
          <VeriHatasi />
        </section>
      )}

      {/* Veriden hesaplanan özet — SSR'daki cümlelerle aynı; veri yokken hiç çizilmez */}
      {(pkgText || mobText) && (
        <section className="max-w-5xl mx-auto px-4 pb-10 -mt-6 space-y-2 text-sm text-gray-600">
          {pkgText && <p>{pkgText}</p>}
          {mobText && <p>{mobText}</p>}
        </section>
      )}

      {/* En uygun fiyatlı paketler — SSR'daki listeyle aynı; veri yokken hiç çizilmez */}
      {featured.length > 0 && (
        <section className="max-w-5xl mx-auto px-4 pb-10">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">{HOME.featuredTitle}</h2>
          <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {featured.map((p) => (
              <li key={p.id} className="bg-white border border-gray-200 rounded-xl p-5 flex flex-col">
                <h3 className="font-semibold text-gray-900 mb-1">{fullName(p.operator, p.name)}</h3>
                <FiyatDegisimi row={p} />
                <p className="text-sm text-gray-600 mb-2">
                  <strong className="text-gray-900">{tl(p.priceMonthly)}/ay</strong>
                </p>
                {/* SSR homeContent → pkgRow ile AYNI bilgi satırları (shared/cards.ts) */}
                <KartBilgileri facts={pkgCardFacts(p)} features={cardFeatures(p)} />
                <p className="text-xs text-gray-400 mt-auto">
                  {checkedLabel(p)}
                  {detailPaths.has(p.id) && (
                    <Link href={detailPaths.get(p.id)!} className="ml-2 text-[#0097a7] font-medium hover:underline">
                      Detay<span className="sr-only"> — {fullName(p.operator, p.name)}</span>
                    </Link>
                  )}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Operatöre ve türe göre listeler — iç bağlantı ağı */}
      <section className="max-w-5xl mx-auto px-4 pb-16">
        <LandingLinks kind="internet" />
        <LandingLinks kind="mobil" />
      </section>

      {/* İş ortakları */}
      <section className="max-w-5xl mx-auto px-4 pb-16">
        <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">
          {HOME.adTitle}
        </h2>
        <PartnerCard context="genel" placement="icerikArasi" />
        <AdSlot slot="icerik" className="mt-6" />
      </section>

      {/* Bağımsızlık bandı */}
      <section className="max-w-5xl mx-auto px-4 pb-16">
        <div className="bg-gray-50 border border-gray-200 rounded-2xl p-8 flex flex-col md:flex-row items-center gap-6">
          <div className="w-12 h-12 rounded-xl bg-[#e0f7fa] flex items-center justify-center flex-shrink-0">
            <Shield className="w-6 h-6 text-[#0097a7]" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-1">{HOME.whyTitle}</h2>
            <p className="text-sm text-gray-500">{HOME.why}</p>
          </div>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 pb-16">
        <Sss items={FAQ["/"] ?? []} />
      </section>
    </div>
  );
}
