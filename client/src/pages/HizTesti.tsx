import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import {
  Zap, Download, Upload, Activity, RotateCcw, Loader2, Waves, Gauge, Share2, Check,
} from "lucide-react";
import { fetchSpeedStats } from "@/lib/api";
import { useSpeedTest, hizYorumu, hizBaglantilari, HIZ_YORUM } from "@/lib/useSpeedTest";
import { useRouteSeo } from "@/lib/hooks";
import SpeedGauge from "@/components/SpeedGauge";
import HouseAd from "@/components/HouseAd";
import AdSlot from "@/components/AdSlot";
import Sss from "@/components/Sss";
import { FAQ } from "@shared/faq";
import { rate, pingRate, type Phase } from "@/lib/speedtest";

const TONE: Record<string, string> = {
  bad: "text-red-600 bg-red-50 border-red-200",
  ok: "text-amber-600 bg-amber-50 border-amber-200",
  good: "text-[#0097a7] bg-[#e0f7fa] border-[#0097a7]/30",
  great: "text-green-700 bg-green-50 border-green-200",
};

const PHASE_TEXT: Record<Phase, string> = {
  idle: "",
  ping: "Gecikme ölçülüyor…",
  download: "İndirme hızı ölçülüyor…",
  upload: "Yükleme hızı ölçülüyor…",
  done: "",
};

function Metrik({
  icon: Icon, label, value, unit, tone,
}: {
  icon: typeof Download; label: string; value: string; unit: string; tone?: string;
}) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4 text-center">
      <Icon className="w-4 h-4 text-[#0097a7] mx-auto mb-1.5" />
      <div className="text-xl font-bold text-gray-900 tabular-nums">{value}</div>
      <div className="text-xs text-gray-500 mb-1.5">{label} ({unit})</div>
      {tone && (
        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${TONE[tone.split("|")[1]]}`}>
          {tone.split("|")[0]}
        </span>
      )}
    </div>
  );
}

export default function HizTesti() {
  const { phase, progress, result, error, running, gaugeValue, run, stop } = useSpeedTest("sayfa");
  const [copied, setCopied] = useState(false);

  const { data: stats } = useQuery({ queryKey: ["speedstats"], queryFn: fetchSpeedStats });

  useRouteSeo("/hiz-testi");

  const paylas = () => {
    if (!result) return;
    const text =
      `İnternet hız testim: ${result.download.toFixed(1)} Mbps indirme, ` +
      `${result.upload.toFixed(1)} Mbps yükleme, ${Math.round(result.ping)} ms ping ` +
      `— tarifesec.net.tr/hiz-testi`;
    if (navigator.share) {
      void navigator.share({ text }).catch(() => {});
    } else {
      void navigator.clipboard?.writeText(text).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      });
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <div className="text-center mb-8">
        <div className="w-14 h-14 bg-[#e0f7fa] rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Zap className="w-7 h-7 text-[#0097a7]" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">İnternet Hız Testi</h1>
        <p className="text-gray-500">
          Paralel bağlantılarla gerçek hattınızı ölçer — kurulum ve üyelik gerekmez.
        </p>
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl p-6 md:p-8 shadow-sm">
        <SpeedGauge
          value={gaugeValue}
          active={running}
          label={phase === "upload" ? "Yükleme" : "İndirme"}
        />

        <p className="text-sm text-gray-500 text-center h-5 mb-4">{PHASE_TEXT[phase]}</p>

        {running && (
          <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden mb-6">
            <div
              className="h-full bg-[#0097a7] transition-[width] duration-200"
              style={{ width: `${Math.min(progress, 100)}%` }}
            />
          </div>
        )}

        {result && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
              <Metrik
                icon={Download} label="İndirme" unit="Mbps"
                value={result.download.toFixed(1)}
                tone={`${rate(result.download).label}|${rate(result.download).tone}`}
              />
              <Metrik
                icon={Upload} label="Yükleme" unit="Mbps"
                value={result.upload.toFixed(1)}
                tone={`${rate(result.upload).label}|${rate(result.upload).tone}`}
              />
              <Metrik
                icon={Activity} label="Ping" unit="ms"
                value={String(Math.round(result.ping))}
                tone={`${pingRate(result.ping).label}|${pingRate(result.ping).tone}`}
              />
              <Metrik
                icon={Waves} label="Jitter" unit="ms"
                value={result.jitter.toFixed(1)}
              />
            </div>

            <div className="flex items-center justify-between text-xs text-gray-500 border-t border-gray-100 pt-4 mb-2">
              <span className="flex items-center gap-1.5">
                <Gauge className="w-3.5 h-3.5" />
                Bağlantı kararlılığı: <strong className="text-gray-700">%{result.stability}</strong>
              </span>
              <button onClick={paylas} className="inline-flex items-center gap-1.5 hover:text-gray-900">
                {copied ? <><Check className="w-3.5 h-3.5" /> Kopyalandı</> : <><Share2 className="w-3.5 h-3.5" /> Sonucu paylaş</>}
              </button>
            </div>
          </>
        )}

        {error && <p className="text-sm text-red-600 text-center mb-4" role="alert">{error}</p>}

        <button
          onClick={running ? stop : run}
          className="w-full flex items-center justify-center gap-2 bg-[#0097a7] hover:bg-[#00838f] text-white font-semibold py-3.5 rounded-xl transition-colors mt-2"
        >
          {running ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Durdur</>
          ) : result ? (
            <><RotateCcw className="w-4 h-4" /> Tekrar Test Et</>
          ) : (
            <><Zap className="w-4 h-4" /> Testi Başlat</>
          )}
        </button>
      </div>

      {result && stats && stats.total > 3 && (
        <div className="mt-4 bg-[#e0f7fa]/50 border border-[#0097a7]/20 rounded-xl p-4 text-sm text-gray-700">
          Bu sitede yapılan <strong>{stats.total.toLocaleString("tr-TR")}</strong> testin
          ortalaması <strong>{stats.avgDownload} Mbps</strong>.{" "}
          {result.download >= stats.avgDownload ? (
            "Bağlantınız ortalamanın üzerinde. 👍"
          ) : (
            <>
              Bağlantınız ortalamanın altında —{" "}
              <Link href="/paket-karsilastir" className="text-[#0097a7] font-semibold underline">
                daha hızlı paketleri karşılaştırın
              </Link>
              .
            </>
          )}
        </div>
      )}

      {result && (
        <>
          {/* Sonucun sade yorumu — eşikler lib/useSpeedTest.ts HIZ_YORUM tablosunda */}
          <section className="mt-6 bg-white border border-gray-200 rounded-2xl p-5" aria-labelledby="sonuc-yorum">
            <h2 id="sonuc-yorum" className="font-semibold text-gray-900 mb-2">Bu sonuç ne anlama geliyor?</h2>
            <ul className="text-sm text-gray-600 space-y-1.5 list-disc pl-5">
              <li>{hizYorumu(result).download}</li>
              <li>{hizYorumu(result).upload}</li>
              <li>{hizYorumu(result).ping}</li>
            </ul>
            <p className="text-xs text-gray-400 mt-3">
              Tek ölçüm anlık durumu gösterir; günün farklı saatlerinde ve kabloyla tekrarlamak daha doğru fikir verir.
            </p>
            <h3 className="font-semibold text-gray-900 text-sm mt-4 mb-2">İlgili sayfalar</h3>
            <ul className="grid gap-x-4 gap-y-1.5 sm:grid-cols-2 text-sm">
              {hizBaglantilari(result).map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-[#0097a7] font-medium underline">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <div className="mt-6">
            <HouseAd
              pageType="hiz-testi"
              slot="sonuc"
              hints={
                result.download < HIZ_YORUM.limits.slowDownload
                  ? { text: "yavaş internet altyapısız kablosuz" }
                  : undefined
              }
            />
          </div>
          <AdSlot slot="sonuc" className="mt-6" />
        </>
      )}

      <div className="mt-8 text-sm text-gray-500 space-y-2">
        <h2 className="font-semibold text-gray-900">Ölçüm nasıl yapılıyor?</h2>
        <p>
          Test, kendi sunucumuza <strong>4 paralel bağlantı</strong> açar. Tek bağlantıyla
          yapılan ölçümler yüksek hızlı hatlarda gerçeğin altında çıkar; paralel akış
          hattın tamamını doldurur.
        </p>
        <p>
          İlk 0,8 saniye <strong>hesaba katılmaz</strong> (bağlantı kurulumu ve TCP yavaş
          başlangıcı). Sonuç, kararlı ölçüm pencerelerinin <strong>medyanıdır</strong> —
          anlık zirve değil, sürekli elde edebildiğiniz hız.
        </p>
        <p className="text-xs text-gray-400">
          En doğru sonuç için kabloyla bağlanın, diğer indirmeleri durdurun ve VPN'i kapatın.
          Wi-Fi üzerinden yapılan ölçümler mesafe ve duvar sayısına göre düşük çıkabilir.
        </p>
      </div>

      <Sss items={FAQ["/hiz-testi"] ?? []} />
    </div>
  );
}
