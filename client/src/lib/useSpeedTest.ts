import { useCallback, useRef, useState } from "react";
import { saveSpeedResult } from "@/lib/api";
import { track } from "@/lib/analytics";
import { measurePing, measureDownload, measureUpload, type Phase, type Result } from "@/lib/speedtest";

/**
 * Hız testi durumu — /hiz-testi sayfası ve ana sayfadaki kart AYNI kancayı
 * kullanır (ölçüm mantığı tek yerde).
 *
 * Test YALNIZ kullanıcı düğmeye basınca başlar: kendiliğinden başlatmak hem
 * ziyaretçinin mobil paketini hem sunucu trafiğini yakar, hem de sayfa
 * açılışını (Core Web Vitals) bozar.
 */
export function useSpeedTest(source: "sayfa" | "anasayfa") {
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState(0);
  const [live, setLive] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const run = useCallback(async () => {
    const controller = new AbortController();
    abortRef.current = controller;
    setError(null);
    setResult(null);
    setLive(0);

    try {
      setPhase("ping");
      setProgress(0);
      const { ping, jitter } = await measurePing(controller.signal, setProgress);

      setPhase("download");
      setProgress(0);
      setLive(0);
      const dl = await measureDownload(controller.signal, (mbps, p) => {
        setLive(mbps);
        setProgress(p);
      });
      // Hiç veri gelmediyse (kapasite/kota dolu veya bağlantı koptu) 0 Mbps
      // sonucu göstermek yanıltıcı olur — hata olarak bildir.
      if (dl.mbps <= 0) throw new Error("no-data");

      setPhase("upload");
      setProgress(0);
      setLive(0);
      const ul = await measureUpload(controller.signal, (mbps, p) => {
        setLive(mbps);
        setProgress(p);
      });

      const r: Result = {
        download: dl.mbps,
        upload: ul.mbps,
        ping,
        jitter,
        stability: dl.stability,
        samples: { download: dl.samples, upload: ul.samples },
      };
      setResult(r);
      setPhase("done");

      saveSpeedResult({
        downloadSpeed: Math.round(dl.mbps),
        uploadSpeed: Math.round(ul.mbps),
        ping: Math.round(ping),
        source,
      });
      // Ölçüm olayı: yuvarlanmış sayılar; IP ya da kişisel veri yok.
      // Onay/kimlik yoksa track() hiçbir şey yapmaz.
      track("speedtest_complete", {
        download_mbps: Math.round(dl.mbps),
        upload_mbps: Math.round(ul.mbps),
        ping_ms: Math.round(ping),
        source,
      });
    } catch (e) {
      setPhase("idle");
      if ((e as Error).name === "AbortError") return;
      setError(
        (e as Error).message === "no-data"
          ? "Ölçüm yapılamadı: test sunucusu şu an yoğun olabilir. Biraz sonra tekrar deneyin."
          : "Test tamamlanamadı. Bağlantınızı kontrol edip tekrar deneyin."
      );
    }
  }, [source]);

  const stop = useCallback(() => abortRef.current?.abort(), []);
  const running = phase === "ping" || phase === "download" || phase === "upload";
  const gaugeValue = running && phase !== "ping" ? live : result?.download ?? 0;

  return { phase, progress, live, result, error, running, gaugeValue, run, stop };
}

// ─── Sonucun sade Türkçe yorumu ──────────────────────────────────────────────

/**
 * Yorum eşikleri — TEK TABLO. /hiz-testi sayfası ve ana sayfa kartı buradan
 * okur. Her satır "değer < max" iken geçerlidir (ping'de "değer <= max").
 * Metinler genel kullanım ölçüsüdür; kesinlik iddiası taşımaz ("genellikle").
 */
export const HIZ_YORUM = {
  download: [
    { max: 10, text: "İndirme hızı düşük: gezinme, mesajlaşma ve tek ekranda standart çözünürlükte video için genellikle yeter; HD yayın ve görüntülü görüşme aynı anda zorlanabilir." },
    { max: 25, text: "İndirme hızı tek kişilik HD video ve görüntülü görüşme için genellikle yeterli; birkaç cihaz aynı anda kullanıldığında yavaşlama hissedilebilir." },
    { max: 50, text: "İndirme hızı bir-iki kişilik ev için genellikle yeterli: Full HD yayın, uzaktan çalışma ve çevrimiçi ders birlikte yürür." },
    { max: 100, text: "İndirme hızı çok cihazlı bir ev için genellikle yeterli: 4K yayın, uzaktan çalışma ve oyun aynı anda rahat kullanılır." },
    { max: Infinity, text: "İndirme hızı yüksek: kalabalık bir evde birden çok 4K yayın ve büyük dosya indirmeleri için genellikle fazlasıyla yeter." },
  ],
  upload: [
    { max: 3, text: "Yükleme hızı düşük: görüntülü görüşmede görüntünüz bozulabilir, büyük dosya göndermek uzun sürer." },
    { max: 10, text: "Yükleme hızı görüntülü görüşme ve günlük dosya paylaşımı için genellikle yeterli." },
    { max: Infinity, text: "Yükleme hızı bulut yedekleme, büyük dosya gönderimi ve canlı yayın için genellikle yeterli." },
  ],
  ping: [
    { max: 30, text: "Gecikme (ping) düşük: çevrimiçi oyun ve görüntülü görüşme için uygun." },
    { max: 80, text: "Gecikme (ping) günlük kullanım için yeterli; rekabetçi çevrimiçi oyunlarda hissedilebilir." },
    { max: Infinity, text: "Gecikme (ping) yüksek: çevrimiçi oyunda ve görüntülü görüşmede takılma hissedilebilir." },
  ],
  /** İlgili sayfa önerilerinde kullanılan sınırlar */
  limits: { slowDownload: 30, midDownload: 90, highPing: 60 },
} as const;

type Olcum = Pick<Result, "download" | "upload" | "ping">;

/** Sonucu üç kısa cümleyle yorumlar: indirme, yükleme, gecikme. */
export function hizYorumu(r: Olcum): { download: string; upload: string; ping: string } {
  return {
    download: HIZ_YORUM.download.find((t) => r.download < t.max)!.text,
    upload: HIZ_YORUM.upload.find((t) => r.upload < t.max)!.text,
    ping: HIZ_YORUM.ping.find((t) => r.ping <= t.max)!.text,
  };
}

/**
 * Sonuca göre ilgili sayfa ve rehber bağlantıları. YALNIZ var olan rotalar:
 * shared/landings.ts yolları ve drizzle/seed-posts.ts slug'ları.
 */
export function hizBaglantilari(r: Olcum): { href: string; label: string }[] {
  const { slowDownload, midDownload, highPing } = HIZ_YORUM.limits;
  const out: { href: string; label: string }[] = [];
  if (r.download < slowDownload) {
    out.push({ href: "/internet/fiber", label: "Fiber internet paketleri" });
    out.push({ href: "/internet/kablosuz", label: "Fiber yoksa: kablosuz internet seçenekleri" });
    out.push({ href: "/blog/wifi-hizi-nasil-artirilir", label: "Wi-Fi hızı nasıl artırılır?" });
  } else if (r.download < midDownload) {
    out.push({ href: "/internet/100-mbps", label: "100 Mbps internet paketleri" });
    out.push({ href: "/blog/wifi-hizi-nasil-artirilir", label: "Wi-Fi hızı nasıl artırılır?" });
  } else {
    out.push({ href: "/internet/en-ucuz", label: "En ucuz internet paketleri" });
  }
  if (r.ping > highPing) out.push({ href: "/blog/ping-nasil-dusurulur", label: "Ping nasıl düşürülür?" });
  out.push({ href: "/blog/kac-mbps-internet-yeterli", label: "Kaç Mbps internet yeterli?" });
  out.push({ href: "/blog/internet-hiz-testi-nasil-yapilir", label: "Hız testi nasıl doğru yapılır?" });
  out.push({ href: "/paket-karsilastir", label: "Tüm internet paketlerini karşılaştır" });
  return out;
}
