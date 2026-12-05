import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Link } from "wouter";
import { Calculator, ArrowRight } from "lucide-react";
import { useSeo } from "@/lib/hooks";
import { track } from "@/lib/analytics";
import HouseAd from "@/components/HouseAd";
import { AD_SLOT } from "@shared/partners";
import AdSlot from "@/components/AdSlot";
import Sss from "@/components/Sss";
import NotFound from "@/pages/NotFound";
import {
  TAAHHUT_SAYFA as S, TAAHHUT_YAYINDA, ARAC_UYARI, DONEM_AY, AZAMI_AY,
  taahhutBitince, tutarOku, tlYaz,
} from "@shared/tools/taahhut";

/**
 * Hesaplama tarayıcıda yapılır; girilen rakamlar sunucuya GÖNDERİLMEZ.
 * Metin shared/tools/taahhut.ts'ten gelir (sunucu çıktısıyla aynı).
 */

/** Etiketli form alanı — iki araç sayfası ortak kullanır */
export function Alan({
  label, value, onChange, hint, suffix = "₺", mode = "decimal", placeholder, optional,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
  suffix?: string;
  mode?: "decimal" | "numeric";
  placeholder?: string;
  optional?: boolean;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-800 mb-1.5">
        {label}
        {optional && <span className="text-gray-400 font-normal"> (isteğe bağlı)</span>}
      </label>
      <div className="relative">
        <input
          id={id}
          type="text"
          inputMode={mode}
          autoComplete="off"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          aria-describedby={hint ? `${id}-ipucu` : undefined}
          className="w-full border border-gray-300 rounded-lg px-3 py-2.5 pr-12 text-base text-gray-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0097a7]/40 focus:border-[#0097a7]"
        />
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-gray-400 pointer-events-none">
          {suffix}
        </span>
      </div>
      {hint && <p id={`${id}-ipucu`} className="text-xs text-gray-500 mt-1">{hint}</p>}
    </div>
  );
}

/** Sonuç dökümündeki tek satır */
export function Satir({ label, value, strong }: { label: ReactNode; value: string; strong?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 py-2.5 ${strong ? "border-t border-gray-200 mt-1 pt-3" : ""}`}>
      <span className={`text-sm ${strong ? "font-semibold text-gray-900" : "text-gray-600"}`}>{label}</span>
      <span className={`tabular-nums whitespace-nowrap ${strong ? "text-xl font-bold text-[#00838f]" : "text-sm font-medium text-gray-900"}`}>
        {value}
      </span>
    </div>
  );
}

/** Ay alanı: boş → null, tam sayı değilse NaN (hesap fonksiyonu hata üretir) */
export const ayOku = (s: string): number | null => (s.trim() === "" ? null : /^\d+$/.test(s.trim()) ? Number(s.trim()) : NaN);

/** Geçerli ilk hesapta bir kez `tool_use` olayı */
export function useAracOlayi(tool: string, hesaplandi: boolean) {
  const sent = useRef(false);
  useEffect(() => {
    if (!hesaplandi || sent.current) return;
    sent.current = true;
    track("tool_use", { tool });
  }, [hesaplandi, tool]);
}

export default function TaahhutBitince() {
  // Bayrak kapalıyken aracın başlığı hiç yazılmaz (bkz. CaymaBedeli.tsx)
  if (!TAAHHUT_YAYINDA) return <NotFound />;
  return <TaahhutBitinceArac />;
}

function TaahhutBitinceArac() {
  const [kampanyali, setKampanyali] = useState("");
  const [taahhutsuz, setTaahhutsuz] = useState("");
  const [kalan, setKalan] = useState("");
  const [alternatif, setAlternatif] = useState("");

  useSeo({ title: `${S.title} | tarifesec.net.tr`, description: S.description, canonicalPath: S.path });

  const k = tutarOku(kampanyali);
  const t = tutarOku(taahhutsuz);
  const dolu = kampanyali.trim() !== "" && taahhutsuz.trim() !== "";
  const sonuc = dolu
    ? taahhutBitince({
        kampanyaliAylik: k ?? NaN,
        taahhutsuzAylik: t ?? NaN,
        kalanAy: ayOku(kalan),
        alternatifAylik: alternatif.trim() === "" ? null : tutarOku(alternatif) ?? NaN,
      })
    : null;

  useAracOlayi(S.tool, !!sonuc?.ok);

  const r = sonuc?.ok ? sonuc.deger : null;

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <div className="text-center mb-8">
        <div className="w-14 h-14 bg-[#e0f7fa] rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Calculator className="w-7 h-7 text-[#0097a7]" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">{S.h1}</h1>
        <p className="text-gray-500">{S.giris}</p>
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl p-6 md:p-8 shadow-sm">
        <form className="grid sm:grid-cols-2 gap-5" onSubmit={(e) => e.preventDefault()} noValidate>
          <Alan
            label="Kampanyalı aylık fiyat" value={kampanyali} onChange={setKampanyali}
            hint="Şu an faturanızda ödediğiniz aylık tutar."
          />
          <Alan
            label="Taahhütsüz aylık fiyat" value={taahhutsuz} onChange={setTaahhutsuz}
            hint="Sözleşmenizde ya da faturanızda yazan taahhütsüz (indirimsiz) fiyat."
          />
          <Alan
            label="Taahhüdün bitmesine kalan ay" value={kalan} onChange={setKalan}
            suffix="ay" mode="numeric" optional hint={`0–${AZAMI_AY} arası; taahhüt bittiyse 0.`}
          />
          <Alan
            label="Başka bir teklifin aylık fiyatı" value={alternatif} onChange={setAlternatif}
            optional hint="Yeni taahhüt ya da başka operatör teklifiyle karşılaştırmak için."
          />
        </form>
        <p className="text-xs text-gray-500 mt-4">{S.gizlilik}</p>

        <div className="mt-6 border-t border-gray-100 pt-5" aria-live="polite">
          {!sonuc && <p className="text-sm text-gray-500">Sonucu görmek için iki fiyatı girin.</p>}

          {sonuc && !sonuc.ok && (
            <ul className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3 space-y-1" role="alert">
              {sonuc.hatalar.map((h) => <li key={h}>{h}</li>)}
            </ul>
          )}

          {r && (
            <div>
              <h2 className="text-base font-semibold text-gray-900 mb-1">Sonuç</h2>
              <Satir label="Aylık fark (taahhütsüz − kampanyalı)" value={tlYaz(r.aylikFark)} />
              {r.artisYuzde !== null && (
                <Satir
                  label="Kampanyalı fiyata göre değişim"
                  value={`%${r.artisYuzde.toLocaleString("tr-TR")}`}
                />
              )}
              <Satir label={`${DONEM_AY} ay taahhütsüz fiyatla ödenecek toplam`} value={tlYaz(r.yillikTaahhutsuzToplam)} />
              {r.bitiseKadarOdenecek !== null && (
                <Satir label="Taahhüt bitene kadar kampanyalı fiyatla ödenecek toplam" value={tlYaz(r.bitiseKadarOdenecek)} />
              )}
              <Satir label={`${DONEM_AY} aylık ek maliyet`} value={tlYaz(r.yillikEkMaliyet)} strong />

              {r.aylikFark <= 0 && (
                <p className="text-sm text-gray-600 mt-3">
                  Girdiğiniz taahhütsüz fiyat kampanyalı fiyattan yüksek değil; bu rakamlarla ek maliyet oluşmuyor.
                </p>
              )}

              {r.alternatif && (
                <div className="mt-4 bg-[#e0f7fa]/60 border border-[#0097a7]/20 rounded-xl p-4">
                  <h3 className="text-sm font-semibold text-gray-900 mb-1">Diğer teklifle karşılaştırma</h3>
                  <Satir label="Taahhütsüz devam etmeye göre aylık fark" value={tlYaz(r.alternatif.aylikTasarruf)} />
                  <Satir label={`${DONEM_AY} aylık fark`} value={tlYaz(r.alternatif.yillikTasarruf)} />
                  <p className="text-xs text-gray-500 mt-1">
                    Artı değer, diğer teklifin taahhütsüz fiyattan o kadar ucuz olduğunu gösterir.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <section className="mt-10">
        <h2 className="text-xl font-bold text-gray-900 mb-3">{S.formulBaslik}</h2>
        <ol className="list-decimal pl-5 space-y-1.5 text-sm text-gray-700">
          {S.formul.map((f) => <li key={f}>{f}</li>)}
        </ol>
        <p className="text-sm text-gray-600 mt-4">{S.nereden}</p>
        <p className="text-sm font-semibold text-gray-800 mt-4 bg-amber-50 border border-amber-200 rounded-lg p-3">
          {ARAC_UYARI}
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-bold text-gray-900 mb-3">{S.secenekBaslik}</h2>
        <ul className="space-y-3">
          {S.secenekler.map((b) => (
            <li key={b.href}>
              <Link
                href={b.href}
                className="block bg-white border border-gray-200 rounded-xl p-4 hover:border-[#0097a7] transition-colors"
              >
                <span className="flex items-center gap-1.5 font-semibold text-[#00838f]">
                  {b.metin} <ArrowRight className="w-4 h-4 shrink-0" />
                </span>
                <span className="block text-sm text-gray-600 mt-1">{b.aciklama}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-10">
        <HouseAd pageType="arac" slot={AD_SLOT.icerikAlti} hints={{ text: S.path }} />
      </div>
      <AdSlot slot="icerik" className="mt-6" />

      <Sss items={[...S.sss]} />
    </div>
  );
}
