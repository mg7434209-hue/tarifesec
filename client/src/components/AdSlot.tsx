import { useEffect, useRef, useState } from "react";
import { adsenseClient, hasConsent, onConsentChange } from "@/lib/analytics";

/**
 * AdSense reklam alanı (yer tutucu).
 *
 *  - `VITE_ADSENSE_CLIENT` ya da ilgili alan kimliği TANIMLI DEĞİLSE hiçbir
 *    şey basmaz: boş kutu yok, yer kayması yok, betik yok.
 *  - Tanımlıysa bile ziyaretçi ONAY VERMEDEN betik yüklenmez ve alan çizilmez.
 *  - Çizildiğinde yükseklik ayrılmıştır ve görünür "Reklam" etiketi taşır.
 *
 * Alan kimlikleri TEK TABLODA (aşağıda), build değişkenlerinden gelir; koda
 * kimlik yazılmaz. Yeni alan = tabloya satır + .env.example'a değişken.
 */
const SLOTS = {
  icerik: (import.meta.env.VITE_ADSENSE_SLOT_ICERIK ?? "").trim(),
  liste: (import.meta.env.VITE_ADSENSE_SLOT_LISTE ?? "").trim(),
  sonuc: (import.meta.env.VITE_ADSENSE_SLOT_SONUC ?? "").trim(),
} as const;

export type AdSlotName = keyof typeof SLOTS;

const SCRIPT_ID = "adsbygoogle-js";

function loadScript(client: string) {
  if (document.getElementById(SCRIPT_ID)) return;
  const s = document.createElement("script");
  s.id = SCRIPT_ID;
  s.async = true;
  s.crossOrigin = "anonymous";
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`;
  document.head.appendChild(s);
}

export default function AdSlot({
  slot,
  format = "auto",
  className = "",
}: {
  slot: AdSlotName;
  format?: "auto" | "rectangle" | "horizontal" | "fluid";
  className?: string;
}) {
  const client = adsenseClient();
  const slotId = /^\d+$/.test(SLOTS[slot] ?? "") ? SLOTS[slot] : "";
  const enabled = client !== "" && slotId !== "";

  const [consent, setConsentState] = useState(false);
  const pushed = useRef(false);

  useEffect(() => {
    if (!enabled) return;
    setConsentState(hasConsent());
    return onConsentChange(() => setConsentState(hasConsent()));
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !consent || pushed.current) return;
    pushed.current = true;
    loadScript(client);
    try {
      const w = window as unknown as { adsbygoogle?: unknown[] };
      (w.adsbygoogle = w.adsbygoogle ?? []).push({});
    } catch {
      /* reklam engelleyici vb. — sessiz geç */
    }
  }, [enabled, consent, client]);

  if (!enabled || !consent) return null;

  return (
    <aside aria-label="Reklam" className={`min-h-[280px] md:min-h-[200px] ${className}`}>
      <div className="text-[10px] uppercase tracking-wide text-gray-500 mb-1">Reklam</div>
      <ins
        className="adsbygoogle block"
        style={{ display: "block" }}
        data-ad-client={client}
        data-ad-slot={slotId}
        data-ad-format={format}
        data-full-width-responsive="true"
      />
    </aside>
  );
}
