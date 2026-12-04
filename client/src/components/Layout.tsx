import { Link, useLocation } from "wouter";
import { Menu, X, Wifi } from "lucide-react";
import { useEffect, useState } from "react";
import VisitCounter from "./VisitCounter";
import { withUtm } from "@shared/partners";
import { LEGAL_DOCS } from "@shared/legal";
import { LANDINGS } from "@shared/landings";
import { useLiveLandings, useAllPackages } from "@/lib/landing";
import { PRICES_PATH } from "@shared/pages";
import { TAAHHUT_SAYFA, TAAHHUT_YAYINDA } from "@shared/tools/taahhut";
import { SISTER_SITES, SISTER_REL } from "@shared/site";
import { CerezTercihleriButonu } from "@/components/CerezBilgisi";

const NAV = [
  { label: "Ana Sayfa", href: "/" },
  { label: "Ev İnterneti", href: "/paket-karsilastir" },
  { label: "Mobil Tarifeler", href: "/mobil-tarifeler" },
  { label: "Hız Testi", href: "/hiz-testi" },
  { label: "Rehber", href: "/blog" },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [location] = useLocation();
  const live = useLiveLandings();
  const popular = LANDINGS.filter((l) => live.has(l.path));
  // Fiyat özeti sayfası yalnız paket verisi varken yayındadır (aksi 404) — bağlantı da öyle
  const hasPackages = (useAllPackages().data?.data ?? []).length > 0;

  // Rota değişince mobil menüyü kapat ve sayfanın başına dön
  useEffect(() => {
    setOpen(false);
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [location]);

  return (
    <div className="min-h-screen flex flex-col">
      {/*
        Reklam şeridi — her sayfanın en üstünde. Bağlantılar "Reklam" etiketli,
        rel="sponsored" ve UTM'lidir (SSR karşılığı: server/seo/render.ts).
        Yükseklik SABİT (h-8) ve tek satır: şerit sayfayı kaydırmaz (CLS = 0),
        dar ekranda açıklamalar gizlenir, taşan kısım kesilir.
      */}
      <aside aria-label="Reklam" className="bg-gradient-to-r from-[#1a237e] to-[#0097a7] text-white text-xs">
        <div className="max-w-6xl mx-auto px-4 h-8 flex flex-nowrap items-center justify-center gap-x-3 sm:gap-x-4 overflow-hidden whitespace-nowrap">
          <span className="flex-shrink-0 text-[10px] uppercase tracking-wide border border-white/50 rounded px-1 py-px text-blue-100">
            Reklam
          </span>
          {SISTER_SITES.map((site) => (
            <a
              key={site.id}
              href={withUtm(site.url, "site-geneli", "ust-serit")}
              target="_blank"
              rel={SISTER_REL}
              data-sister={site.id}
              className="inline-flex items-center gap-1 min-w-0 font-semibold hover:underline underline-offset-2"
              title={site.tagline}
            >
              <span className="truncate">{site.name}</span>
              <span className="hidden lg:inline font-normal text-blue-100 truncate">— {site.tagline}</span>
              <span aria-hidden="true">↗</span>
            </a>
          ))}
        </div>
      </aside>

      {/* Navbar */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-xl text-[#0097a7]">
            <Wifi className="w-6 h-6" />
            <span>tarife<span className="text-[#1a237e]">sec</span>.net.tr</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={
                  item.href === "/" ? (location === "/" ? "page" : undefined)
                  : location.startsWith(item.href) ? "page" : undefined
                }
                className={`text-sm font-medium transition-colors ${
                  (item.href === "/" ? location === "/" : location.startsWith(item.href))
                    ? "text-[#0097a7]"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <Link
            href="/paket-karsilastir"
            className="hidden md:flex items-center gap-2 bg-[#0097a7] text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-[#00838f] transition-colors"
          >
            Paketi Karşılaştır
          </Link>

          <button
            className="md:hidden p-2"
            onClick={() => setOpen(!open)}
            aria-label={open ? "Menüyü kapat" : "Menüyü aç"}
            aria-expanded={open}
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {open && (
          <div className="md:hidden border-t border-gray-100 bg-white px-4 py-3 flex flex-col gap-3">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-sm font-medium text-gray-700 py-1"
                onClick={() => setOpen(false)}
              >
                {item.label}
              </Link>
            ))}
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="bg-[#1a237e] text-white mt-16">
        <div className="max-w-6xl mx-auto px-4 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <div className="flex items-center gap-2 font-bold text-lg mb-3">
              <Wifi className="w-5 h-5 text-[#0097a7]" />
              tarifesec.net.tr
            </div>
            <p className="text-sm text-blue-200">
              Türkiye'nin tüm internet ve mobil tarifelerini bağımsız olarak karşılaştırın.
            </p>
          </div>
          <div>
            <h3 className="font-semibold mb-3 text-sm uppercase tracking-wide text-blue-300">Sayfalar</h3>
            <ul className="space-y-2 text-sm text-blue-100">
              {NAV.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="hover:text-white transition-colors">{item.label}</Link>
                </li>
              ))}
            </ul>
            {popular.length > 0 && (
              <>
                <h3 className="font-semibold mt-6 mb-3 text-sm uppercase tracking-wide text-blue-300">Popüler listeler</h3>
                <ul className="space-y-2 text-sm text-blue-100">
                  {hasPackages && (
                    <li>
                      <Link href={PRICES_PATH} className="hover:text-white transition-colors">Ev İnterneti Fiyatları</Link>
                    </li>
                  )}
                  {TAAHHUT_YAYINDA && (
                    <li>
                      <Link href={TAAHHUT_SAYFA.path} className="hover:text-white transition-colors">Taahhüt Bitince Ne Öderim?</Link>
                    </li>
                  )}
                  {popular.map((l) => (
                    <li key={l.path}>
                      <Link href={l.path} className="hover:text-white transition-colors">{l.label}</Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
          <div>
            {/* Kendi yönlendirmelerimiz: görünür "Reklam" etiketi + sponsored + UTM */}
            <h3 className="font-semibold mb-3 text-sm uppercase tracking-wide text-blue-300">Reklam</h3>
            <ul className="space-y-2 text-sm text-blue-100 mb-5">
              {SISTER_SITES.map((site) => (
                <li key={site.id}>
                  <a
                    href={withUtm(site.url, "site-geneli", "footer")}
                    target="_blank"
                    rel={SISTER_REL}
                    data-sister={site.id}
                    className="hover:text-white transition-colors"
                  >
                    {site.name} <span className="text-blue-300">— {site.host}</span> ↗
                  </a>
                </li>
              ))}
            </ul>
            <h3 className="font-semibold mb-3 text-sm uppercase tracking-wide text-blue-300">Kurumsal</h3>
            <ul className="space-y-2 text-sm text-blue-100 mb-5">
              <li><Link href="/hakkimizda" className="hover:text-white transition-colors">Hakkımızda</Link></li>
              <li><Link href="/iletisim" className="hover:text-white transition-colors">İletişim</Link></li>
              {LEGAL_DOCS.map((d) => (
                <li key={d.slug}>
                  <Link href={`/${d.slug}`} className="hover:text-white transition-colors">{d.title}</Link>
                </li>
              ))}
            </ul>
            <h3 className="font-semibold mb-3 text-sm uppercase tracking-wide text-blue-300">Hakkımızda</h3>
            <p className="text-sm text-blue-100 mb-2">
              tarifesec.net.tr, Türkiye'deki tüm internet ve mobil operatörlerin paketlerini
              tarafsız biçimde karşılaştıran bağımsız bir platformdur.
            </p>
            <p className="text-sm text-blue-100">
              Sıralamalar ücret karşılığı değiştirilmez. Sitedeki yönlendirme
              bağlantıları "Reklam" olarak işaretlenir ve karşılaştırma
              sonuçlarını etkilemez.
            </p>
          </div>
        </div>
        <div className="border-t border-blue-800 px-4 py-5 flex flex-col items-center gap-3">
          <VisitCounter />
          <p className="text-center text-xs text-blue-300 max-w-2xl">
            © {new Date().getFullYear()} tarifesec.net.tr — Fiyatlar bilgi amaçlıdır, güncel
            fiyatlar için operatör sitesini ziyaret edin.
          </p>
          {/* Yalnız ölçüm/reklam env'i tanımlıyken görünür */}
          <CerezTercihleriButonu className="text-xs text-blue-300 hover:underline" />
        </div>
      </footer>
    </div>
  );
}
