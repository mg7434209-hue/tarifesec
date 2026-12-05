# tarifesec.net.tr

Türkiye'nin internet ve mobil tarife karşılaştırma platformu.
**internetpaketi.net.tr** için trafik besleyici yan platform.

## Stack

- **Frontend**: React 19 + Vite + TypeScript + Tailwind v4 (wouter router, TanStack Query)
- **Backend**: Node.js + Express + TypeScript
- **DB**: PostgreSQL (Railway)
- **ORM**: Drizzle
- **Hosting**: Railway (GitHub auto-deploy)

> **Siteyi yayına alıyorsanız** teknik olmayan, adım adım rehber:
> **[KURULUM.md](KURULUM.md)**

## Kurulum otomasyonu

Dağıtımda elle komut çalıştırmak **gerekmez**:

- **Şema**: `server/bootstrap.ts` açılışta `drizzle/migrations` altındaki
  migration'ları uygular (idempotent).
- **Başlangıç verisi**: tablolar **boşsa** paketler, tarifeler ve rehber
  yazıları yüklenir. Dolu tabloya dokunulmaz — elle düzenlenen fiyatlar her
  dağıtımda geri alınmaz.
- **Yönetim şifresi**: `ADMIN_SECRET` tanımlı değilse `/admin` ilk açılışta
  kurulum ekranı gösterir ve şifre tarayıcıdan belirlenir (scrypt ile
  karmalanıp `settings` tablosunda saklanır). Ortam değişkeni her zaman
  önceliklidir — kurtarma yolu budur.
- **Fiyat taraması**: açılıştan 5 dk sonra, sonra 12 saatte bir.

Hata durumunda süreç çökmez; site veritabanısız da ayakta kalır ve sorun
günlüğe yazılır.

## Geliştirme

```bash
# 1. Bağımlılıkları yükle
npm install

# 2. .env dosyası oluştur
cp .env.example .env
# DATABASE_URL ve ADMIN_SECRET'i doldur

# 3. DB şeması + başlangıç verileri
npm run db:push
npm run db:seed
npm run db:seed:blog   # rehber yazıları

# 4. Dev sunucusu (backend :3000, Vite :5173)
npm run dev
```

## Ortam Değişkenleri

| Değişken | Zorunlu | Açıklama |
|----------|---------|----------|
| `DATABASE_URL` | ✅ | PostgreSQL bağlantısı (Railway otomatik inject eder) |
| `ADMIN_SECRET` | ✅ | Admin API şifresi. **Tanımlı değilse `/api/admin` uçları 503 ile kapalı çalışır.** |
| `OS_TOKEN` | — | Gespa OS (JARVIS) salt okunur özeti `GET /api/os/summary` için belirteç (≥32 karakter). Tanımsızsa uç 503 döner. Başvuranın adı/telefonu/notu bu uçtan ÇIKMAZ. |
| `NODE_ENV` | — | `production` derlenmiş SPA'yı servis eder |
| `VISITOR_BASE` | — | Ziyaretçi sayacı tabanı (varsayılan `1000`) |
| `DATABASE_SSL` | — | `true`/`false` ile SSL'i elle zorla; boşsa host'a göre otomatik |
| `SITE_URL` | — | sitemap/canonical kökü (varsayılan `https://www.tarifesec.net.tr`) |
| `AUTO_SCRAPE` | — | `false` ile otomatik fiyat taramasını kapatır |
| `SCRAPE_INTERVAL_HOURS` | — | Tarama sıklığı (varsayılan 12) |

## Ziyaretçi Sayacı

Footer'daki rozet (`client/src/components/VisitCounter.tsx`) `GET /api/visitors`
ucundan beslenir.

- **Gösterilen toplam = `VISITOR_BASE` (1000) + gerçek tekil ziyaret sayısı** —
  rozet her zaman 1000 ve üzerinde bir değer gösterir; sayma animasyonu da
  1000'den başlar, asla altına düşmez.
- Aynı ziyaretçi gün içinde **bir kez** sayılır (`tsv` çerezi, gün sonunda düşer).
- Bot/crawler/headless istekler User-Agent'a göre elenir.
- Kalıcı veri PostgreSQL'de: `site_counters` (toplam) + `visit_days` (günlük).
- DB erişilemezse bellek içi yedeğe düşer; rozet hiçbir durumda hata göstermez.
- **Canlı:** rozet üç değer gösterir — toplam, bugün ve "şu an sitede" (son 5 dk
  içinde sayfası açık tekil ziyaretçi; IP+UA karması, ham IP saklanmaz, yalnız
  bellekte). Sekme açıkken dakikada bir tazelenir.
- **"Sayaç hep 1.000" arızası (14.10.2026):** açılış kurulumu tek try bloğundaydı;
  veritabanı migration dışı kurulmuşsa `migrate()` "tablo zaten var" diye durur,
  sayaç tabloları ve fiyat güncellemeleri hiç uygulanmazdı. Artık her adım ayrı
  çalışır, `ensureCoreTables()` sayaç/ayar tablolarını garanti eder ve sayaç
  tablo yoksa kendini onarır. Teşhis: `GET /api/health` → `ziyaretciSayaci`
  (kalıcı mı, kayıtlı toplam, son hata) ve `kurulum` (adım adım durum).
- `GET /api/visitors` yanıtındaki `persistent: false` → veritabanı yok, sayaç
  her yeniden başlatmada sıfırlanır. Railway'de PostgreSQL bağlı olmalı.

Taban değeri değiştirmek için `VISITOR_BASE` ortam değişkenini ayarlayın —
koda sayı gömmeyin.

## API

| Uç | Yetki | Açıklama |
|----|-------|----------|
| `GET /api/packages` | açık | Ev interneti paketleri (`operator`, `type`, `minSpeed`, `sort`) |
| `GET /api/packages/:id` | açık | Tek paket |
| `POST/PUT /api/packages` | 🔒 admin | Paket ekle/güncelle |
| `GET /api/mobile` | açık | Mobil tarifeler |
| `PUT /api/mobile/:id` | 🔒 admin | Tarife güncelle |
| `POST /api/leads` | kapalı (410) | Teklif formu kaldırıldı; site telefon/başvuru toplamaz |
| `GET /api/leads` | 🔒 admin | **Kişisel veri** (eski kayıtlar) — yalnızca admin |
| `GET /api/blog[/:slug]` | açık | Yayınlanmış yazılar |
| `/robots.txt` `/sitemap.xml` | açık | Canlı veriden üretilir |
| `/llms.txt` `/llms-full.txt` | açık | Yapay zekâ motorları için özet/tam veri |
| `GET /api/visitors` | açık | Ziyaretçi sayacı |
| `GET /api/speedtest/*` | açık (hız sınırlı) | Hız testi ping/download/upload/stats |
| `/api/admin/*` | 🔒 admin | Fiyat onayı, scrape log, leadler |

Admin yetkisi **yalnızca `x-admin-secret` başlığıyla** verilir. `?secret=`
sorgu parametresi loglara ve Referer başlığına sızdığı için desteklenmez.

## Otomatik Fiyat Güncelleme

Fiyatlar `server/scheduler.ts` ile **web süreci içinde** düzenli olarak taranır —
ayrı Railway Cron servisi kurmak gerekmez (`railway-cron.json` yalnızca isteğe
bağlı alternatiftir; ikisini birlikte kullanmayın).

| Değişken | Varsayılan | Açıklama |
|----------|-----------|----------|
| `AUTO_SCRAPE` | `true` | `false` ile kapatılır |
| `SCRAPE_INTERVAL_HOURS` | `12` | Tarama sıklığı |
| `SCRAPE_STARTUP_DELAY_MIN` | `5` | Açılıştan sonraki ilk tur gecikmesi |

### Tarama sağlığı — sessiz bozulmayı görünür kılmak

Tarama sessizce bozulabilir: operatör sayfasını değiştirir, bot koruması
devreye girer. `scrape_log` tutuluyordu ama **kimse bakmıyordu**. Artık:

- `server/health.ts` — operatör bazlı sağlık raporu (son başarılı tarama, son
  hata, paketlerin en yeni kontrol zamanı). Elle yönetilen operatörler
  (Turkcell, Vodafone) bayatlık hesabından hariç tutulur.
- `GET /api/health/data` — veri güncelse **200**, bayatsa **503**. Dışarıdan
  ücretsiz bir uptime servisiyle izlenip e-posta uyarısı alınabilir.
- Admin panelinde operatör tablosu ve kırmızı uyarı bandı.
- Karşılaştırma sayfasında 2 günden eski veri için görünür uyarı — hem
  istemcide hem SSR çıktısında.

### Güvenlik ilkesi — emin değilsen dokunma

Yanlış fiyat yayınlamak, fiyatı güncellememekten **daha kötüdür**. Bu yüzden:

- **Kimlik bazlı eşleştirme.** Taranan her kayıt kendi hız bilgisini taşır ve
  veritabanı satırıyla `downloadSpeed` üzerinden eşleşir. *Eski sürüm
  `prices[i]` ile `dbPackages[i]`'yi konuma göre eşleştiriyordu; operatör
  sayfasına bir kampanya kutusu eklendiğinde tüm fiyatlar kayıyordu.*
- Aynı hızda birden fazla paket varsa (fiber + kablosuz) → **belirsiz, atlanır**.
- %`MAX_DRIFT` (40) üzeri fiyat sapması → **yayınlanmaz**, admin onayına düşer.
- Hiç kayıt çıkmazsa veya hiçbiri mevcut paketlerle eşleşmezse → **tur iptal**
  (sayfa yapısı değişmiş demektir).
- Turkcell ve Vodafone bot koruması nedeniyle `manual: true` işaretlidir;
  admin panelinden elle güncellenir.

Yeni operatör eklemek için `scraper/sources.ts` listesine satır ekleyin — koda
dokunmaya gerek yoktur.

Ayrıştırma ve eşleştirme mantığı **test edilmiştir** (`npm run test:scraper`,
16 test). Bulut ortamından operatör sitelerine erişilemediği için testler örnek
HTML kullanır; **canlıya alındıktan sonra seçicilerin gerçek sayfalarla bir kez
doğrulanması gerekir** (admin panelindeki "Şimdi tara" ile).

## Yönetim Paneli (`/admin`)

Menüde yoktur, `robots.txt`'te engellidir, sitemap dışındadır ve `noindex,
nofollow` basar. Şifre `ADMIN_SECRET`; yalnızca `sessionStorage`'da tutulur.

- Paket fiyatlarını elle düzenleme (otomatik taranamayan operatörler için)
- "Fiyat değişti" rozetlerini onaylama
- Bayat veri uyarısı, tarama durumu ve son tur özeti
- "Şimdi tara" ile elle tetikleme

## Reklam şeridi (üst şerit ve footer)

`shared/site.ts` → `SISTER_SITES` (GESPA Enerji, Göksoylar). Her sayfanın en
üstündeki şerit, footer "Reklam" sütunu, SSR çıktısı ve llms.txt buradan okur.
Bağlantılar görünür **"Reklam"** etiketi, `rel="sponsored noopener"` ve UTM
(`withUtm(url, "site-geneli", "ust-serit" | "footer")`) taşır; sahiplik
bildiren ifade ("grup sitelerimiz") kullanılmaz. Site anonimdir: unvan, adres,
telefon hiçbir sayfaya/şemaya yazılmaz, tek iletişim kanalı e-postadır.

## Fiyat Güncelliği

- Başlangıç verisi (`drizzle/seed-data.ts`) yalnız BOŞ tabloya yazılır; canlı
  veriyi düzeltmez. Kaynaklı düzeltmeler `drizzle/data-updates.ts`'e yazılır ve
  açılışta BİR kez uygulanır — satırın fiyatı beklenen eski değer değilse
  (admin düzeltmiş) dokunulmaz.
- Kartlardaki "Son kontrol" tarihi `shared/freshness.ts` kuralıdır: tarama
  tarihi ya da gerçek güncelleme. Hiç dokunulmamış başlangıç verisi
  "Fiyat henüz doğrulanmadı" yazar — kurulum tarihi kontrol tarihi gibi
  gösterilmez. Admin panelinden fiyat kaydedildiğinde işaret kalkar.
- Yeni rehber yazıları (`drizzle/seed-posts.ts`) slug'ı yoksa canlıya da eklenir.
- **3 günde bir güncelleme:** prosedür `docs/fiyat-guncelleme.md`. Doğrulanamayan
  kayıt tahmini fiyatla bırakılmaz, `isActive: false` ile yayından kalkar;
  satıştan kalkan paket en yakın güncel ürüne çevrilir (`replaces: true`).
- `downloadSpeed: 0` = sabit hız yok (5G Superbox); metin `shared/format.ts`.

## Reklam Alanları ve İş Ortakları

`shared/partners.ts` tek doğru kaynaktır; yeni ortak eklemek için listeye satır
eklenir. Kartlar `PartnerCard` ile basılır.

- Bağlantılar `rel="sponsored noopener noreferrer"` taşır (Google'ın ticari
  bağlantılar için istediği işaretleme) ve görsel olarak **"reklam"** etiketlenir.
- Alan yükseklikleri `AD_PLACEMENTS`'te **sabit** rezerve edilir — içerik geç
  gelse bile sayfa zıplamaz (CLS = 0).
- Yerleşimler: ana sayfa, paket/mobil listelerinin altı, hız testi sonucu ve
  ayrıca footer şeridi. ("Size en uygun tarifeyi bulalım" teklif formu 01.10.2026'da kaldırıldı;
  `POST /api/leads` 410 döner, admin paneldeki eski kayıtlar duruyor.)
- Sunucu tarafı içerik bağlama göre TEK reklam basar: `pickHouseAd(sayfaTürü,
  "icerik-alti")` (`server/seo/content.ts` → `houseAdBlock`). İstemci aynı
  çağrıyı yapmalıdır — kullanıcının gördüğüyle botun gördüğü **aynıdır**
  (cloaking yok).

**Şeffaflık:** footer'daki "hiçbir operatörle ticari ilişkimiz yok" ifadesi,
sponsorlu bağlantıların varlığını açıkça belirtecek biçimde güncellenmiştir.

## Hız Testi

- **Ana sayfada kompakt kart** (`components/HizTestiKart.tsx`, geç yüklenir):
  sonuca göre ilgili karşılaştırma sayfasına öneri verir. "Hız testi"
  aramasının hedef sayfası yine `/hiz-testi`'dir — iki sayfa aynı anahtar
  kelimede yarışmasın diye ana sayfa başlığı/şeması değiştirilmedi.
- Ölçüm durumu tek kancada: `lib/useSpeedTest.ts` (sayfa ve kart ortak).
  Test yalnız düğmeyle başlar.
- **Sunucu geneli günlük veri bütçesi:** `SPEEDTEST_DAILY_GB` (varsayılan 200).
  Dolunca test o gün "kapasite doldu" der. Kesilen indirmeler de bütçeye
  yazılır (eskiden yalnız tamamlanan indirme yazılıyordu).
- Analiz: `speed_tests.source` (anasayfa | sayfa). `/api/health` → `hizTesti`
  günlük kullanılan GB ve son 7 günde kaynağa göre test sayısı.


`client/src/lib/speedtest.ts` — ölçüm motoru, `SpeedGauge` — kadran.

- **4 paralel akış.** Tek TCP bağlantısı yüksek hızlı hatlarda pencere boyutu
  ve gecikme nedeniyle hattı dolduramaz; tek akışlı ölçüm 200 Mbps üzerinde
  gerçeğin belirgin altında çıkar.
- İlk **800 ms atılır** (bağlantı kurulumu + TCP yavaş başlangıcı).
- Sonuç, 250 ms'lik kararlı pencerelerin **medyanıdır** — anlık zirve değil.
- Jitter ve kararlılık yüzdesi ayrıca raporlanır.
- Sunucu tarafı sınır **bayt bütçesidir** (`bandwidthLimit`), istek sayısı
  değil: istek sayısına dayalı sınır, hattı hızlı olan kullanıcıyı testin
  ortasında 429 ile cezalandırır. Tek testin tüketimi istemcide de sınırlıdır
  (indirme 700 MB, yükleme 150 MB).

## SEO / AEO — sunucu tarafı üretim (AI botları JS çalıştırmaz!)

Site bir SPA'dir; **içerik istemcide render edilir**. GPTBot, ClaudeBot,
PerplexityBot ve Googlebot'un ilk turu JavaScript çalıştırmadığı için bu
istemciler eskiden boş bir `<div id="root">` ve her URL'de aynı `<title>`
görüyordu. Bu yüzden HTML artık **sunucuda** üretilir:

- `server/seo/render.ts` her rota için `<title>`, `description`, `canonical`,
  Open Graph / Twitter etiketlerini ve JSON-LD bloklarını `index.html` kabuğuna
  enjekte eder; `#root` içine **gerçek içerik** basar (paket listesi, fiyatlar,
  SSS). React mount olunca bu düğümün yerini alır.
- **KURAL:** sunucuda basılan bilgi, kullanıcının gördüğü bilgiyle AYNI olmalı.
  Gizli metin veya farklı içerik sunmak (cloaking) cezalandırılır.
- Rota meta verisi `shared/routes.ts` içindedir; sunucu ve istemci **aynı**
  kaynaktan okur (`useRouteSeo`). İkisinin ayrı başlık tutması, Googlebot'un
  JS öncesi/sonrası farklı başlık görmesine yol açar — ayırmayın.
- JSON-LD **yalnızca sunucuda** üretilir (`server/seo/jsonld.ts`): Organization,
  WebSite+SearchAction, BreadcrumbList, FAQPage, ItemList+Offer (paketler ve
  tarifeler), WebApplication (hız testi), Article (blog).
- SSS içeriği `server/seo/faq.ts` — hem görünür metin hem FAQPage şeması üretir.
  Yapay zekâ motorları soru-cevap içeriğini doğrudan alıntılar; cevapları kısa
  ve kendi başına anlamlı yazın.
- 404 artık gerçek **404** durum kodu döner (eski SPA fallback 200 dönüyordu =
  soft-404).

### Yapay zekâ görünürlüğü (AEO)

- `/llms.txt` — sitenin makine-okunur özeti (yol haritası + özet rakamlar)
- `/llms-full.txt` — tüm paket/tarife fiyatlarının tam listesi + SSS
- `/robots.txt` — GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot,
  Google-Extended, Applebot-Extended **isimle karşılanır**. Bu botları
  engellemek AI görünürlüğünü sıfırlar.
- `/sitemap.xml` — canlı veriden üretilir, blog yazılarını da içerir.

Dördü de `server/routes/seo.ts` içinde, DB'den **canlı** üretilir; statik
kopya tutulmaz (veri bayatlamasın).

### Açılış sayfaları (operatör / tür)

`shared/landings.ts` TEK kaynaktır: `/internet/superonline`, `/internet/fiber`,
`/internet/taahhutsuz`, `/internet/100-mbps`, `/internet/en-ucuz`,
`/mobil-tarifeler/faturali`, `/mobil-tarifeler/turkcell` … Her kayıt aynı veriyi
bir süzgeçle daraltır; kendi başlığı, giriş metni ve SSS'i vardır. Sunucu (SSR,
JSON-LD, sitemap, llms.txt) ve istemci (`pages/Landing.tsx`) aynı süzgeci
kullanır. **Süzgece uyan kayıt yoksa sayfa 404 döner ve sitemap'e/iç
bağlantılara girmez** (ör. faturasız tarife eklenince `/mobil-tarifeler/faturasiz`
kendiliğinden açılır). Yeni sayfa = listeye bir kayıt.

### Teknik SEO kuralları

- **SSS görünür olmalı:** FAQPage şemasındaki sorular `shared/faq.ts`'ten gelir
  ve istemcide `components/Sss.tsx` ile sayfada gösterilir. Şema var, metin yok
  = Google yönergesi ihlali.
- **robots.txt:** `/api/packages`, `/api/mobile`, `/api/blog` açıktır —
  Googlebot sayfayı JS ile çizerken bunlara erişemezse liste boş görünür. API
  yanıtları `X-Robots-Tag: noindex` taşır. İsimle anılan AI botları `*`
  grubunu yok saydığı için engeller onların grubunda da yazılıdır.
- **Tek adres:** www'suz → www, http → https, sondaki `/` → çizgisiz (301).
  `*.up.railway.app` adresi `noindex` başlığı alır.
- **Sıkıştırma:** `compression` (hız testi uçları hariç).
- **Paylaşım görseli:** `og-tarifesec.jpg` (1200×630) ve `logo-512.png` —
  sosyal ağlar SVG göstermez. SVG kaynak değişirse `node tools/og-gorsel.mjs`.
- **lastmod / dateModified:** verinin gerçek değişim tarihi (paket
  `updatedAt`/`lastScrapedAt`); kurumsal sayfalar `shared/site.ts`
  `contentUpdatedAt`. Her istekte "bugün" yazılmaz; tarih bilinmiyorsa
  sitemap'te `<lastmod>` hiç yazılmaz.
- **Yeni sayfa tipi:** `registerRoute` (`server/seo/render.ts`, örnek dosya
  başında) + `registerSitemapSource` (`server/seo/sitemap.ts`).
- **/blog:** yayınlanmış yazı yokken `noindex` ve sitemap dışı; yazı varken
  ItemList JSON-LD ile indekslenir.
- **İş ortağı bağlantıları** (`affiliateUrl`) `rel="sponsored"` taşır.
- WebSite şemasında **SearchAction yok** — sitede `?q=` araması yok.

### Rehber yazıları (blog)

- Yazılar `drizzle/seed-posts.ts`'te; biçim `shared/blog-format.ts`: `## başlık`,
  `### alt başlık`, `- madde`, `[metin](/site-ici-yol)`. HTML yorumlanmaz, dış
  bağlantı yazılamaz. 3+ alt başlıklı yazıda içindekiler otomatik çıkar.
- Her yazının altında "İlgili sayfalar" (`shared/blog-related.ts`).
- Yeni yazı canlıya kendiliğinden eklenir; seed'de değiştirilen yazı, admin
  panelinden elle düzenlenmemişse canlıda da güncellenir (`refreshSeedPosts`).
- Kural: özet 70–160 karakter, en az 200 kelime, hukuki/mali iddia kaynaklı
  ve sonunda "genel bilgilendirme" notu. `npm test` bunları denetler.

### IndexNow ve doğrulama etiketleri (Railway Variables)

- `INDEXNOW_KEY` — 8–128 harf/rakam. Anahtar dosyası `/<anahtar>.txt`'te
  yayımlanır; açılışta fiyat veya yazı değiştiyse 2 dk sonra tüm sitemap
  adresleri Bing/Yandex'e bildirilir. Durum: `/api/health` → `kurulum.indexNow`.
  `pingIndexNow(paths?)` her yerden çağrılabilir; 10 dakikada en çok bir
  bildirim gider, sınıra takılan adresler biriktirilip sonra gönderilir.
- `BING_SITE_VERIFICATION`, `YANDEX_VERIFICATION` — Webmaster doğrulama meta
  etiketleri. Google'ınki `client/index.html`'de.

### SEO regresyon testi

`tests/seo.test.ts` (`npm test` içinde): her sayfada tek `<h1>`, başlık
20–75 / açıklama 50–170 karakter, mutlak canonical, geçerli JSON-LD, gerçek
404, yazılarda kırık iç bağlantı ve ince içerik kontrolü. Ayrıca: dış
bağlantılarda "Reklam" + `sponsored` + UTM, sayfalarda telefon/form/lead
ifadesi olmaması, yasal metinlerin teklif formunu anlatmaması, boş `/blog`
noindex, `POST /api/leads` 410.

### Yeni rota eklerken

1. `client/src/App.tsx` — rota tanımı
2. `shared/routes.ts` — başlık/açıklama (sitemap ve SSR otomatik kapsar)
3. `server/seo/content.ts` — taranabilir içerik (gerekiyorsa)
4. `shared/faq.ts` — sayfaya ait SSS (varsa) + sayfada `<Sss>` bileşeni

## Klasör Yapısı

```
tarifesec/
├── shared/
│   ├── routes.ts        # TEK DOĞRU KAYNAK — rota meta (sunucu + istemci)
│   └── partners.ts      # TEK DOĞRU KAYNAK — iş ortakları + reklam alanları
├── client/
│   ├── public/          # favicon, OG görseli
│   └── src/
│       ├── pages/       # Home, PaketKarsilastirma, MobilTarifeler, HizTesti, Blog, NotFound
│       ├── components/  # Layout, VisitCounter, Sss, LandingLinks
│       └── lib/         # api.ts (fetch), hooks.ts (useSeo, useCountUp, parseFeatures)
├── server/
│   ├── index.ts         # Express entry + güvenlik başlıkları + SSR servis
│   ├── config.ts        # TEK DOĞRU KAYNAK — sayılar/katsayılar
│   ├── middleware/      # auth.ts (fail-closed), rateLimit.ts, bandwidth.ts
│   ├── scheduler.ts     # uygulama içi otomatik tarama
│   ├── seo/             # render, meta, jsonld, content, faq, llms, data
│   └── routes/          # packages, mobile, leads, blog, admin, visitors,
│                        # speedtest, seo (robots/sitemap/llms)
├── drizzle/             # schema.ts, db.ts, seed.ts, seed-blog.ts
└── scraper/
    ├── index.ts         # tarama akışı
    ├── sources.ts       # BİLDİRİMSEL operatör listesi
    ├── parse.ts         # HTML → yapılandırılmış kayıt
    ├── match.ts         # kimlik bazlı eşleştirme (emin değilsen dokunma)
    └── __tests__/       # 16 test
```

## Konvansiyonlar

- **Sayı gömme**: katsayı/limit/taban değerleri `server/config.ts`'te tutulur.
- **SEO**: Yukarıdaki "SEO / AEO" bölümüne bakın. Başlık/açıklama tek kaynakta
  (`shared/routes.ts`); istemciye sayı veya metin gömmeyin.
- **Fiyat güvenliği**: scraper HTML'den sırayla eşleştirme yaptığı için
  %40'tan büyük fiyat sapmalarını **yayınlamaz**, elle onaya bırakır
  (`scraper/index.ts` → `MAX_DRIFT`).
- `features` alanı bozuk JSON içerebilir; her zaman `parseFeatures()` ile okuyun.

## Test (commit öncesi)

```bash
npm test          # tsc --noEmit + scraper testleri (16 test)
npm run test:scraper  # yalnız scraper ayrıştırma/eşleştirme testleri
npm run scrape        # taramayı elle çalıştır
npm run build     # vite build + sitemap + esbuild → dist/
npm start         # http://localhost:3000
```

`/`, `/paket-karsilastir`, `/mobil-tarifeler`, `/hiz-testi`, `/blog` ve
`/api/health`, `/api/visitors` uçlarının 200 döndüğünü doğrulayın.

## Railway Deploy

1. GitHub repo'yu Railway'e bağla
2. **PostgreSQL** servisi ekle → `DATABASE_URL` otomatik inject edilir
3. `NODE_ENV=production` ve `ADMIN_SECRET` environment variable ekle
4. Deploy → `npm run build` && `npm start`

Scraper ayrı bir **Cron Service** olarak çalışır (`railway-cron.json`, her gün 03:00).

## Superonline Bayi

Bağımsız karşılaştırma platformu.
Superonline başvuruları `affiliateUrl` alanındaki `?ref=B9613` parametresiyle izlenir.
