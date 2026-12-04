import { DATA_ERROR_TEXT } from "@shared/copy";

/**
 * API isteği başarısız olduğunda (ağ hatası / 5xx) gösterilen kısa bildirim.
 * "Bulunamadı" ya da "0 sonuç" DEĞİLDİR: sayfa NotFound'a geçmez, başlık ve
 * robots etiketi değişmez (gerçek 404 için bkz. lib/api.ts isNotFound).
 */
export default function VeriHatasi({ className = "" }: { className?: string }) {
  return (
    <p role="status" data-veri-hatasi className={`text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 ${className}`}>
      {DATA_ERROR_TEXT}
    </p>
  );
}
