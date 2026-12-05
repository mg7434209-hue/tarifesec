import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "./App";
import ErrorBoundary from "./components/ErrorBoundary";
import { initAnalytics, initOutboundTracking } from "./lib/analytics";
import { isNotFound } from "./lib/api";
import "./index.css";

const queryClient = new QueryClient({
  defaultOptions: {
    // 5 dk cache. Gerçek 404 yeniden denenmez; ağ/5xx hatası bir kez denenir.
    queries: { retry: (count, err) => !isNotFound(err) && count < 1, staleTime: 1000 * 60 * 5 },
  },
});

// Ölçüm: VITE_GA4_ID boşsa ya da ziyaretçi onay vermediyse hiçbir şey yüklenmez.
// Dış bağlantı tıklamaları için belge düzeyinde TEK dinleyici (yalnız alan adı).
initAnalytics();
initOutboundTracking();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {/*
      DIŞ hata sınırı: Layout (header, footer, ziyaretçi sayacı) App.tsx'teki
      iç sınırın DIŞINDA kalıyor; orada çıkan bir hata tüm ağacı söküp sayfayı
      bembeyaz bırakırdı. İç sınır sayfa hatalarını izole eder (header/footer
      ayakta kalır), dış sınır ise son güvenlik ağıdır.
    */}
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </ErrorBoundary>
  </StrictMode>
);
