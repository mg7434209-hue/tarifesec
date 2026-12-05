# Fiyat güncelleme prosedürü (3 günde bir)

Sitedeki her paket ve tarife fiyatının güncel kalması için bu prosedürün
**3 günde bir** çalıştırılması hedeflenir (Claude Code rutini; elle de
uygulanabilir). Sitedeki metin de bunu hedef olarak yazar
(`shared/freshness.ts` → `CHECK_FREQUENCY_TEXT`); kaçan tur olabilir.
Sitedeki fiyatların ASIL güncelleme yolu budur. Otomatik tarayıcı (`scraper/`,
12 saatte bir) yalnızca Superonline, Türk Telekom ve TurkNet sayfalarını dener;
bulut ortamından operatör sitelerine çoğu zaman erişemez ve canlıda bugüne dek
başarılı bir eşleşme yapmamıştır — ona güvenilmez. Durumu `/api/health` → `veri`
alanında görülür (son doğrulama, art arda başarısız tur, atlanan güncellemeler).

**"Son kontrol" etiketi** her satırın `last_verified_at` değerinden (tarayıcı
bir eşleşme yaptıysa `last_scraped_at` ile ikisinden yeni olanından) gelir;
`updated_at` KULLANILMAZ (`shared/freshness.ts`). Rutin dışında bu değeri
yalnız GERÇEK doğrulama sayılan işlemler yazar: fiyatı değiştiren admin
güncellemesi, admin panelindeki fiyat onayı ve `verifiedAt`'siz fiyat
değiştiren `DATA_UPDATES` kaydı (uygulama anı). Aynı fiyatla ya da yalnız
ad/özellik/öne çıkarma için yapılan düzenleme tarihi İLERLETMEZ. Asıl yol bu
prosedürdür: fiyat değişsin değişmesin HER TURDA bir doğrulama kaydı eklenir
(aşağıda 3. adım). Kayıt eklenmezse etiket eskir ve `/api/health` 7 gün sonra
`bayat: true` der. (Eski kuralla — `updated_at` yedeği — tarih gösteren
satırlar ilk açılışta bir kez `last_verified_at`'e taşınır:
`server/bootstrap.ts` → `backfillCheckedAt`.)

## İlke: emin değilsen yayınlama

- Yanlış fiyat, eksik fiyattan kötüdür. Kaynak gösterilemeyen rakam yazılmaz.
- Kaynak önceliği: **operatörün resmi sayfası** (superonline.net, turk.net,
  bireysel.turktelekom.com.tr, vodafone.com.tr, turkcell.com.tr) > en az iki
  bağımsız haber kaynağı > (kabul edilmez) karşılaştırma/forum siteleri.
- Kampanya fiyatı yazılıyorsa koşulu (taahhüt süresi, bitiş tarihi, "ilk N ay")
  `features` içinde belirtilir.
- Doğrulanamayan kayıt tahmini fiyatla bırakılmaz: `set: { isActive: false }`
  ile yayından kalkar. Fiyat bulununca yeniden açılır (`isActive: true`).
- Operatör paketi satıştan kaldırdıysa satır en yakın güncel ürüne çevrilir
  (`replaces: true` — "fiyat arttı" rozeti çıkmaz, farklı ürün kıyaslanmaz).

## Adımlar

1. `drizzle/seed-data.ts` içindeki her paket/tarife için güncel fiyatı ara
   (WebSearch; bulut ortamı operatör sitelerini doğrudan açamaz).
   Kampanya bitiş tarihi geçmiş kayıtlar ÖNCELİKLİ kontrol edilir.
2. Değişen her kayıt için `drizzle/data-updates.ts` → `DATA_UPDATES`'e yeni
   `id`'li kayıt ekle (`YYYY-MM-DD-operator-ürün`):
   - `match` = seed-data.ts'teki ŞU ANKİ `operatorSlug` + `name`
   - `expectPrice` = seed-data.ts'teki ŞU ANKİ fiyat
   - `set` = yalnız değişen alanlar; `source` = kaynak + doğrulama tarihi
   - `verifiedAt: "YYYY-MM-DD"` = fiyatı resmi kaynakta gördüğün gün
   - Satırdaki fiyat bitiş tarihi BİLİNEN bir kampanya fiyatıysa
     `set.campaignEndsAt: "YYYY-MM-DD"` (bitiş günü dahil). Tarih geçince satır
     listelerden kendiliğinden gizlenir; kampanya uzadıysa yeni tarihi, kalıcı
     fiyata dönüldüyse `campaignEndsAt: null` yaz. Tarih bilinmiyorsa YAZMA.
   Eski kayıtları SİLME (canlı veritabanı hangi kaydın uygulandığını tutar).
3. **Değişiklik olmasa da doğrulama kaydı ekle.** Bu turda resmi kaynakta
   fiyatını GÖRDÜĞÜN ve değişmediğini doğruladığın satırlar için tek kayıt:
   ```ts
   {
     id: "2026-12-07-dogrulama",
     verify: {
       table: "all",                    // "packages" | "mobile" | "all"
       // operatorSlug: "turknet",      // yalnız bir operatör doğrulandıysa
       // Bu turda doğrulanaMAYAN satırlar dışarıda kalır:
       exclude: [{ operatorSlug: "vodafone", name: "Fiber 1000 Mbps" }],
     },
     verifiedAt: "2026-12-07",
     source: "superonline.net, turk.net, bireysel.turktelekom.com.tr … — değişiklik yok",
   },
   ```
   Kayıt yalnız `last_verified_at`'i yazar; fiyata, rozete ve `updatedAt`'e
   dokunmaz (sitemap tarihi değişmez). Yalnız GERÇEKTEN kontrol edilen satırlar
   kapsanır — bakılmayan operatör `exclude` ile ya da `operatorSlug`'lı ayrı
   kayıtlarla dışarıda bırakılır. O turda fiyatı değişen satırlar zaten
   2. adımdaki `verifiedAt` ile işaretlenir; doğrulama kaydı `set` kayıtlarından
   SONRA yazılır.
4. Aynı değişikliği `drizzle/seed-data.ts`'e de işle (yeni kurulum güncel başlasın).
   Yeni bir ürün eklenecekse seed-data.ts'e yazmak yetmez — canlı tablo dolu
   olduğu için eklenmez; o durumda kullanıcıya admin panelinden eklemesini söyle.
5. Değişen kapsamı metinlerle tutarlı tut: `shared/routes.ts`,
   `shared/landings.ts` açıklamaları listede OLMAYAN operatörü anmamalı.
   Kampanya tarihi geçen ifadeleri (`features`, rehber yazıları) düzelt.
   (`features` içindeki "GG.AA.YYYY'ye kadar" cümlesi tarih geçince sitede
   kendiliğinden gizlenir — `shared/campaign.ts`; yine de kaydı temizle ve
   fiyatın hâlâ geçerli olduğunu doğrula.)
6. `npm test` ve `npm run build` temiz geçmeli.
7. Commit mesajı: hangi fiyatlar değişti, kaynakları, kaldırılan/açılan kayıtlar.
   Fiyat değişmediyse de doğrulama kaydı commit'lenir ("fiyat değişikliği yok,
   N satır doğrulandı"). Hiçbir satır doğrulanamadıysa commit ATMA; nedenini bildir.
8. Yayın: değişiklik `main`'e birleşince Railway dağıtır; açılışta
   `server/bootstrap.ts` → `applyDataUpdates()` her kaydı bir kez uygular.
   Admin elle farklı bir fiyat girdiyse (`expectPrice` tutmaz) satıra
   dokunulmaz ve günlüğe "atlandı" yazılır; atlanan kayıtlar ayrıca
   `/api/health` → `veri.atlananlar` altında listelenir — bu durumu kullanıcıya
   bildir. Her fiyat değişimi `price_history` tablosuna da yazılır.

## Kontrol listesi (her turda)

- [ ] Ev interneti: Superonline (fiber + Superbox), Türk Telekom, TurkNet, Vodafone
- [ ] Mobil: Turkcell, Vodafone, Türk Telekom (faturalı + faturasız)
- [ ] Yayından kaldırılmış kayıtlar (`isActive: false`) için fiyat bulundu mu?
- [ ] Doğrulama kaydı eklendi mi? (`verify` + `verifiedAt` — fiyat değişmese de)
- [ ] Kampanya bitiş tarihleri (`features` içindeki "… 'ya kadar") geçti mi?
- [ ] 5G, zam, mevzuat gibi SSS/rehber bilgileri hâlâ doğru mu?
- [ ] Rehber yazılarında (`drizzle/seed-posts.ts`) eskiyen rakam/tarih var mı?
      (ör. "TurkNet 949,90 TL" gibi örnekler). Düzeltme seed-posts.ts'e yazılır;
      admin düzenlemediyse canlıya kendiliğinden yansır.
- [ ] Yeni ve kalıcı bir gelişme varsa (zam, mevzuat, yeni hizmet) kaynaklı
      kısa bir rehber yazısı önerisini kullanıcıya bildir — kendiliğinden yazma.
