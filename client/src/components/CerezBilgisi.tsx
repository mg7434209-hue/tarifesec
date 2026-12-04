import { useEffect, useState } from "react";
import { Link } from "wouter";
import { Cookie, X } from "lucide-react";
import {
  adsEnabled,
  consentChoice,
  consentRequired,
  measurementEnabled,
  setConsent,
} from "@/lib/analytics";

const KEY = "tsec.cookieNotice";
const OPEN_EVENT = "tsec:cerez-tercihleri";

/**
 * Onay bandını yeniden açar (seçimi sonradan değiştirmek için).
 * Ölçüm/reklam tanımlı değilken değiştirilecek bir seçim yoktur; çağrı etkisizdir.
 */
export function openCerezTercihleri() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

/**
 * Footer'a konacak küçük "Çerez tercihleri" bağlantısı. Ölçüm ya da reklam
 * tanımlı DEĞİLSE hiçbir şey basmaz (seçim yokken düğme göstermek yanıltır).
 */
export function CerezTercihleriButonu({ className = "" }: { className?: string }) {
  if (!consentRequired()) return null;
  return (
    <button type="button" onClick={openCerezTercihleri} className={className}>
      Çerez tercihleri
    </button>
  );
}

/**
 * Çerez bandı — iki kip:
 *
 * 1) BİLGİLENDİRME (VITE_GA4_ID ve VITE_ADSENSE_CLIENT boş): site yalnızca
 *    ZORUNLU teknik çerez kullanır (ziyaretçi sayacı) — reklam veya izleme
 *    çerezi yoktur. Bu yüzden "kabul et / reddet" seçimi sunan bir onay duvarı
 *    gerekmez; ne yaptığımızı söyleyip yoldan çekiliriz.
 *
 * 2) ONAY (ikisinden biri tanımlı): ölçüm/reklam çerezi ancak ziyaretçi
 *    "Kabul et" derse yüklenir. İki düğme EŞİT görünürlüktedir; seçim
 *    localStorage'da tutulur ve "Çerez tercihleri" ile değiştirilebilir.
 *    Bu kipte "reklam veya izleme çerezi yoktur" cümlesi YAZILMAZ (yanlış olur).
 */
export default function CerezBilgisi() {
  const consentMode = consentRequired();
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (consentMode) {
      if (consentChoice() === null) setShow(true);
      const open = () => setShow(true);
      window.addEventListener(OPEN_EVENT, open);
      return () => window.removeEventListener(OPEN_EVENT, open);
    }
    try {
      if (!localStorage.getItem(KEY)) setShow(true);
    } catch {
      /* depolama kapalıysa gösterme */
    }
  }, [consentMode]);

  if (!show) return null;

  if (consentMode) {
    const sec = (granted: boolean) => {
      setConsent(granted);
      setShow(false);
    };
    const amac = [measurementEnabled() && "ölçüm (Google Analytics)", adsEnabled() && "reklam (Google AdSense)"]
      .filter(Boolean)
      .join(" ve ");
    const btn =
      "text-sm font-semibold px-4 py-2 rounded-lg border border-[#0097a7] text-[#0097a7] bg-white hover:bg-[#e0f7fa] min-w-[104px]";
    return (
      <div
        role="region"
        aria-label="Çerez tercihleri"
        className="fixed bottom-0 inset-x-0 z-50 p-3 sm:p-4"
      >
        <div className="max-w-3xl mx-auto bg-white border border-gray-200 shadow-lg rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex items-start gap-3 flex-1">
            <Cookie className="w-5 h-5 text-[#0097a7] flex-shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-sm text-gray-600">
              Ziyaretçi sayımı için zorunlu bir teknik çerez kullanılır. İzin verirseniz
              ayrıca {amac} çerezleri kullanılır; reddederseniz bunlar yüklenmez.{" "}
              <Link href="/cerez-politikasi" className="text-[#0097a7] underline">
                Ayrıntılar
              </Link>
            </p>
          </div>
          <div className="flex gap-2 flex-shrink-0 justify-end">
            <button type="button" onClick={() => sec(false)} className={btn}>
              Reddet
            </button>
            <button type="button" onClick={() => sec(true)} className={btn}>
              Kabul et
            </button>
          </div>
        </div>
      </div>
    );
  }

  const dismiss = () => {
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      /* yoksay */
    }
    setShow(false);
  };

  return (
    <div
      role="region"
      aria-label="Çerez bilgilendirmesi"
      className="fixed bottom-0 inset-x-0 z-50 p-3 sm:p-4"
    >
      <div className="max-w-3xl mx-auto bg-white border border-gray-200 shadow-lg rounded-xl p-4 flex items-start gap-3">
        <Cookie className="w-5 h-5 text-[#0097a7] flex-shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-sm text-gray-600 flex-1">
          Bu sitede yalnızca ziyaretçi sayımı için zorunlu bir teknik çerez
          kullanılır. Reklam veya izleme çerezi yoktur.{" "}
          <Link href="/cerez-politikasi" className="text-[#0097a7] underline">
            Ayrıntılar
          </Link>
        </p>
        <button
          onClick={dismiss}
          className="text-sm font-semibold text-[#0097a7] hover:text-[#00838f] px-2 py-1 flex-shrink-0"
          aria-label="Bilgilendirmeyi kapat"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
