import { Link, useLocation } from "wouter";
import { useEffect } from "react";
import { NOT_FOUND, ROBOTS_INDEX } from "@shared/copy";
import { useSeo } from "@/lib/hooks";

/**
 * 404 — başlık, H1, metin ve bağlantılar sunucunun bastığı 404 gövdesiyle
 * AYNIDIR (shared/copy.ts NOT_FOUND; server/seo/render.ts).
 */
export default function NotFound() {
  // Doğrudan istekte sunucu zaten gerçek 404 + noindex döner
  // (server/seo/render.ts). Buradaki noindex, SPA İÇİ gezinmeyle (durum kodu
  // olmadan) bu bileşene düşülen durum içindir: önceki sayfanın "index"
  // etiketi kalmasın.
  //
  // Başlık, açıklama, og:title/og:description ve canonical + og:url de SSR 404
  // çıktısıyla AYNI duruma getirilir (render.ts: canonical = istenen adres);
  // önceki sayfanın canonical'ı/açıklaması 404'te kalmaz. Geri dönüldüğünde
  // hedef sayfa kendi useSeo'suyla hepsini yeniden yazar.
  const [path] = useLocation();
  useSeo({ title: NOT_FOUND.title, description: NOT_FOUND.description, canonicalPath: path });

  useEffect(() => {

    // Var olan robots etiketini değiştir (ikinci, çelişen etiket eklenmez).
    // Ayrılırken "önceki değer" GERİ YAZILMAZ: doğrudan açılan 404'te önceki
    // değer sunucunun bastığı noindex'tir ve gidilen normal sayfada kalırdı.
    // Varsayılan indeksli değere dönülür; kendi noindex'ini yazan sayfa
    // (Admin, boş Blog) etkisini bu temizlikten SONRA çalıştırır.
    const meta = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (meta) meta.content = "noindex, follow";

    return () => {
      if (meta) meta.content = ROBOTS_INDEX;
    };
  }, []);

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4">
      <h1 className="text-3xl font-bold text-gray-900 mb-3">{NOT_FOUND.h1}</h1>
      <p className="text-gray-600 mb-6">{NOT_FOUND.text}</p>
      <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm">
        {NOT_FOUND.links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="text-[#0097a7] font-medium hover:underline">{l.label}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
