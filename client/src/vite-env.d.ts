/// <reference types="vite/client" />

/**
 * VITE_* değişkenleri BUILD anında pakete gömülür (çalışma zamanında okunmaz).
 * Railway'de servis değişkeni olarak tanımlanmalı ve değişince YENİDEN DERLEME
 * gerekir. Hepsi isteğe bağlıdır; boşken ilgili özellik tamamen kapalıdır.
 */
interface ImportMetaEnv {
  readonly VITE_GA4_ID?: string;
  readonly VITE_ADSENSE_CLIENT?: string;
  readonly VITE_ADSENSE_SLOT_ICERIK?: string;
  readonly VITE_ADSENSE_SLOT_LISTE?: string;
  readonly VITE_ADSENSE_SLOT_SONUC?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
