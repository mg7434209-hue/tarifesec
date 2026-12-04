import { Link } from "wouter";
import { useEffect } from "react";

export default function NotFound() {
  // Doğrudan istekte sunucu zaten gerçek 404 + noindex döner
  // (server/seo/render.ts). Buradaki noindex, SPA İÇİ gezinmeyle (durum kodu
  // olmadan) bu bileşene düşülen durum içindir: önceki sayfanın "index"
  // etiketi kalmasın.
  useEffect(() => {
    document.title = "Sayfa bulunamadı — tarifesec.net.tr";

    // Var olan robots etiketini geçici olarak değiştir; ikinci (çelişen)
    // etiket eklemek yerine eskisini geri koyuyoruz.
    const meta = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]');
    const previous = meta?.content ?? null;
    if (meta) meta.content = "noindex, follow";

    return () => {
      if (meta && previous !== null) meta.content = previous;
    };
  }, []);

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4">
      <h1 className="text-6xl font-bold text-gray-200 mb-4">404</h1>
      <p className="text-gray-600 mb-6">Bu sayfa bulunamadı.</p>
      <Link href="/" className="bg-[#0097a7] text-white px-5 py-2.5 rounded-lg font-medium hover:bg-[#00838f] transition-colors">
        Ana Sayfaya Dön
      </Link>
    </div>
  );
}
