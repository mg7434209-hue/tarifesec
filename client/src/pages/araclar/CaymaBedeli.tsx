import { useState } from "react";
import { Scale } from "lucide-react";
import { useSeo } from "@/lib/hooks";
import HouseAd from "@/components/HouseAd";
import { AD_SLOT } from "@shared/partners";
import AdSlot from "@/components/AdSlot";
import Sss from "@/components/Sss";
import NotFound from "@/pages/NotFound";
import { Alan, Satir, ayOku, useAracOlayi } from "@/pages/araclar/TaahhutBitince";
import { ARAC_UYARI, AZAMI_AY, tutarOku, tlYaz } from "@shared/tools/taahhut";
import { CAYMA_SAYFA as S, CAYMA_YAYINDA, KAYNAK, caymaBedeli } from "@shared/tools/cayma";

/**
 * YAYIN: CAYMA_YAYINDA kapalıyken bu sayfa NotFound çizer (rota eklenmiş olsa
 * bile). Neden kapalı: docs/taslak/araclar-kaynaklar.md.
 * Hesaplama tarayıcıda yapılır; girilen rakamlar sunucuya GÖNDERİLMEZ.
 */
export default function CaymaBedeli() {
  // Bayrak kapalıyken aracın başlığı/açıklaması HİÇ yazılmaz (useSeo çağrılmaz):
  // sayfa, sunucunun 404'üyle aynı NotFound'u ve onun kendi başlığını gösterir.
  if (!CAYMA_YAYINDA) return <NotFound />;
  return <CaymaBedeliArac />;
}

function CaymaBedeliArac() {
  const [sure, setSure] = useState("");
  const [kullanilan, setKullanilan] = useState("");
  const [kampanyali, setKampanyali] = useState("");
  const [taahhutsuz, setTaahhutsuz] = useState("");
  const [cihaz, setCihaz] = useState("");
  const [tahsil, setTahsil] = useState("");

  useSeo({ title: `${S.title} | tarifesec.net.tr`, description: S.description, canonicalPath: S.path });

  const dolu = [sure, kullanilan, kampanyali, taahhutsuz].every((v) => v.trim() !== "");
  const istege = (v: string) => (v.trim() === "" ? null : tutarOku(v) ?? NaN);
  const sonuc = dolu
    ? caymaBedeli({
        taahhutAy: ayOku(sure) ?? NaN,
        kullanilanAy: ayOku(kullanilan) ?? NaN,
        kampanyaliAylik: tutarOku(kampanyali) ?? NaN,
        taahhutsuzAylik: tutarOku(taahhutsuz) ?? NaN,
        cihazFayda: istege(cihaz),
        cihazTahsilEdilen: istege(tahsil),
      })
    : null;

  useAracOlayi(S.tool, CAYMA_YAYINDA && !!sonuc?.ok);

  const r = sonuc?.ok ? sonuc.deger : null;

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <div className="text-center mb-8">
        <div className="w-14 h-14 bg-[#e0f7fa] rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Scale className="w-7 h-7 text-[#0097a7]" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">{S.h1}</h1>
        <p className="text-gray-500">{S.giris}</p>
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl p-6 md:p-8 shadow-sm">
        <form className="grid sm:grid-cols-2 gap-5" onSubmit={(e) => e.preventDefault()} noValidate>
          <Alan
            label="Taahhüt süresi" value={sure} onChange={setSure} suffix="ay" mode="numeric"
            hint={`Taahhütnamenizde yazan toplam süre (1–${AZAMI_AY} ay).`}
          />
          <Alan
            label="Kullanılan ay" value={kullanilan} onChange={setKullanilan} suffix="ay" mode="numeric"
            hint="Taahhüt başından bugüne faturalanan ay sayısı."
          />
          <Alan
            label="Kampanyalı aylık fiyat" value={kampanyali} onChange={setKampanyali}
            hint="Taahhüt kapsamında ödediğiniz aylık tutar."
          />
          <Alan
            label="Taahhütsüz aylık fiyat" value={taahhutsuz} onChange={setTaahhutsuz}
            hint="Taahhütnamenizde ya da faturanızda yazan indirimsiz fiyat."
          />
          <Alan
            label="Cihaz / modem / kurulum bedeli" value={cihaz} onChange={setCihaz} optional
            hint="Taahhüt kapsamında size sağlanan cihaz ya da hizmetin toplam bedeli."
          />
          <Alan
            label="Bu bedelin ödediğiniz kısmı" value={tahsil} onChange={setTahsil} optional
            hint="Cihaz/kurulum için bugüne kadar faturalarınızda tahsil edilen toplam."
          />
        </form>
        <p className="text-xs text-gray-500 mt-4">{S.gizlilik}</p>

        <div className="mt-6 border-t border-gray-100 pt-5" aria-live="polite">
          {!sonuc && <p className="text-sm text-gray-500">Sonucu görmek için ilk dört alanı doldurun.</p>}

          {sonuc && !sonuc.ok && (
            <ul className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3 space-y-1" role="alert">
              {sonuc.hatalar.map((h) => <li key={h}>{h}</li>)}
            </ul>
          )}

          {r && (
            <div>
              <h2 className="text-base font-semibold text-gray-900 mb-1">Adım adım döküm</h2>
              <Satir label="Kalan ay" value={`${r.kalanAy} ay`} />
              <Satir label="Aylık indirim (taahhütsüz − kampanyalı)" value={tlYaz(r.aylikIndirim)} />
              <Satir label="Bugüne kadar sağlanan indirim toplamı" value={tlYaz(r.indirimToplam)} />
              <Satir label="Cihaz/kurulum bedelinin tahsil edilmemiş kısmı" value={tlYaz(r.cihazKalan)} />
              <Satir label="(a) Sağlanan fayda toplamı" value={tlYaz(r.saglananFayda)} />
              <Satir label="(b) Kalan ayların bedeli" value={tlYaz(r.kalanBedel)} />
              <Satir label="(c) Cayma bedeli üst sınırı — (a) ile (b)'den düşük olan" value={tlYaz(r.caymaBedeli)} strong />
              <p className="text-sm text-gray-600 mt-3">
                {r.belirleyen === "fayda" && "Sağlanan fayda toplamı (a) daha düşük olduğu için bu tutar esas alındı."}
                {r.belirleyen === "kalan" && "Kalan ayların bedeli (b) daha düşük olduğu için bu tutar esas alındı."}
                {r.belirleyen === "esit" && "İki tutar eşit."}
              </p>
            </div>
          )}
        </div>
      </div>

      <section className="mt-10">
        <h2 className="text-xl font-bold text-gray-900 mb-3">{S.formulBaslik}</h2>
        <ol className="list-decimal pl-5 space-y-1.5 text-sm text-gray-700">
          {S.formul.map((f) => <li key={f}>{f}</li>)}
        </ol>
        <h2 className="text-xl font-bold text-gray-900 mt-8 mb-2">Kaynak</h2>
        <p className="text-sm text-gray-600">
          {KAYNAK.ad}{KAYNAK.madde ? `, ${KAYNAK.madde}` : ""} — {KAYNAK.resmiGazete}.{" "}
          <a href={KAYNAK.url} rel="nofollow noopener" target="_blank" className="text-[#00838f] underline">
            Resmî Gazete metni
          </a>
        </p>
        <p className="text-sm font-semibold text-gray-800 mt-4 bg-amber-50 border border-amber-200 rounded-lg p-3">
          {ARAC_UYARI}
        </p>
      </section>

      <div className="mt-10">
        <HouseAd pageType="arac" slot={AD_SLOT.icerikAlti} hints={{ text: S.path }} />
      </div>
      <AdSlot slot="icerik" className="mt-6" />

      <Sss items={[...S.sss]} />
    </div>
  );
}
