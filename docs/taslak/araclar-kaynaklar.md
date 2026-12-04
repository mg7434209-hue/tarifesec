# Hesaplama araçları — kaynaklar ve doğrulama durumu

> Erişim tarihi: 2026-12-05 (araştırma oturumu 4 Ara 2026).
> Kod: `shared/tools/cayma.ts`, `shared/tools/taahhut.ts`, `server/seo/tools.ts`.

## Özet

| Araç | Yol | Çekirdek formül | Doğrulama düzeyi | Yayın |
|---|---|---|---|---|
| Cayma bedeli | `/cayma-bedeli-hesaplama` | min(sağlanan faydanın tahsil edilmemiş kısmı, kalan ayların bedeli) | **[DOĞRULA]** — yalnız ikincil kaynak; madde numarası çelişkili | **KAPALI** (`CAYMA_YAYINDA = false`) |
| Taahhüt bitince | `/taahhut-bitince-ne-oderim` | taahhütsüz − kampanyalı; × 12 | Hukuki iddia yok, saf aritmetik | AÇIK (`TAAHHUT_YAYINDA = true`) |

## Neden birincil kaynak doğrulanamadı

Oturumun ağ izin listesi `www.mevzuat.gov.tr` ve `www.resmigazete.gov.tr`
adreslerini çözmedi (`getaddrinfo ENOTFOUND`). İki resmî host da başarısız
olunca başka site denenmedi. Aşağıdaki her şey arama motoru sonuç özetlerinden
(hukuk bürosu yazıları, mevzuat aynaları) gelir; resmî metnin kendisi
OKUNMADI. Şefin yapması gereken: bu iki hostu izin listesine almak ya da
metni dosya olarak repoya koymak.

## Araç 1 — Cayma bedeli

### İddia edilen kural [DOĞRULA]

Taahhüt süresi dolmadan abonenin feshinde aboneden istenebilecek tutar, fesih
tarihine kadar aboneye sağlanan **indirim, cihaz veya diğer faydaların
bedellerinin tahsil edilmemiş kısmının toplamı** ile sınırlıdır. Taahhüt
sonuna kadar tahsil edilecek bedellerin **henüz tahakkuk etmemiş kısmının
toplamı** bu tutardan düşükse, **abone lehine olan (düşük) tutar** alınır.

Koddaki karşılığı (`caymaBedeli()`):

```
a = (taahhütsüz aylık − kampanyalı aylık) × kullanılan ay
    + (cihaz/fayda bedeli − bunun tahsil edilen kısmı)
b = (taahhüt süresi − kullanılan ay) × kampanyalı aylık
cayma bedeli = min(a, b)
```

### Kaynak künyesi

- **Mevzuat:** Elektronik Haberleşme Sektörüne İlişkin Tüketici Hakları
  Yönetmeliği (BTK). Resmî Gazete **28/10/2017, sayı 30224** — iki ikincil
  kaynakta aynı (aile.gov.tr mevzuat sayfası özeti; arama sonucundaki
  resmigazete adresi). Birincil metin açılamadı. **[DOĞRULA]**
  - https://www.resmigazete.gov.tr/eskiler/2017/10/20171028-11.htm (açılamadı)
  - mevzuat.gov.tr konsolide metni (MevzuatNo bilinmiyor) **[DOĞRULA]**
- **Madde numarası: ÇELİŞKİLİ [DOĞRULA].** Bir hukuk bürosu yazısının özeti
  kuralı "BTK Tüketici Hakları Yönetmeliği m.12/5" olarak veriyor; aynı kural
  genel Abonelik Sözleşmeleri Yönetmeliği için "m.16" olarak anılıyor. BTK
  yönetmeliğindeki "Taahhütlü abonelikler" maddesinin numarası ve fıkrası
  resmî metinden teyit edilmeden sayfaya YAZILMADI (`KAYNAK.madde = null`).
- **Paralel genel düzenleme:** Abonelik Sözleşmeleri Yönetmeliği (Ticaret
  Bakanlığı), RG **24/1/2015, sayı 29246**, taahhütlü aboneliklere ilişkin
  madde (ikincil kaynaklarda m.16). Görev tanımındaki "Taahhütlü Abonelik
  Sözleşmeleri Yönetmeliği" adında ayrı bir yönetmelik BULUNAMADI; ilgili
  düzenleme bu yönetmelik görünüyor. **[DOĞRULA]**
- **Olası güncel değişiklik [DOĞRULA]:** arama sonuçlarında BTK yönetmeliğine
  ilişkin 11/06/2026 tarihli bir değişikliğe ve 15/6/2026 yürürlük tarihli bir
  kurul kararına atıf var. İçerikleri ve taahhüt maddesine etkileri
  bilinmiyor. Yayından önce GÜNCEL konsolide metne bakılmalı.

### İkincil kaynaklar (yalnız arama özeti görüldü)

- kulacoglu.av.tr — "Abonelik sözleşmesinin feshi ve haksız abonelik ücretleri": "düşük olan" ölçütü, BTK yönetmeliğinin aynı ölçütü benimsediği
- librumhukuk.com — "Taahhütlü aboneliklerde cayma bedeli": iki tutarın düşüğü; BTK m.12/5 atfı
- harbiyehukuk.com, hukukcularevi.com, baykal.av.tr — tahsil edilmemiş indirim/cihaz bedeli sınırı
- tuketici.ticaret.gov.tr "Abonelik sözleşmeleri hakkında bilgilendirme" — "tüketici lehine olan tutar" (genel yönetmelik için)

"İkincil doğrulama" değerlendirmesi: kuralın ÖZÜ (iki tutardan düşüğü) birden
çok bağımsız ikincil kaynakta tutarlı; ancak **madde numarası uyuşmuyor**,
dolayısıyla görevdeki "iki bağımsız ikincil kaynak + uyuşan madde numarası"
eşiği de KARŞILANMADI.

### Açık kalan noktalar [DOĞRULA]

1. BTK yönetmeliğindeki maddenin numarası, fıkrası ve güncel metni.
2. (b) kolunun kapsamı: "taahhüt sonuna kadar tahsil edilecek bedeller" yalnız
   aylık hizmet bedeli mi, kalan cihaz taksitlerini de içerir mi? Kod yalnız
   kalan ay × kampanyalı aylık fiyat alıyor.
3. (a) kolunda "indirim"in tanımı: taahhütsüz tarife ile kampanyalı fiyat farkı
   mı, taahhütnamede ayrıca yazan indirim tutarı mı?
4. Yerleşim yeri değişikliği / hizmetin yeni adreste aynı nitelikte
   sunulamaması hâlinde bedelsiz fesih: genel yönetmelik için ikincil kaynakta
   geçiyor; BTK yönetmeliğindeki karşılığı doğrulanamadı. Sayfa metnine ve
   SSS'ye BU YÜZDEN YAZILMADI.
5. Hız taahhüdünün karşılanmaması hâlinde cezasız fesih (2022 değişikliği,
   basın haberleri): doğrulanamadı, sayfaya yazılmadı.
6. Azami taahhüt süresi (ikincil kaynakta 24 ay): doğrulanamadı; kod yalnız
   yazım hatası için 120 ay üst sınırı kullanır, hukuki sınır iddia etmez.

### Yayına açma adımları

1. Resmî metni oku; yukarıdaki 1–3'ü teyit et, gerekirse `caymaBedeli()` ve
   `CAYMA_SAYFA.formul` / `sss` metnini düzelt.
2. `shared/tools/cayma.ts`: `KAYNAK.madde` (ör. "madde N, fıkra M"),
   `KAYNAK.url` (mevzuat.gov.tr konsolide adresi), `KAYNAK.dogrulandi = true`.
3. `CAYMA_YAYINDA = true` → rota + sitemap kaydı kendiliğinden açılır.
4. `npx tsx --test tests/araclar.test.ts` (kaynak doğrulanmadan bayrak
   açılırsa test düşer).

## Araç 2 — Taahhüt bitince ne öderim

Mevzuata dayanan iddia YOK. Kullanıcının girdiği iki fiyatın farkı:

```
aylık fark        = taahhütsüz aylık − kampanyalı aylık
12 aylık ek maliyet = aylık fark × 12
artış oranı       = aylık fark ÷ kampanyalı aylık
(isteğe bağlı) 12 aylık tasarruf = (taahhütsüz − diğer teklif) × 12
```

Sayfa metni "taahhüt bitince fiyat otomatik şuna döner" demez; "sözleşmenizde
ya da faturanızda yazan taahhütsüz fiyat" der. Operatör adı/tutarı içermez
(test denetler). Fiyatların 12 ay sabit kaldığı varsayımı SSS'de açıkça yazılı.
