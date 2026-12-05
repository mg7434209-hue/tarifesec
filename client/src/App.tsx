import { lazy, Suspense } from "react";
import { Route, Switch } from "wouter";
import Layout from "./components/Layout";
import ErrorBoundary from "./components/ErrorBoundary";
import CerezBilgisi from "./components/CerezBilgisi";
import Home from "./pages/Home";

/**
 * Ana sayfa doğrudan paketlenir (LCP); diğer rotalar ayrı parçalara bölünür.
 * Sunucu zaten tam içeriği bastığı için yükleme anında sayfa boş kalmaz.
 */
const PaketKarsilastirma = lazy(() => import("./pages/PaketKarsilastirma"));
const MobilTarifeler = lazy(() => import("./pages/MobilTarifeler"));
const HizTesti = lazy(() => import("./pages/HizTesti"));
const BlogListesi = lazy(() => import("./pages/Blog").then((m) => ({ default: m.BlogListesi })));
const BlogYazisi = lazy(() => import("./pages/Blog").then((m) => ({ default: m.BlogYazisi })));
const Hakkimizda = lazy(() => import("./pages/Hakkimizda"));
const Iletisim = lazy(() => import("./pages/Iletisim"));
const Yasal = lazy(() => import("./pages/Yasal"));
const Landing = lazy(() => import("./pages/Landing"));
// Veriden üretilen sayfalar — shared/pages.ts (SSR: server/seo/pages)
const PaketDetay = lazy(() => import("./pages/PaketDetay"));
const TarifeDetay = lazy(() => import("./pages/TarifeDetay"));
const EvInternetiFiyatlari = lazy(() => import("./pages/EvInternetiFiyatlari"));
const FiyatGecmisi = lazy(() => import("./pages/FiyatGecmisi"));
const Karsilastir = lazy(() => import("./pages/Karsilastir"));
// Hesaplama araçları — shared/tools/* (SSR: server/seo/tools.ts). Yayın bayrağı
// kapalı araç (cayma) kendi içinde NotFound çizer; sunucu da 404 verir.
const TaahhutBitince = lazy(() => import("./pages/araclar/TaahhutBitince"));
const CaymaBedeli = lazy(() => import("./pages/araclar/CaymaBedeli"));
const Admin = lazy(() => import("./pages/Admin"));
const NotFound = lazy(() => import("./pages/NotFound"));

function Yukleniyor() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-16 text-sm text-gray-400" role="status">
      Yükleniyor…
    </div>
  );
}

export default function App() {
  return (
    <Layout>
      <ErrorBoundary>
        <Suspense fallback={<Yukleniyor />}>
          <Switch>
            <Route path="/" component={Home} />
            <Route path="/paket-karsilastir" component={PaketKarsilastirma} />
            <Route path="/mobil-tarifeler" component={MobilTarifeler} />
            {/* Operatöre / türe göre açılış sayfaları — shared/landings.ts */}
            <Route path="/internet/:slug" component={Landing} />
            <Route path="/mobil-tarifeler/:slug" component={Landing} />
            {/* Paket / tarife detay — iki bölümlü yol, açılış sayfalarıyla çakışmaz */}
            <Route path="/internet/:op/:slug" component={PaketDetay} />
            <Route path="/mobil-tarifeler/:op/:slug" component={TarifeDetay} />
            <Route path="/ev-interneti-fiyatlari" component={EvInternetiFiyatlari} />
            <Route path="/fiyat-gecmisi/:op" component={FiyatGecmisi} />
            <Route path="/karsilastir/:pair" component={Karsilastir} />
            <Route path="/taahhut-bitince-ne-oderim" component={TaahhutBitince} />
            <Route path="/cayma-bedeli-hesaplama" component={CaymaBedeli} />
            <Route path="/hiz-testi" component={HizTesti} />
            <Route path="/blog" component={BlogListesi} />
            <Route path="/blog/:slug" component={BlogYazisi} />
            <Route path="/hakkimizda" component={Hakkimizda} />
            <Route path="/iletisim" component={Iletisim} />

            {/* KVKK / gizlilik / çerez — ortak şablon (Yasal.tsx) */}
            <Route path="/kvkk" component={Yasal} />
            <Route path="/gizlilik" component={Yasal} />
            <Route path="/cerez-politikasi" component={Yasal} />

            {/* Menüde yok, robots engelli, sitemap dışı */}
            <Route path="/admin" component={Admin} />

            <Route component={NotFound} />
          </Switch>
        </Suspense>
      </ErrorBoundary>
      <CerezBilgisi />
    </Layout>
  );
}
