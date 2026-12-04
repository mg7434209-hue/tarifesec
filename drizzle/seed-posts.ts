/**
 * Rehber yazıları — hem CLI seed'i hem sunucu açılışındaki otomatik doldurma
 * buradan okur.
 *
 * Yazılar özgündür; rakip metin kopyalanmaz. Yeni yazı eklerken slug benzersiz
 * olmalı ve excerpt 160 karakteri geçmemeli (meta description olarak kullanılır).
 */
export const SEED_POSTS = [
  {
    title: "Fiber mi Kablosuz İnternet mi? Karşılaştırma ve Seçim Rehberi",
    slug: "fiber-mi-kablosuz-internet-mi",
    category: "Rehber",
    excerpt:
      "Fiber ve kablosuz ev interneti arasındaki gerçek farklar: hız, gecikme, kurulum süresi ve hangi durumda hangisinin mantıklı olduğu.",
    content: `Ev interneti seçerken karşınıza çıkan ilk ayrım, bağlantının eve nasıl geldiğidir. Fiber internet optik kablo üzerinden, kablosuz internet ise mobil şebeke (4.5G/5G) üzerinden çalışır. İkisi arasındaki fark yalnızca hız değildir; kararlılık, gecikme, kurulum süresi ve toplam maliyet de farklıdır.

## Fiber internetin üstünlükleri

Fiber internetin en belirgin üstünlüğü kararlılıktır. Optik kablo elektriksel parazitten etkilenmez ve mesafeye bağlı hız kaybı çok düşüktür.

- Gecikme (ping) değeri genellikle 20 milisaniyenin altında kalır; online oyun ve görüntülü görüşmede fark hissedilir.
- Hız gün içinde pek değişmez; akşam saatlerinde bile paket hızına yakın değer alınır.
- Yüksek hızlarda (500–1000 Mbps) yükleme hızı da genellikle yüksektir; bulut yedekleme ve canlı yayın için önemlidir.
- Kota sorunu yoktur; paketlerin çoğu limitsizdir.

Dezavantajı kurulumdur: adresinizde fiber yoksa paket alınamaz, varsa da teknisyen randevusu birkaç gün sürebilir.

## Kablosuz internetin üstünlükleri

Kablosuz internetin üstünlüğü erişilebilirliktir. Teknisyen beklemez, cihazı prize takıp kısa sürede kullanmaya başlarsınız.

- Altyapı gerektirmez; fiber ve VDSL olmayan adreslerde çoğu zaman tek seçenektir.
- Taşınırken cihazı yanınızda götürebilirsiniz.
- 5G kapsaması olan yerlerde yüksek hızlar görülebilir.

Buna karşılık hız, bulunduğunuz bölgedeki baz istasyonunun yoğunluğuna göre gün içinde değişir; akşam saatlerinde düşüş yaşanması olağandır. Paketlerin çoğu kotalıdır; kota dolduğunda hız düşer veya ek ücret çıkar.

## Hangisini seçmelisiniz?

- Adresinizde fiber var ve uzun süre kalacaksanız: fiber neredeyse her zaman daha iyi seçenektir.
- Fiber yok, port bekleniyor veya kısa süre kalacaksınız: kablosuz internet mantıklıdır.
- Online oyun, evden çalışma, çok sayıda cihaz: düşük ve kararlı ping için fiber.
- Hafif kullanım (sosyal medya, video), tek kişilik ev: kablosuz paketlerin kotası çoğu zaman yeter.

## Önce altyapınızı öğrenin

Aynı binada fiber bulunması, dairenize çekildiği anlamına gelmez. Operatörün altyapı sorgulama ekranına tam adresinizi girerek kontrol edin. Ayrıntılı adımlar için [altyapı sorgulama rehberimize](/blog/altyapi-sorgulama-nasil-yapilir) bakabilirsiniz.

Karar vermeden önce mevcut bağlantınızın gerçek değerlerini [hız testi](/hiz-testi) ile ölçün. Ardından [fiber internet paketlerini](/internet/fiber) ve [kablosuz internet seçeneklerini](/internet/kablosuz) fiyat ve taahhüt koşullarıyla yan yana karşılaştırabilirsiniz.`,
  },
  {
    title: "Taahhütlü mü Taahhütsüz mü İnternet Almalı?",
    slug: "taahhutlu-mu-taahhutsuz-mu-internet",
    category: "Rehber",
    excerpt:
      "Taahhüt aylık ücreti düşürür ama erken çıkışta cayma bedeli doğurur. Hangi durumda taahhütsüz paketin toplam maliyeti daha düşük kalır? Örnek hesap.",
    content: `Operatörler aynı paketi çoğu zaman iki fiyatla sunar: taahhütlü ve taahhütsüz. Aradaki fark operatöre ve kampanyaya göre değişir. Bu farkın size değip değmeyeceği, o adreste ne kadar kalacağınıza ve esnekliğe ne kadar ihtiyaç duyduğunuza bağlıdır.

## Taahhütlü paketin avantajları

- Aylık ücret daha düşüktür; kampanyalar genellikle taahhütlü paketlere tanımlanır.
- Modem çoğu zaman ücretsiz verilir veya taahhüt süresince bedelsiz kullanılır.
- Kurulum bedeli genellikle alınmaz.
- Kampanya süresince fiyat sabitlenebilir.

## Taahhütlü paketin riskleri

- Süre dolmadan ayrılırsanız cayma bedeli ödersiniz. Bu bedelin üst sınırı mevzuatla belirlenir; ayrıntılar için [cayma bedeli rehberimize](/blog/cayma-bedeli-nedir-nasil-hesaplanir) bakın.
- Taahhüt bittiğinde ücret çoğu zaman kampanyasız liste fiyatına yükselir.
- Hizmet kalitesinden memnun kalmazsanız ayrılmak maliyetlidir.

## Taahhütsüz paket kimler için mantıklı?

Taahhütsüz pakette aylık ücret yüksektir ama istediğiniz ay aboneliği sonlandırabilirsiniz.

- Kiralık evde oturanlar ve taşınma ihtimali olanlar
- Bölgedeki hizmet kalitesini önce denemek isteyenler
- Yazlık gibi yılın bir bölümünde kullanılan adresler

## Basit bir hesap

Taahhütlü paketin kampanya süresince toplam maliyetini çıkarın. Sonra taahhütsüz paketin aylık ücretini, gerçekte kalacağınızı düşündüğünüz ay sayısıyla çarpın. Erken çıkış ihtimaliniz yüksekse, cayma bedeli riski olmadığı için taahhütsüz seçenek çoğu zaman daha ucuza gelir. Uzun süre kalacaksanız taahhütlü paket toplamda belirgin tasarruf sağlar.

## Taahhüt bitince ne yapmalı?

Taahhüt süresi dolmadan birkaç hafta önce operatörünüzü arayıp yenileme kampanyası isteyin ve bu teklifi diğer operatörlerin yeni müşteri fiyatlarıyla karşılaştırın. Bu, çoğu abonenin atladığı ama kayda değer tasarruf sağlayan bir adımdır.

Güncel seçenekleri görmek için [taahhütsüz internet paketlerini](/internet/taahhutsuz) ve [en ucuz ev interneti listesini](/internet/en-ucuz) inceleyebilirsiniz.`,
  },
  {
    title: "İnternet Hız Testi Nasıl Doğru Yapılır?",
    slug: "internet-hiz-testi-nasil-yapilir",
    category: "Teknik",
    excerpt:
      "Hız testi sonucunuz paketinizin altında mı çıkıyor? Ölçümü etkileyen faktörler ve gerçek hızınızı doğru görmek için yapmanız gerekenler.",
    content: `Hız testi sonucunun paketinizde yazan rakamın altında çıkması, tek başına bir arıza göstergesi değildir. Ölçümü etkileyen birkaç faktör vardır ve bunları elemeden operatörünüzü aramak genellikle sonuç vermez.

## Hız testi neyi ölçer?

- İndirme (download): internetten cihazınıza veri aktarım hızı. Video izleme ve dosya indirmeyi belirler.
- Yükleme (upload): cihazınızdan internete aktarım hızı. Görüntülü görüşme ve bulut yedeklemede önemlidir.
- Ping (gecikme): verinin gidip gelme süresi. Oyun ve canlı görüşmede belirleyicidir.
- Jitter: ping'in dalgalanmasıdır; yüksekse görüntülü görüşmede donmalar olur.

## Doğru ölçüm için 5 kural

### 1. Kabloyla ölçün
En sık karşılaşılan neden Wi-Fi bağlantısıdır. Modemden uzakta, duvar arkasında veya 2,4 GHz bandında yapılan ölçümler gerçek hattın çok altında çıkar. Testi mümkünse Ethernet kablosuyla yapın; kablo yoksa modeme yakın durun ve 5 GHz bandını kullanın.

### 2. Arka plandaki trafiği durdurun
Bulut yedeklemesi, açık kalmış bir video akışı, oyun güncellemesi veya aynı ağdaki başka bir cihaz bant genişliğini paylaşır. Test sırasında bunları durdurun.

### 3. Cihazınızı hesaba katın
Eski bir telefon veya dizüstü bilgisayarın Wi-Fi kartı yüksek hızları zaten alamayabilir. Aynı testi ikinci bir cihazda tekrarlamak bunu hızlıca ayırt eder.

### 4. VPN'i kapatın
VPN trafiği ek bir sunucu üzerinden geçirir; hem hızı düşürür hem ping'i artırır.

### 5. Farklı saatlerde tekrarlayın
Akşam saatleri şebekenin en yoğun olduğu dilimdir. Sabah yapılan bir ölçümle karşılaştırmak, bölgesel yoğunluk olup olmadığını gösterir.

## Sonuç düşükse ne yapmalı?

Modemi yeniden başlatın, kablo ve bağlantı noktalarını kontrol edin. Hız kalıcı olarak paketinizin belirgin altındaysa operatörünüze arıza kaydı açın ve ölçüm sonuçlarınızı kayıt numarasıyla birlikte iletin. Taahhüt edilen hizmetin sürekli sağlanamaması, abonelik şartlarına göre fesih gerekçesi olabilir.

Ücretsiz [hız testimiz](/hiz-testi) dört paralel bağlantıyla ölçer ve kararlı ölçüm pencerelerinin medyanını raporlar; anlık zirveyi değil, sürekli alabildiğiniz hızı gösterir. Ne kadar hıza ihtiyacınız olduğunu anlamak için [kaç Mbps internet yeterli](/blog/kac-mbps-internet-yeterli) rehberine de bakabilirsiniz.`,
  },
  {
    title: "Numara Taşıma Nasıl Yapılır? Adım Adım",
    slug: "numara-tasima-nasil-yapilir",
    category: "Mobil",
    excerpt:
      "Mobil numaranızı başka operatöre taşırken gereken belgeler, süreç ve sık yapılan hatalar. Numara taşıma ücretsizdir ve birkaç iş gününde tamamlanır.",
    content: `Numara taşıma, mevcut telefon numaranızı koruyarak operatör değiştirmenizi sağlar. Türkiye'de bu hak mevzuatla güvence altındadır ve işlem için ücret alınmaz.

## Adım adım numara taşıma

- Geçmek istediğiniz operatörü ve tarifeyi seçin. Güncel seçenekleri [mobil tarifeler](/mobil-tarifeler) sayfasında karşılaştırabilirsiniz.
- Yeni operatöre başvurun. Başvuru mağazadan, internetten veya uygulamadan yapılabilir; kimlik bilgileriniz gerekir.
- Yeni SIM kartınızı alın. Birçok operatör kartı adresinize gönderir; bazıları e-Devlet onayıyla başvuruyu dijital tamamlar.
- Taşıma talebini yeni operatör yürütür. Eski operatörünüzü aramanıza veya oradan izin almanıza gerek yoktur.
- Taşıma tamamlanınca yeni SIM kart aktif olur, eski kart devre dışı kalır.

## Ne kadar sürer?

Taşıma talebinin iletilmesi ve kontrolü için mevzuatta azami süreler vardır; işlem birkaç iş günü içinde tamamlanır, uygulamada çoğunlukla 1 iş günü yeterlidir. Geçiş anında hattınız kısa bir süre kapalı kalabilir.

## Başvurunun reddedilme nedenleri

- Hattın başvuranın adına kayıtlı olmaması
- Kimlik bilgilerinde uyuşmazlık
- Mevcut hatta ödenmemiş borç bulunması (faturalı hatlarda)
- Numaranın kısa süre önce taşınmış olması; bu durumda bekleme süresi uygulanabilir, operatörünüze sorun

## Taahhüdünüzü kontrol edin

Taşımadan önce mevcut hattınızdaki taahhüdü kontrol edin. Taahhüt süresi dolmadan ayrılırsanız eski operatörünüz cayma bedeli faturalandırabilir; bu bedel numara taşımayı engellemez ancak ödemeniz gerekir. Hesaplama mantığı için [cayma bedeli rehberimize](/blog/cayma-bedeli-nedir-nasil-hesaplanir) bakın.

## Faturalı mı, faturasız mı?

Numara taşırken hat türünü de değiştirebilirsiniz. Faturalı hatlarda aynı internet miktarı genellikle daha ucuzdur; faturasız hatlarda taahhüt yoktur ve harcama kontrolü kolaydır. Güncel fiyatlar için [faturalı hat tarifelerini](/mobil-tarifeler/faturali) inceleyebilirsiniz.

## Son kontrol listesi

- Rehberinizi ve SIM üzerindeki verileri yedekleyin.
- İki adımlı doğrulama kullanan uygulamalarda numaranızın değişmediğini, yalnız operatörün değiştiğini unutmayın; SMS kodları yeni SIM'e gelir.
- Eski operatördeki ek paket ve abonelikleri (dijital servisler) iptal edin.`,
  },
  {
    title: "Kaç Mbps İnternet Yeterli? Kullanıma Göre Rehber",
    slug: "kac-mbps-internet-yeterli",
    category: "Rehber",
    excerpt:
      "Ev halkının büyüklüğüne ve kullanım alışkanlığına göre gerçekten ihtiyacınız olan internet hızı. Gereksiz yüksek pakete para ödemeyin.",
    content: `İnternet paketi seçerken en sık yapılan hata, ihtiyacın çok üzerinde bir hız satın almaktır. Yüksek hız, ancak onu kullanacak cihaz ve alışkanlık varsa fark yaratır. Tersi de sorundur: düşük hız, kalabalık bir evde sürekli takılmaya yol açar.

## Kullanıma göre önerilen hızlar

- Tek kişi, sosyal medya, e-posta, standart video: 25–50 Mbps
- 2–4 kişi, aynı anda HD video ve görüntülü görüşme: 100 Mbps
- 4K yayın, çok sayıda cihaz, evden çalışma: 250–500 Mbps
- Büyük dosya indirme, oyun güncellemeleri, yayıncılık: 500–1000 Mbps

## Hesap nasıl yapılır?

Evde aynı anda yapılan işleri toplayın. Kabaca bir HD yayın 5–8 Mbps, bir 4K yayın yaklaşık 25 Mbps, bir görüntülü görüşme 3–5 Mbps kullanır. Akşam saatlerinde iki 4K yayın ve bir görüntülü toplantı aynı anda yapılıyorsa toplam ihtiyaç 60 Mbps civarındadır; Wi-Fi kayıplarıyla birlikte 100 Mbps rahat bir paydır.

## Yükleme hızını unutmayın

Fiber paketlerde yükleme hızı genellikle yüksektir, kablosuz ve bakır hatlı paketlerde ise belirgin biçimde düşüktür. Görüntülü toplantı yapıyor, bulut yedeklemesi kullanıyor veya canlı yayın açıyorsanız yükleme hızı, indirme hızından daha belirleyicidir.

## Hız mı, ping mi?

Online oyunda belirleyici olan hız değil gecikmedir (ping). 100 Mbps'lik fiber bağlantı, 500 Mbps'lik ama yüksek gecikmeli bir bağlantıdan oyunda daha iyi sonuç verebilir. Ayrıntılar için [ping düşürme rehberimize](/blog/ping-nasil-dusurulur) bakın.

## Mbps ile MB/s farkı

Operatörler hızı megabit (Mbps) cinsinden yazar, indirme programları ise megabayt (MB/s) gösterir. 1 bayt 8 bittir; 100 Mbps bağlantıda teorik indirme hızı yaklaşık 12,5 MB/s'dir.

## Karar vermeden önce ölçün

Mevcut bağlantınızın gerçek hızını ölçmeden karar vermeyin. [Hız testi](/hiz-testi) yapıp sonucu paketinizle karşılaştırın. Çoğu ev için iyi bir başlangıç noktası olan [100 Mbps internet paketlerini](/internet/100-mbps) operatörlere göre yan yana görebilirsiniz.`,
  },
  {
    title: "Türkiye'de 5G: Nasıl Kullanılır, Neye Dikkat Etmeli? (2026)",
    slug: "turkiyede-5g-nasil-kullanilir",
    category: "Rehber",
    excerpt:
      "5G 1 Nisan 2026'da 81 ilde ticari olarak başladı. Telefonunuzda 5G'yi kullanmak için gerekenler ve tarife seçerken dikkat edilecekler.",
    content: `Türkiye'de 5G hizmeti 1 Nisan 2026'da Turkcell, Vodafone ve Türk Telekom'da 81 ilde aynı anda ticari olarak başladı. Kapsama ilk aşamada il ve ilçe merkezlerinde yoğundur ve operatörlerin açıkladığı plana göre genişlemeye devam ediyor.

## 5G kullanmak için gerekenler

Üç koşulun birlikte sağlanması gerekir:

- Telefonunuzun 5G desteklemesi
- Bulunduğunuz noktada 5G kapsaması olması
- Hattınızın 5G kullanımına açık olması

Bu üçünden biri eksikse telefon otomatik olarak 4.5G'ye geçer; aramalarınız ve internetiniz kesilmez.

## Telefonum 5G destekliyor mu?

Ayarlar menüsündeki mobil ağ seçeneklerinde "tercih edilen ağ türü" listesine bakın. Listede 5G seçeneği yoksa cihaz 5G desteklemiyordur ya da yazılım güncellemesi gerekiyordur. Cihazın üreticisinin teknik özellik sayfası da bunu gösterir.

## 5G'nin getirdikleri

- Daha yüksek indirme ve yükleme hızları
- Kalabalık ortamlarda (stadyum, konser) daha kararlı bağlantı
- Daha düşük gecikme; bulut oyun ve görüntülü görüşmede fark edilir

## Tarife seçerken dikkat edin

5G daha yüksek hız sağlar, ancak hız arttıkça veri tüketimi de artar. Aynı videoyu daha yüksek çözünürlükte izlediğinizde paketiniz daha hızlı biter.

- Aylık GB miktarını gerçek kullanımınıza göre seçin.
- Paket bittiğinde uygulanacak ücreti ve hız kısıtını öğrenin.
- Video uygulamalarında mobil veri kalitesini sınırlamak tüketimi belirgin azaltır.

Güncel 5G tarifelerini [faturalı hat tarifeleri](/mobil-tarifeler/faturali) sayfasında karşılaştırabilirsiniz.

## Evde 5G internet

Fiber altyapısı olmayan adreslerde 5G modemli ev interneti bir seçenektir. Kapsamanın evinizin içinde de güçlü olduğundan emin olun; mobil şebeke üzerinden çalışan ev internetinde hız, baz istasyonunun yoğunluğuna göre gün içinde değişebilir. Seçenekler için [kablosuz internet paketlerine](/internet/kablosuz) bakabilirsiniz.

Mevcut bağlantınızın gerçek hızını görmek için [hız testi](/hiz-testi) sayfamızı kullanabilirsiniz.`,
  },
  {
    title: "Wi-Fi Hızınızı Artırmanın 8 Yolu",
    slug: "wifi-hizi-nasil-artirilir",
    category: "Rehber",
    excerpt:
      "Paketiniz hızlı ama evde internet yavaş mı? Modem yerinden kanal seçimine, ek ücret ödemeden Wi-Fi hızını artırmanın pratik yolları.",
    content: `Paketinizin hızı ile cihazınıza ulaşan hız çoğu zaman aynı değildir. Aradaki fark genellikle hattan değil, evin içindeki kablosuz bağlantıdan kaynaklanır. Yeni pakete geçmeden önce aşağıdaki adımları deneyin.

## Önce sorunun yerini bulun

Bilgisayarı modeme Ethernet kablosuyla bağlayıp [hız testi](/hiz-testi) yapın. Kabloda hız normalse sorun hatta değil, Wi-Fi'dadır ve aşağıdaki adımlar işe yarar. Kabloda da düşükse sorun hatta veya modemdedir; operatörünüze arıza kaydı açın.

## Wi-Fi hızını artırmanın 8 yolu

### 1. Modemi doğru yere koyun
Modemi evin ortasına ve yükseğe taşıyın. Dolap içi, televizyon arkası ve yere yakın konumlar sinyali belirgin biçimde zayıflatır. Kalın beton duvarlar, aynalar ve akvaryumlar da sinyali keser.

### 2. 5 GHz bandını kullanın
Modeminiz destekliyorsa yakın odalarda 5 GHz ağına bağlanın. 2,4 GHz daha uzağa ulaşır ama daha yavaştır ve komşu ağlarla daha çok çakışır.

### 3. Kanalı değiştirin
Apartmanlarda onlarca ağ aynı kanalı kullanabilir. Modem arayüzünden kanal seçimini otomatiğe alın ya da daha boş bir kanal seçin. Arayüze giriş için [modem ayarları rehberimize](/blog/modem-arayuzu-wifi-sifresi-degistirme) bakın.

### 4. Modemi yeniden başlatın ve güncelleyin
Uzun süre kapanmadan çalışan modemlerde performans düşebilir; üretici yazılım güncellemeleri kararlılığı artırır.

### 5. Bağlı cihazları gözden geçirin
Arka planda güncelleme indiren konsol, televizyon veya bulut yedeklemesi yapan bir bilgisayar diğer cihazların hızını düşürür. Tanımadığınız cihaz görürseniz Wi-Fi şifresini değiştirin.

### 6. Sabit cihazları kabloya alın
Televizyon, oyun konsolu ve masaüstü bilgisayar gibi yeri değişmeyen cihazları kabloyla bağlamak, kablosuz ağı telefon ve tabletlere bırakır.

### 7. Geniş evde mesh sistemi düşünün
Basit tekrarlayıcılar hızı yarıya indirebilir; mesh sistemler kapsamayı daha verimli dağıtır.

### 8. Eski cihazların sınırını hesaba katın
Birkaç yıllık telefon veya dizüstü bilgisayarlar yeni Wi-Fi standartlarını desteklemediği için modem ne kadar hızlı olursa olsun belirli bir hızın üzerine çıkamaz.

## Hâlâ yavaşsa

Bu adımlardan sonra kabloyla ölçülen hız da paketinizin belirgin altında kalıyorsa operatörünüze arıza kaydı açın. Adresinizde fiber varsa [fiber internet paketleri](/internet/fiber) hem hız hem kararlılık açısından en güçlü seçenektir.`,
  },
  {
    title: "İnternet Faturası Nasıl Düşürülür? 2026 Zamlarına Karşı 6 Öneri",
    slug: "internet-faturasi-nasil-dusurulur",
    category: "Rehber",
    excerpt:
      "2026'da ev interneti fiyatları yükseldi. Taahhüt bitimi, peşin ödeme, doğru hız seçimi ve kampanya takibiyle aylık faturayı düşürmenin yolları.",
    content: `2026 yılında ev interneti fiyatlarında belirgin artışlar yaşandı. Örneğin TurkNet, 19 Haziran 2026'dan itibaren 100 Mbps paketinin aylık ücretini 699,90 TL'den 949,90 TL'ye yükseltti. Diğer operatörlerde de kampanya fiyatları dönem dönem güncelleniyor. Faturanızı düşürmek için aşağıdaki adımları değerlendirin.

## 1. Gerçek ihtiyacınızı ölçün

Çoğu evde 100 Mbps yeterlidir. [Hız testi](/hiz-testi) yapın ve [kaç Mbps internet yeterli](/blog/kac-mbps-internet-yeterli) rehberimizdeki hesabı uygulayın. Kullanmadığınız bir hıza fazla ödüyorsanız bir alt pakete geçmek en hızlı tasarruftur.

## 2. Taahhüt bitiş tarihini takip edin

Taahhüt sona erdiğinde abonelik genellikle kampanyasız liste fiyatından devam eder. Bitişten önce operatörünüzü arayıp yenileme kampanyası isteyin ve teklifi diğer operatörlerin yeni müşteri fiyatlarıyla karşılaştırın.

## 3. Peşin ödeme seçeneklerine bakın

Bazı operatörler 12 aylık peşin ödemede aylık maliyeti belirgin biçimde düşürür ve fiyatı bu süre boyunca sabitler. Toplam tutarı tek seferde ödeyebiliyorsanız bu seçenek zamlara karşı da koruma sağlar.

## 4. Yeni müşteri kampanyalarını karşılaştırın

Operatörler yeni abonelere ilk aylarda indirimli fiyat sunar. İndirimli dönem bittiğinde ödeyeceğiniz tutarı da hesaba katarak toplam maliyeti karşılaştırın; yalnız ilk ayın fiyatına bakmayın.

## 5. Ek ücretleri kontrol edin

Modem kirası, kurulum bedeli ve ek hizmetler (TV, statik IP, ek hız paketi) faturayı büyütebilir. Faturanızı satır satır inceleyin ve kullanmadığınız ek hizmetleri kapatın.

## 6. Taahhütlü ve taahhütsüz fiyatı karşılaştırın

Kısa süre kalacaksanız cayma bedeli riskini, uzun süre kalacaksanız aylık farkın toplamını karşılaştırın. Ayrıntılı hesap için [taahhütlü mü taahhütsüz mü](/blog/taahhutlu-mu-taahhutsuz-mu-internet) rehberimize bakın.

## 7. Ev ve mobil hattı birlikte değerlendirin

Bazı operatörler ev interneti ve mobil hattı birlikte alanlara indirim tanımlar. İki hizmetin toplam maliyetini, ayrı operatörlerden almakla karşılaştırarak karar verin.

## Güncel fiyatları karşılaştırın

Paketleri fiyat, hız ve taahhüde göre yan yana görmek için [ev interneti karşılaştırma](/paket-karsilastir) sayfamızı ve [en ucuz ev interneti](/internet/en-ucuz) listesini kullanabilirsiniz. Başvuru öncesi kesin fiyatı mutlaka operatörün resmi sitesinden doğrulayın.`,
  },
  {
    title: "Altyapı Sorgulama Nasıl Yapılır? Fiber, VDSL ve Kablosuz Rehberi",
    slug: "altyapi-sorgulama-nasil-yapilir",
    category: "Rehber",
    excerpt:
      "Adresinize hangi internetin gelebileceğini öğrenmenin yolu altyapı sorgulamadır. FTTH, FTTB, VDSL sonuçları ne anlama gelir, port yoksa ne yapılır?",
    content: `Ev interneti seçerken ilk adım fiyat değil, adresinizdeki altyapıdır. Aynı mahallede bir binaya fiber gelirken yan binaya gelmeyebilir; bu yüzden sorgu her zaman tam adresle yapılır.

## Sorgu nasıl yapılır?

Operatörlerin resmi sitelerinde "altyapı sorgulama" ekranı bulunur. İl, ilçe, mahalle, sokak, bina ve daire numarasını sırayla seçersiniz. Sonuç ekranı adresinize sunulabilecek en yüksek hızı ve bağlantı türünü gösterir.

- Bilgileri tapu veya fatura adresinizle aynı biçimde girin; yanlış daire seçimi farklı sonuç verebilir.
- Birden fazla operatörde sorgu yapın: farklı operatörler farklı altyapı kullanabilir.
- Yeni binalarda adres sisteme geç işlenebilir; sonuç çıkmazsa operatörü arayın.

## Sonuç ekranındaki kısaltmalar

- FTTH (eve kadar fiber): Optik kablo dairenize kadar gelir. En yüksek hızlar ve en düşük gecikme bu altyapıdadır.
- FTTB (binaya kadar fiber): Fiber binaya kadar gelir, daireye bina içi kabloyla ulaşır. Hız genellikle FTTH'ye yakındır.
- VDSL / FTTC (sokak dolabına kadar fiber): Dolaptan eve bakır hat kullanılır; hız, dolaba olan mesafeye göre düşer.
- ADSL: Tamamen bakır hat üzerinden çalışan eski altyapıdır; hızlar düşüktür.

## "Boş port yok" ne demek?

Altyapı olsa bile sokak dolabında ya da santralde boş bağlantı noktası (port) kalmamış olabilir. Bu durumda başvurunuz sıraya alınır. Beklemek istemiyorsanız [kablosuz internet seçeneklerine](/internet/kablosuz) bakabilirsiniz; kurulum gerektirmez.

## Altyapınızı öğrendikten sonra

Adresinize fiber geliyorsa [fiber internet paketlerini](/internet/fiber) karşılaştırın. Mevcut bağlantınızın gerçek hızını görmek için önce [hız testi](/hiz-testi) yapmanız, ne kadar hıza ihtiyacınız olduğunu anlamanıza yardımcı olur.`,
  },
  {
    title: "Cayma Bedeli Nedir, Nasıl Hesaplanır? Taahhüt Bozma Rehberi",
    slug: "cayma-bedeli-nedir-nasil-hesaplanir",
    category: "Rehber",
    excerpt:
      "Taahhüt bitmeden aboneliği iptal edince ödenen cayma bedelinin üst sınırı mevzuatla belirlenir. Hesaplama mantığı ve bedel ödenmeyen durumlar.",
    content: `Taahhütlü bir internet ya da mobil hat aboneliğini süre dolmadan sonlandırırsanız operatör cayma bedeli talep edebilir. Bu bedel keyfî belirlenemez; elektronik haberleşme mevzuatı bir üst sınır koyar.

## Hesaplamanın mantığı

Taahhüt karşılığında size indirimli fiyat, ücretsiz modem veya cihaz gibi avantajlar sağlanır. Erken ayrılırsanız operatör bu avantajların bir kısmını geri ister. Mevzuata göre tüketiciden istenebilecek tutar, şu iki tutardan DÜŞÜK olanıdır:

- Fesih tarihine kadar size sağlanmış indirimlerin ve cihaz gibi diğer avantajların toplamı
- Taahhüdün kalan ayları için ödeyecek olduğunuz ücretlerin toplamı

Yani taahhüdün sonuna çok az kalmışsa cayma bedeli de buna bağlı olarak düşük kalır.

## Örnek

Aylık liste fiyatı 1.000 ₺ olan bir paketi taahhütle 800 ₺'ye aldığınızı ve 12 aylık taahhüdün 9. ayında ayrıldığınızı düşünün. Bu sürede aldığınız indirim 9 × 200 = 1.800 ₺'dir. Kalan 3 ayın ücreti 3 × 800 = 2.400 ₺'dir. Düşük olan tutar, yani 1.800 ₺, istenebilecek üst sınırdır (cihaz veya ek avantaj yoksa).

## Cayma bedeli ödenmeyen durumlar

- Taşındığınız adreste operatör aynı nitelikte hizmet sunamıyorsa aboneliği bedelsiz sonlandırma hakkınız vardır. Altyapı olmadığını yazılı olarak belgelemeniz önemlidir.
- Operatör sözleşme koşullarını aleyhinize tek taraflı değiştirirse, belirli bir süre içinde bedelsiz fesih hakkı doğabilir.

## Pratik öneriler

Fesih talebinizi yazılı kanallardan iletin ve sözlü verilen bilgilere güvenmeyin. Faturanızda beklenenden yüksek bir cayma bedeli görürseniz önce operatöre itiraz edin, sonuç alamazsanız tüketici hakem heyetine başvurabilirsiniz.

Taahhüde girmeden önce [taahhütsüz paketleri](/internet/taahhutsuz) de karşılaştırmanız, ileride bu hesapla uğraşmamanızı sağlar.

⚖️ Bu yazı genel bilgilendirme amaçlıdır; kesin tutar için sözleşmenizi ve mevzuatın güncel metnini kontrol edin.`,
  },
  {
    title: "Ping Nasıl Düşürülür? Oyun ve Görüntülü Görüşme İçin 7 Öneri",
    slug: "ping-nasil-dusurulur",
    category: "Rehber",
    excerpt:
      "Yüksek ping oyunda gecikme ve görüntülü görüşmede donma demektir. Kablolu bağlantıdan sunucu seçimine kadar ping'i düşürmenin pratik yolları.",
    content: `Ping, bilgisayarınızdan gönderilen bir verinin sunucuya gidip geri dönme süresidir ve milisaniye (ms) ile ölçülür. İndirme hızınız yüksek olsa bile ping yüksekse online oyunda gecikme, görüntülü görüşmede donma yaşarsınız.

## Kaç ms iyi sayılır?

- 40 ms altı: çok iyi, rekabetçi oyunlar için ideal
- 40–80 ms: çoğu kullanım için sorunsuz
- 100 ms üzeri: oyunda ve canlı görüşmede fark edilir gecikme

Önce mevcut değerinizi [hız testi](/hiz-testi) ile ölçün; böylece yaptığınız değişikliğin etkisini görebilirsiniz.

## Ping'i düşürmenin yolları

### 1. Kabloyla bağlanın
Wi-Fi, özellikle duvar ve mesafe arttıkça gecikmeyi ve dalgalanmayı artırır. Oyun bilgisayarını veya konsolu modeme Ethernet kablosuyla bağlamak en etkili adımdır.

### 2. Arka plandaki yükü durdurun
Aynı ağda büyük dosya indirmesi, bulut yedeklemesi veya yüksek çözünürlüklü yayın varsa ping yükselir. Oyun sırasında bu işlemleri duraklatın.

### 3. Doğru sunucuyu seçin
Oyunlarda size coğrafi olarak en yakın sunucuyu (örneğin Avrupa) seçin. Uzak sunucu, hattınız ne kadar iyi olursa olsun ping'i artırır.

### 4. Modemi yeniden başlatın ve güncelleyin
Uzun süre kapanmadan çalışan modemlerde performans düşebilir. Modem yazılımının güncel olduğundan emin olun.

### 5. 5 GHz bandını kullanın
Kablo kullanamıyorsanız modeme yakın odada 5 GHz Wi-Fi ağına bağlanın; 2,4 GHz daha kalabalıktır.

### 6. VPN'i kapatın
VPN trafiği ek bir sunucu üzerinden geçirir ve genellikle ping'i artırır.

### 7. Altyapıyı değerlendirin
Tüm adımlara rağmen ping yüksekse sorun bağlantı türündedir. Fiber bağlantılarda ping genellikle 20 ms'in altındadır; kablosuz (mobil şebeke) internette daha yüksek ve değişkendir. Adresinizde fiber varsa [fiber internet paketlerine](/internet/fiber) geçmek kalıcı çözümdür.`,
  },
  {
    title: "Taşınırken İnternet: Nakil mi, Yeni Abonelik mi?",
    slug: "tasinirken-internet-nakil-mi-yeni-abonelik-mi",
    category: "Rehber",
    excerpt:
      "Yeni eve taşınırken internet aboneliğini taşımak mı, iptal edip yeni abonelik açmak mı mantıklı? Nakil süreci, altyapı kontrolü ve cayma bedeli.",
    content: `Taşınma sürecinde internet çoğu zaman son ana kalır ve yeni evde günlerce bağlantısız kalınır. Doğru planlama ile bu süre kısaltılabilir.

## Önce yeni adreste altyapıyı kontrol edin

Taşınmadan önce mevcut operatörünüzün yeni adresinize hizmet verip veremediğini öğrenin. Bunun için operatörün sitesindeki altyapı sorgulama ekranını kullanabilirsiniz. Ayrıntılar için [altyapı sorgulama rehberimize](/blog/altyapi-sorgulama-nasil-yapilir) bakın.

## Nakil (adres değişikliği)

Mevcut operatörünüz yeni adreste hizmet verebiliyorsa aboneliğinizi taşıyabilirsiniz. Bu durumda taahhüdünüz devam eder ve cayma bedeli doğmaz.

- Nakil talebini taşınma tarihinden önce verin; kurulum randevusu birkaç gün sürebilir.
- Nakil ücreti ve yeni adresteki hız, sözleşmenize ve altyapıya göre değişebilir; talep öncesi sorun.
- Yeni adreste altyapı daha düşük hızdaysa paketiniz değişebilir.

## Yeni adreste altyapı yoksa

Operatörünüz yeni adresinizde aynı nitelikte hizmet sunamıyorsa aboneliği cayma bedeli ödemeden sonlandırma hakkınız vardır. Bu durumu yazılı olarak belgeleyin ve fesih talebinizi yazılı kanaldan iletin. Ayrıntılar için [cayma bedeli rehberimize](/blog/cayma-bedeli-nedir-nasil-hesaplanir) bakın.

## Taşınma öncesi kontrol listesi

- Taşınma tarihini netleştirdiğiniz anda yeni adreste altyapı sorgusu yapın.
- Nakil veya yeni abonelik talebini en az bir hafta önceden verin.
- Eski adresteki modemin operatöre ait olup olmadığını öğrenin; iade gerekiyorsa teslim şeklini sorun.
- Taahhüt bitiş tarihinizi ve olası cayma bedelini yazılı olarak teyit edin.
- Yeni adreste kurulum günü evde bulunabileceğiniz bir randevu alın.

## Nakil mi, yeni abonelik mi?

Taahhüdünüzün sonuna yaklaştıysanız veya yeni adreste başka bir operatör daha hızlı ya da ucuz paket sunuyorsa, nakil yerine yeni abonelik daha avantajlı olabilir. Bu durumda olası cayma bedelini yeni paketin sağlayacağı tasarrufla karşılaştırın.

## Geçiş dönemi için kablosuz internet

Kurulum beklerken bağlantısız kalmamak için [kablosuz internet](/internet/kablosuz) çözümleri prize takıldığı anda çalışır. Kısa süre kalacağınız bir adreste [taahhütsüz paketler](/internet/taahhutsuz) de esneklik sağlar.

⚖️ Bu yazı genel bilgilendirme amaçlıdır; sözleşme koşullarınızı operatörünüzden teyit edin.`,
  },
  {
    title: "Modem Arayüzüne Giriş ve Wi-Fi Şifresi Değiştirme",
    slug: "modem-arayuzu-wifi-sifresi-degistirme",
    category: "Rehber",
    excerpt:
      "Modem arayüzüne nasıl girilir, Wi-Fi adı ve şifresi nasıl değiştirilir? Güvenli bir ev ağı için adım adım kontrol listesi.",
    content: `Varsayılan Wi-Fi şifresini kullanmak ağınızı yabancılara açık hâle getirebilir. Modem arayüzünden şifreyi ve diğer temel ayarları birkaç dakikada değiştirebilirsiniz.

## Arayüze giriş

- Bilgisayarı veya telefonu modemin ağına bağlayın.
- Tarayıcının adres çubuğuna modemin yerel adresini yazın. Bu adres çoğunlukla modemin altındaki etikette yazar; sık kullanılanlar 192.168.1.1 ve 192.168.0.1'dir.
- Etiketteki kullanıcı adı ve şifreyle giriş yapın. Etikette yoksa operatörünüzün destek sayfasına bakın.

Adres açılmıyorsa cihazınızın gerçekten modemin ağına bağlı olduğunu ve mobil veriyi kapattığınızı kontrol edin.

## Wi-Fi adı ve şifresini değiştirme

Kablosuz (Wireless / WLAN) menüsünde ağ adını (SSID) ve şifreyi değiştirebilirsiniz.

- Şifre en az 12 karakter olsun; harf, rakam ve sembol karıştırın.
- Şifreleme türü olarak WPA2 veya destekleniyorsa WPA3 seçin.
- Ağ adına adınızı, adresinizi veya daire numaranızı yazmayın.
- 2,4 GHz ve 5 GHz ağlarına aynı ya da farklı ad verebilirsiniz; farklı ad, hangi banda bağlandığınızı görmenizi kolaylaştırır.

## Güvenlik için ek adımlar

- Modem yönetim şifresini de varsayılandan farklı bir şifreyle değiştirin.
- WPS özelliğini kullanmıyorsanız kapatın.
- Misafirler için ayrı bir misafir ağı açın; ana ağınızdaki cihazlara erişemezler.
- Modem yazılımını güncel tutun.
- Bağlı cihazlar listesini ara sıra kontrol edin; tanımadığınız cihaz varsa şifreyi değiştirin.

## Değişiklikten sonra

Ayarları kaydettiğinizde modem kısa süre yeniden başlayabilir ve tüm cihazların yeni şifreyle tekrar bağlanması gerekir. Akıllı televizyon, yazıcı ve akıllı ev cihazlarını da güncellemeyi unutmayın.

Wi-Fi hızınızın beklentinin altında kaldığını düşünüyorsanız [hız testi](/hiz-testi) yapın ve [Wi-Fi hızını artırma rehberimize](/blog/wifi-hizi-nasil-artirilir) göz atın.`,
  },
  {
    title: "Superbox 5G Kapsama ve Adres Sorgulama Nasıl Yapılır?",
    slug: "superbox-5g-kapsama-ve-adres-sorgulama",
    category: "Rehber",
    excerpt:
      "Superbox 5G adresinizde çalışır mı? Adres sorgusu nasıl yapılır, sonuç ne anlama gelir ve sorgu olumsuz çıkarsa hangi seçenekler kalır?",
    content: `Superbox 5G'nin adresinizde kullanılıp kullanılamayacağını, başvuru sırasında yapılan adres sorgusu belirler. Operatörün Superbox başvuru ekranına il, ilçe, mahalle, sokak ve bina bilgilerinizi girersiniz; sistem o adreste hizmetin uygun olup olmadığını gösterir. Telefonunuzda 5G simgesi görmeniz tek başına yeterli değildir; belirleyici olan bu sorgunun sonucudur.

## Superbox nasıl çalışır?

Superbox, sabit hat yerine mobil şebekeyi kullanan bir ev interneti modemidir. Fiber ya da bakır kablo gerekmez; modem prize takılır ve baz istasyonuna bağlanır. Operatörün açıklamasına göre hizmet, 5G ve 4.5G hizmet kalitesinin uygun olduğu yerlerde kullanılabilir. Hız; kapsama alanına, şebeke yoğunluğuna ve kullanılan cihaza göre değişir. Paket seçerken sabit bir hız değeri beklemeyin.

## Adres sorgusu adım adım

- Operatörün resmi sitesinde ya da uygulamasında Superbox başvuru ekranını açın.
- Adresi eksiksiz girin: il, ilçe, mahalle, sokak, bina ve daire. Yan binanın sonucu sizin binanız için geçerli değildir.
- Sonuç ekranında adresinize sunulan paketleri ve kota seçeneklerini not edin.
- Sorgu olumsuzsa ya da adresiniz listede çıkmıyorsa sonucu operatörün müşteri hizmetlerine teyit ettirin; yeni binalar sisteme geç işlenebilir.

## Telefon 5G çekiyor ama sorgu olumsuz çıkıyorsa

Adres sorgusu, telefonunuzun o an gösterdiği sinyalle aynı şey değildir. Telefon 5G'ye bağlanırken sorgunun olumsuz sonuç verdiği durumlar olabilir. Bu durumda yapılacak şey sonucu operatöre sormaktır.

## Kapsama var, peki hız yeterli olur mu?

Sorgunun olumlu çıkması, evin her odasında aynı hızı alacağınız anlamına gelmez.

- Aynı operatörün hattını kullanan bir telefonla evin farklı noktalarında [hız testi](/hiz-testi) yapın. Sonuç fikir verir; modemin alacağı değer farklı olabilir.
- Testi akşam saatlerinde de tekrarlayın. Mobil şebekede yoğun saatlerde hız düşebilir.
- Modemi pencereye yakın ve yüksek bir noktaya koymak sinyali iyileştirebilir.
- Teslimattan sonra hızdan memnun kalmazsanız hangi koşullarda vazgeçebileceğinizi başvurudan önce sorun.

## Sorguladığınız adres neden önemli?

Turkcell'in kampanya koşullarına göre Superbox 5G Evinde paketleri, satın alırken beyan ettiğiniz hizmet adresinde kullanım içindir; başka bir adreste geçici kullanım için ayrı bir ek paket sunulur. Koşullar kampanyaya göre değişebilir; başvurmadan önce güncel koşulu teyit edin. Taşınacaksanız yeni adres için sorguyu yeniden yapın ve adres değişikliğinin nasıl işlediğini operatöre sorun. Kota tarafını [Superbox kotası bitince ne olur](/blog/superbox-kotasi-bitince-ne-olur) yazısında anlattık.

## Sorgu olumsuzsa seçenekleriniz

- Adresinizde sabit altyapı olup olmadığına bakın. Adımlar [altyapı sorgulama rehberinde](/blog/altyapi-sorgulama-nasil-yapilir) yer alıyor.
- Fiber varsa iki seçeneği [Superbox mı fiber mi](/blog/superbox-mi-fiber-mi) yazısındaki ölçütlerle karşılaştırın.
- Diğer altyapısız seçenekler için [kablosuz internet paketlerine](/internet/kablosuz) bakın.

Güncel Superbox paketleri ve fiyatları [Superonline paketleri sayfasında](/internet/superonline) listelenir. Koşullar kampanyaya göre değişir; başvurudan önce operatörün güncel metnini okuyun.`,
  },
  {
    title: "Superbox Kotası Bitince Ne Olur?",
    slug: "superbox-kotasi-bitince-ne-olur",
    category: "Rehber",
    excerpt:
      "Kotalı Superbox paketinde kota dolunca internet kullanımı durur. Ek paket seçenekleri, kotayı takip etme ve ay sonunu getirmenin yolları.",
    content: `Turkcell'in Superbox paket sayfalarında, kotalı paketlerde kota dolduğunda internet kullanımının durduğu ve devam etmek için ek paket gerektiği belirtiliyor. Koşullar pakete ve kampanyaya göre değişebildiği için kendi paketinizin koşullarını operatörün sayfasından ya da uygulamasından kontrol edin. Kota dolduğunda yapabilecekleriniz ek paket almak, yeni fatura dönemini beklemek ya da paketi yükseltmektir.

## Kota dolunca seçenekler

- Ek paket almak: Operatörün sayfalarında Superbox için ayrı ek paketler listeleniyor; satın alma kanalı olarak operatörün uygulaması ve müşteri hizmetleri gösteriliyor.
- Yeni dönemi beklemek: Kotanın hangi tarihte yenilendiğini faturanızdan ya da uygulamadan öğrenin.
- Paketi yükseltmek: Kotayı her ay aşıyorsanız daha yüksek kotalı pakete geçmek, her ay ek paket almaktan daha hesaplı olabilir. Taahhüt içindeyseniz paket değişikliğinin taahhüdü nasıl etkilediğini sorun.

Ek paketlerin fiyatı ve içeriği sık değişir. Bu yüzden burada rakam vermiyoruz; güncel tutarı satın almadan önce operatörün ekranında görürsünüz.

## Kota neden beklenenden hızlı biter?

Ev internetinde kullanım, telefondaki mobil internetten çok daha yüksektir. Kotayı en çok şunlar tüketir:

- Televizyonda yüksek çözünürlüklü video. Çözünürlük arttıkça saatlik tüketim katlanır.
- Oyun konsolu ve bilgisayar güncellemeleri. Tek bir oyun güncellemesi onlarca GB olabilir.
- Bulut yedekleme. Telefonların fotoğraf yedeği Wi-Fi'a bağlanınca kendiliğinden başlar.
- Güvenlik kameraları. Sürekli buluta kayıt yapan kamera gün boyu veri gönderir.

## Kotayı ay sonuna yetirmek için

- Kalan kotayı operatörün uygulamasından düzenli izleyin. Kota azaldığında gelen bilgilendirme mesajlarını kapatmayın.
- Yayın uygulamalarında video kalitesini otomatik yerine sabit bir düzeye alın.
- Otomatik güncellemeleri ve bulut yedeklemeyi kapatın ya da elle başlatın.
- Wi-Fi şifrenizi güçlü tutun. Tanımadığınız cihaz kotanızı tüketebilir; adımlar [modem arayüzü rehberinde](/blog/modem-arayuzu-wifi-sifresi-degistirme) yer alıyor.

## Hangi kota size yeter?

Bunu tahminle değil ölçümle belirleyin. Mevcut bağlantınızın modem arayüzünde ya da operatör uygulamasında son ayların toplam kullanımı görünür. Kullanım geçmişiniz yoksa ilk ay kalan kotayı haftada bir not edin ve dört haftalık toplamı çıkarın.

Evde birkaç kişi her akşam video izliyorsa kotalı paket sizi sürekli ek pakete itebilir. Adresinizde sabit altyapı varsa kotasız [fiber paketleri](/internet/fiber) toplamda daha uygun olabilir. İki seçeneğin farklarını [Superbox mı fiber mi](/blog/superbox-mi-fiber-mi) yazısında ölçütleriyle anlattık.

## Kota bitti ama internet yavaş da olsa çalışıyorsa

Bu, paketinizin koşullarının operatörün sayfalarında belirtilenden farklı olabileceğini gösterir. Fatura sürprizi yaşamamak için aşım durumunda ücret doğup doğmadığını operatöre sorun ve yanıtı yazılı isteyin.

Güncel kota seçenekleri ve fiyatlar için [kablosuz internet paketleri](/internet/kablosuz) sayfasına bakabilirsiniz.`,
  },
  {
    title: "Yazlık ve Kısa Süreli İnternet Seçenekleri",
    slug: "yazlik-ve-kisa-sureli-internet-secenekleri",
    category: "Rehber",
    excerpt:
      "Yazlıkta ya da birkaç ay kalacağınız adreste internet için üç yol var: taahhütsüz sabit internet, kablosuz modem ve mobil hat. Hangisi ne zaman mantıklı?",
    content: `Yılın yalnız birkaç ayı kullanacağınız bir adres için üç yol vardır: taahhütsüz sabit internet, altyapı gerektirmeyen kablosuz ev interneti ve mobil hattınızın internetini paylaşmak. Kısa süreli kullanımda belirleyici olan aylık fiyat değil, toplam maliyet ve çıkış koşullarıdır. On iki aylık taahhüde girip üç ay kullanmak çoğu zaman en pahalı yoldur.

## 1. Taahhütsüz sabit internet

Adreste fiber ya da VDSL altyapısı varsa [taahhütsüz paketler](/internet/taahhutsuz) istediğiniz ay sonlandırılabilir.

- Aylık ücret taahhütlü pakete göre genellikle daha yüksektir.
- Kurulum için teknisyen randevusu gerekir; yazlık bölgelerinde sezon başında randevular uzayabilir. Başvuruyu gitmeden önce yapın.
- Kurulum, aktivasyon ya da modem ücreti alınıp alınmadığını sorun. Kısa kullanımda bu tek seferlik kalemler toplamı belirgin biçimde artırır.
- Sezon sonunda aboneliği iptal etmeyi unutmayın. Adımlar [internet iptali rehberinde](/blog/internet-iptali-adimlar-ve-e-devlet) yer alıyor.

## 2. Kablosuz ev interneti

Mobil şebeke üzerinden çalışan modemler kurulum gerektirmez; prize takılır. Altyapısı olmayan yazlık sitelerinde çoğu zaman tek ev interneti seçeneği budur.

- Hizmetin adresinizde sunulup sunulmadığını başvurudan önce sorgulayın. Adımlar [Superbox kapsama ve adres sorgulama](/blog/superbox-5g-kapsama-ve-adres-sorgulama) yazısında.
- Paketlerin çoğu kotalıdır ve bir kısmı taahhütlüdür. Taahhüt süresini ve kota dolunca ne olduğunu sözleşmeden okuyun.
- Turkcell'in kampanya koşullarına göre Superbox evde kullanım paketleri beyan edilen hizmet adresi içindir; başka adreste kullanım için ayrı bir ek paket sunulur. Modemi kışın evinize götürmeyi düşünüyorsanız başvurmadan önce güncel koşulu teyit edin.
- Yazlık bölgelerinde nüfus sezonda katlanır; akşam saatlerinde hız düşebilir.

Güncel seçenekler [kablosuz internet paketleri](/internet/kablosuz) sayfasında listelenir.

## 3. Mobil hattın internetini paylaşmak

Kısa tatiller ve hafif kullanım için ayrı bir abonelik açmadan telefonunuzun internetini paylaşabilirsiniz.

- Tarifenizdeki internet miktarı yetmiyorsa ek paket alın ya da tarifenizi geçici olarak yükseltin.
- Tarifenizde internet paylaşımına ilişkin bir sınır olup olmadığını kontrol edin.
- Telefon sürekli modem olarak çalışırken ısınır ve pili hızlı tükenir; şarjda tutun.

Tarifeleri [mobil tarifeler](/mobil-tarifeler) sayfasında karşılaştırabilirsiniz.

## Hangisi ne zaman mantıklı?

- Bir iki hafta, hafif kullanım: mobil hat paylaşımı.
- İki dört ay, altyapı var, evden çalışma ya da kalabalık aile: taahhütsüz sabit internet.
- Altyapı yok ya da kurulum beklemek istemiyorsunuz: kablosuz ev interneti.
- Her yaz aynı adrese gidiyorsunuz: aboneliği sezon dışında dondurma seçeneği olup olmadığını operatöre sorun. Koşullar ve ücret operatöre göre değişir.

## Toplam maliyeti hesaplayın

Her seçenek için aynı hesabı yapın: aylık ücret × kalacağınız ay sayısı + tek seferlik ücretler + varsa erken çıkış bedeli. Taahhütlü bir pakete girecekseniz erken çıkışta ne ödeyeceğinizi [cayma bedeli rehberinden](/blog/cayma-bedeli-nedir-nasil-hesaplanir) hesaplayın.

Kararı vermeden önce adresteki mobil sinyali ve varsa komşu bağlantısını [hız testi](/hiz-testi) ile ölçmek, hangi seçeneğin gerçekten çalışacağını gösterir.`,
  },
  {
    title: "Taahhüdü Biten Abone Ne Yapmalı?",
    slug: "taahhudu-biten-abone-ne-yapmali",
    category: "Rehber",
    excerpt:
      "Taahhüt bitince abonelik sürer ama fiyat taahhütsüz tarifeye döner. Bitiş tarihini öğrenme, yenileme teklifi isteme ve operatör değiştirme adımları.",
    content: `Taahhüt süreniz dolduğunda aboneliğiniz kendiliğinden sona ermez; hizmet devam eder, ancak yeni bir taahhüt vermediyseniz taahhütsüz fiyat üzerinden faturalanırsınız. Yapmanız gereken, bitiş tarihinden önce üç seçeneği karşılaştırmaktır: aynı operatörde yeni taahhüt, başka operatöre geçiş ya da taahhütsüz devam. Taahhüt bittikten sonra ayrılırsanız cayma bedeli doğmaz.

## Mevzuat ne diyor?

Elektronik Haberleşme Sektörüne İlişkin Tüketici Hakları Yönetmeliği'nin taahhütlü aboneliklere ilişkin hükümlerinde, taahhüt süresi sonunda başka bir taahhüde kayıt yaptırmayan abonenin; taahhüdün sona erdiği ve taahhütsüz fiyatlar üzerinden hizmet almaya devam edeceği konusunda kısa mesaj ya da arama yoluyla bilgilendirilmesi öngörülüyor. Güncel metni Yönetmelikten ya da operatörünüzden teyit edin. Bu bilgilendirmeyi beklemeyin; bitiş tarihini kendiniz takip edin.

## 1. Bitiş tarihini öğrenin

- Tarih sözleşmenizde, operatörün uygulamasında ve çevrimiçi işlem ekranında yazar.
- e-Devlet'teki abonelik fesih başvurusu hizmetinde, abonelik sorgulandığında taahhüt bitiş tarihi de görüntülenebilir.
- Takviminize bitişten bir ay öncesine hatırlatma koyun.

## 2. Taahhüt sonrası fiyatı öğrenin

Operatöre şu soruyu sorun: "Taahhüdüm bitince aynı paket için aylık ne ödeyeceğim?" Yanıtı yazılı isteyin. Bu tutar, karşılaştırmanın taban değeridir. Aldığınız rakamla yıllık farkı [Taahhüt bitince ne öderim hesaplama](/taahhut-bitince-ne-oderim) aracında görebilirsiniz.

## 3. Yenileme teklifi isteyin

Operatörler mevcut abonelere yenileme kampanyası sunabilir. Teklifi alırken şunları not edin:

- Aylık ücret ve bu ücretin kaç ay geçerli olduğu
- Yeni taahhüt süresi
- Hız ve varsa kota değişikliği
- Modem ya da ek hizmet için ayrı ücret alınıp alınmadığı

Teklifi hemen kabul etmek zorunda değilsiniz. Taahhüt telefonda da verilebilir; koşulları dinlemeden ve yazılı istemeden onay vermeyin.

## 4. Diğer operatörlerle karşılaştırın

Adresinizde hangi operatörlerin hangi altyapıyla hizmet verdiğine bakın; adımlar [altyapı sorgulama rehberinde](/blog/altyapi-sorgulama-nasil-yapilir). Ardından yeni müşteri fiyatlarını [ev interneti paketleri karşılaştırma](/paket-karsilastir) sayfasında yan yana görün. Karşılaştırırken yalnız aylık ücrete değil, taahhüt süresi boyunca ödenecek toplam tutara ve kurulum ücretine bakın.

## 5. Kararı verin

- Aynı adreste uzun süre kalacaksanız: yenileme teklifi ile başka operatörün teklifinden toplamı düşük olanı seçin.
- Bir yıl içinde taşınma ihtimaliniz varsa: [taahhütsüz paketler](/internet/taahhutsuz) esneklik sağlar. Ayrıntılı hesap [taahhütlü mü taahhütsüz mü](/blog/taahhutlu-mu-taahhutsuz-mu-internet) yazısında.
- Hızınız ihtiyacınızdan yüksekse: daha düşük hızlı pakete geçmek faturayı düşürür. Önce [hız testi](/hiz-testi) ile gerçek kullanımınızı ölçün.

## Operatör değiştirecekseniz

- Yeni aboneliğin kurulum tarihini netleştirmeden eskisini iptal etmeyin; arada bağlantısız kalırsınız.
- Eski aboneliği yazılı kanaldan ya da e-Devlet üzerinden sonlandırın. Adımlar [internet iptali rehberinde](/blog/internet-iptali-adimlar-ve-e-devlet) yer alıyor.
- Modem operatöre aitse iade edin ve teslim belgesini saklayın.
- Taahhüt kapsamında taksitle alınmış bir cihaz varsa kalan taksitleri sorun; taahhüdün bitmesi cihaz borcunu kendiliğinden kapatmaz.

⚖️ Bu yazı genel bilgilendirme amaçlıdır; sözleşmeniz ve mevzuatın güncel metni esastır.`,
  },
  {
    title: "İnternet Nakil: Nasıl Yapılır, Yeni Adreste Altyapı Yoksa Ne Olur?",
    slug: "internet-nakil-ucret-sure-altyapi-yoksa",
    category: "Rehber",
    excerpt:
      "İnternet nakil talebi nasıl verilir, operatöre neler sorulmalı? Yeni adreste aynı hizmet verilemiyorsa cayma bedeli ödemeden fesih koşulları.",
    content: `İnternet nakli, mevcut aboneliğinizin yeni adresinize taşınmasıdır. Operatörünüz yeni adreste hizmet verebiliyorsa taahhüdünüz kaldığı yerden devam eder. Yeni adreste hizmet aynı nitelikte sunulamıyorsa, bunu belgelemek kaydıyla taahhütlü aboneliğinizi cayma bedeli ödemeden sonlandırabilirsiniz. Nakil ücreti ve süresi operatöre göre değişir; ikisi için de talep vermeden önce operatörünüzden yazılı teyit alın.

## Nakil talebi adımları

- Yeni adreste altyapı sorgusu yapın. Adımlar [altyapı sorgulama rehberinde](/blog/altyapi-sorgulama-nasil-yapilir) yer alıyor.
- Operatörün çevrimiçi işlem ekranından, uygulamasından ya da müşteri hizmetlerinden nakil talebi oluşturun. Talep numarasını ve tarihini not edin.
- Nakil ücretini, yeni adreste verilecek hızı ve aylık ücretin değişip değişmeyeceğini sorun.
- Kurulum randevusunu taşınma gününe göre ayarlayın. Modemi ve adaptörünü yanınızda götürün.

## Ücret

Nakil ücreti operatöre ve kampanyaya göre değişir; bu yazıda tutar vermiyoruz. Faturanıza yansıyacak tutarı talep sırasında sorun ve yanıtı yazılı alın.

## Süre

Naklin kaç günde tamamlanacağı operatöre ve yeni adresteki altyapıya göre değişir. Elektronik Haberleşme Sektörüne İlişkin Tüketici Hakları Yönetmeliği'nde nakil taleplerine ilişkin hükümler bulunur; Bilgi Teknolojileri ve İletişim Kurumu'nun "Süresinde Yapılmayan Nakil İşlemleri" başlıklı bir Kurul Kararı da vardır (20.05.2024, 2024/İK-THD/226). Sizin için geçerli süreyi Yönetmeliğin güncel metninden ya da operatörünüzden yazılı teyit edin ve talep tarihini belgeleyin. Verilen süre aşılırsa önce operatöre yazılı başvurun, sonuç alamazsanız Kurumun tüketici şikâyet kanalını kullanın.

## Yeni adreste altyapı yoksa

Aynı Yönetmeliğin taahhütlü aboneliklere ilişkin hükümlerinde şu düzenlemeler yer alıyor. Fesihten önce güncel metni ve operatörünüzün yanıtını yazılı teyit edin:

- Yerleşim yeriniz değişir ve taahhüde konu hizmet yeni adreste aynı nitelikte sunulamazsa, bu durumu belgelemeniz kaydıyla aboneliği cayma bedeli ödemeden feshedebilirsiniz.
- Taahhüt kapsamında size bir cihaz verildiyse ve cihaz sizde kalacaksa, cihazın kalan bedeli istenebilir.
- Yeni adreste hizmet farklı nitelikte (örneğin daha düşük hızda) verilebiliyorsa, kalan taahhüdün yeni adresteki hizmetin bedeli üzerinden sürdürülmesi onayınıza bağlıdır.

## Hangi belgeler işe yarar?

- Yeni adresinizi gösteren belge: e-Devlet'ten alınan yerleşim yeri belgesi, kira sözleşmesi ya da yeni adrese ait fatura.
- Operatörün yeni adreste hizmet veremediğini gösteren yanıt: altyapı sorgusunun ekran görüntüsü ya da nakil talebinize verilen olumsuz yanıt.
- Fesih talebiniz ve tarihi.

Yalnızca taşınmış olmak yeterli değildir; operatörün yeni adreste aynı hizmeti sunamadığının da ortaya konması gerekir.

## Nakil mi, yeni abonelik mi?

Yeni adreste başka bir operatör daha uygun altyapı sunuyorsa iki yolu toplam maliyetle karşılaştırın. Karar ölçütlerini [nakil mi yeni abonelik mi](/blog/tasinirken-internet-nakil-mi-yeni-abonelik-mi) yazısında, erken çıkışın maliyetini [cayma bedeli rehberinde](/blog/cayma-bedeli-nedir-nasil-hesaplanir) bulabilirsiniz. Yeni adresteki seçenekleri [paket karşılaştırma](/paket-karsilastir) sayfasında görebilirsiniz.

Kurulum gecikirse arayı [kablosuz internet](/internet/kablosuz) ile kapatmak mümkündür.

⚖️ Bu yazı genel bilgilendirme amaçlıdır; sözleşmeniz ve mevzuatın güncel metni esastır.`,
  },
  {
    title: "İnternet İptali Nasıl Yapılır? Adımlar ve e-Devlet",
    slug: "internet-iptali-adimlar-ve-e-devlet",
    category: "Rehber",
    excerpt:
      "İnternet aboneliği yazılı başvuruyla ya da e-Devlet üzerinden iptal edilir. Başvuru adımları, işletmecinin uyması gereken süreler ve son fatura.",
    content: `İnternet aboneliğinizi iki yoldan iptal edebilirsiniz: operatöre yazılı fesih bildirimi vererek ya da e-Devlet Kapısı'ndaki abonelik fesih başvurusu hizmetini kullanarak. Sıra şöyledir: taahhüdünüzü kontrol edin, başvuruyu yapın, başvuru numarasını ve tarih ile saatini saklayın, modemi iade edin, son faturayı inceleyin. Mevzuat, operatöre fesih talebini işleme alması ve sonuçlandırması için süre sınırı getirir. Güncel süreleri Elektronik Haberleşme Sektörüne İlişkin Tüketici Hakları Yönetmeliği'nden ya da operatörünüzden teyit edin.

## İptalden önce kontrol edin

- Taahhüdünüz sürüyor mu? Sürüyorsa cayma bedeli doğabilir. Tutarı [cayma bedeli rehberindeki](/blog/cayma-bedeli-nedir-nasil-hesaplanir) yöntemle hesaplayın ve operatörden yazılı isteyin.
- Taşınıyorsanız iptal yerine nakil mümkün olabilir. Yeni adreste hizmet verilemiyorsa cayma bedeli ödemeden fesih koşulları [internet nakil rehberinde](/blog/internet-nakil-ucret-sure-altyapi-yoksa) yer alıyor.
- Modem kime ait? Operatöre aitse iade etmeniz gerekir.
- Yeni aboneliğiniz hazır mı? Kurulum tarihi netleşmeden iptal ederseniz bağlantısız kalırsınız.

## Yol 1: e-Devlet üzerinden

Ekranlar zamanla değişebilir; genel akış şöyledir:

- e-Devlet Kapısı'na giriş yapın ve arama kutusuna "abonelik fesih" yazın.
- Bilgi Teknolojileri ve İletişim Kurumu'nun abonelik fesih başvurusu hizmetini açın.
- Listeden operatörünüzü seçin ve aboneliklerinizi sorgulayın.
- İptal etmek istediğiniz aboneliğin yanındaki fesih başvurusu bağlantısına tıklayın, nedeni seçip başvuruyu gönderin.
- Başvuru ekranını, başvuru numarasını, tarihini ve saatini kaydedin.

Her işletmeci bu hizmette listelenmeyebilir. Operatörünüz listede yoksa yazılı başvuru yolunu kullanın. Hizmet, e-Devlet şifresi yerine e-imza, mobil imza ya da internet bankacılığı gibi bir giriş yöntemi isteyebilir.

## Yol 2: Yazılı başvuru

- Operatörün fesih formunu ya da kendi yazdığınız, imzalı bir fesih dilekçesini hazırlayın. Abone adı, T.C. kimlik numarası, hizmet numarası ve fesih talebi yer alsın.
- Dilekçeyi operatörün belirttiği kanaldan iletin. Geçerli kanalları (mağaza, posta, faks, kayıtlı elektronik posta) operatörün sitesinden ya da müşteri hizmetlerinden öğrenin.
- Gönderim belgesini saklayın. Talebin operatöre ulaştığı tarihi ve saati gösteren belge, sürelerin hesabında dayanağınızdır.

Müşteri hizmetlerini aramak tek başına fesih sayılmayabilir. Telefonda size sunulan vazgeçirme tekliflerini kabul etmek zorunda değilsiniz.

## Başvurudan sonra

- Talebin alındığına dair bir bilgilendirme gelmezse beklemeyin; operatöre başvuru numaranızla yazılı olarak sorun.
- Feshin tamamlandığına ilişkin bildirimi saklayın. Bildirim gelmediyse operatörden yazılı teyit isteyin.
- Modemi iade edin ve teslim belgesi alın. İade edilmeyen cihazın bedeli faturaya yansıyabilir.
- Son faturayı inceleyin. Kullandığınız günlerin ücreti, varsa cayma bedeli ve cihaz bedeli burada görünür.
- Otomatik ödeme talimatını son fatura ödendikten sonra kaldırın.

## Faturada beklenmeyen tutar varsa

Önce operatöre yazılı itiraz edin. Sonuç alamazsanız Bilgi Teknolojileri ve İletişim Kurumu'nun tüketici şikâyet kanalına ya da tüketici hakem heyetine başvurabilirsiniz. Başvuruda fesih talebinizin tarihi ve gönderim belgesi en önemli kanıttır.

## İptal yerine paket değişikliği

İptal nedeniniz fiyatsa, aynı operatörde daha düşük paket ya da başka operatörün teklifi daha kolay bir çözüm olabilir. Seçenekleri [paket karşılaştırma](/paket-karsilastir) sayfasında, taahhüt istemeyenleri [taahhütsüz paketler](/internet/taahhutsuz) sayfasında görebilirsiniz.

⚖️ Bu yazı genel bilgilendirme amaçlıdır; sözleşmeniz ve mevzuatın güncel metni esastır.`,
  },
  {
    title: "Superbox mı Fiber mi? Hangi Durumda Hangisi Mantıklı",
    slug: "superbox-mi-fiber-mi",
    category: "Rehber",
    excerpt:
      "Superbox mobil şebekeden, fiber kablodan çalışır. Altyapı, kota, hız kararlılığı, kurulum ve taşınma ölçütleriyle hangisinin size uyduğunu belirleyin.",
    content: `Adresinizde fiber varsa ve aynı adreste uzun süre kalacaksanız fiber çoğu kullanım için daha uygundur: hız kararlıdır ve paketlerin çoğunda kota yoktur. Fiber yoksa, kurulum bekleyemiyorsanız ya da kısa süre kalacaksanız Superbox mantıklı hâle gelir. Karar beş ölçüte bakar: altyapı, kota, hız kararlılığı, kurulum süresi ve taşınma ihtimali.

## Temel fark

Fiber internet evinize optik kabloyla gelir. Superbox ise mobil şebekeye (5G ya da 4.5G) bağlanan bir modemdir; kablo gerekmez. Bu fark diğer bütün farkların kaynağıdır.

## Ölçüt 1: Adresinizde ne var?

İlk adım iki sorgudur. Fiber için [altyapı sorgulama](/blog/altyapi-sorgulama-nasil-yapilir), Superbox için [kapsama ve adres sorgulama](/blog/superbox-5g-kapsama-ve-adres-sorgulama) yapın. Yalnız biri olumlu çıkıyorsa karar verilmiştir.

## Ölçüt 2: Kota

- Fiber paketlerin çoğu kotasızdır.
- Sitede listelenen Superbox paketleri kotalıdır. Turkcell'in paket sayfalarında kota dolduğunda kullanımın durduğu ve ek paket gerektiği belirtiliyor; kendi paketinizin koşulunu teyit edin. Ayrıntılar [Superbox kotası bitince ne olur](/blog/superbox-kotasi-bitince-ne-olur) yazısında.

Evde her akşam televizyondan video izleniyor, oyun indiriliyor ya da birkaç kişi evden çalışıyorsa kota belirleyici ölçüttür.

## Ölçüt 3: Hız ve kararlılık

- Fiberde hız gün içinde az değişir, gecikme düşüktür.
- Superbox'ta hız, operatörün açıklamasına göre kapsama alanına, şebeke yoğunluğuna ve cihaza bağlıdır. Yoğun saatlerde düşüş olabilir.

Çevrimiçi oyun, görüntülü toplantı ve canlı yayın gibi gecikmeye duyarlı işler kararlı bağlantıdan yararlanır. Mevcut bağlantınızın değerlerini [hız testi](/hiz-testi) ile ölçebilirsiniz.

## Ölçüt 4: Kurulum

- Fiber için teknisyen randevusu gerekir; boş port yoksa beklersiniz.
- Superbox prize takılarak çalışır.

Taşındığınız ilk haftalarda ya da port beklerken bu fark önem kazanır.

## Ölçüt 5: Taşınma

- Fiber aboneliği taşınırken nakil gerekir; yeni adreste altyapı olmayabilir. Ayrıntılar [internet nakil rehberinde](/blog/internet-nakil-ucret-sure-altyapi-yoksa).
- Superbox modemi fiziksel olarak taşınabilir. Ancak Turkcell'in kampanya koşullarına göre evde kullanım paketleri beyan edilen hizmet adresi içindir ve başka adreste kullanım için ayrı bir ek paket sunulur. Başvurmadan önce güncel koşulu teyit edin; taşınırken yeni adres için sorguyu yeniden yapın.

## Maliyeti nasıl karşılaştırmalı?

Aylık ücretlere tek başına bakmayın. Her iki seçenek için şunu hesaplayın: aylık ücret × kalacağınız ay + kurulum ve cihaz ücretleri + Superbox için olası ek paketler + erken çıkarsanız cayma bedeli. Güncel fiyatlar [fiber paketleri](/internet/fiber) ve [kablosuz internet paketleri](/internet/kablosuz) sayfalarında yan yana durur.

## Kısa karar listesi

- Fiber var, bir yıldan uzun kalacaksınız, kullanım yoğun: fiber.
- Fiber yok ya da yalnız düşük hızlı bakır hat var, mobil kapsama uygun: Superbox.
- Kısa süre kalacaksınız ya da kurulum bekleyemiyorsunuz: Superbox; taahhüt süresine dikkat edin.
- Tek kişilik ev, hafif kullanım: ikisi de iş görür; toplam maliyete bakın.
- Fiber için port bekliyorsunuz: arayı kablosuz çözümle kapatıp fibere sonra geçebilirsiniz. Taahhüde girmeden önce çıkış koşulunu sorun.

Teknolojiler arasındaki genel farklar için [fiber mi kablosuz internet mi](/blog/fiber-mi-kablosuz-internet-mi) yazısına da bakabilirsiniz.`,
  },
  {
    title: "Superonline mı Türk Telekom mu? Karşılaştırma Ölçütleri",
    slug: "superonline-mi-turk-telekom-mu",
    category: "Rehber",
    excerpt:
      "Superonline ile Türk Telekom arasında seçim adrese göre değişir. Altyapı türü, toplam maliyet, taahhüt ve çıkış koşullarıyla karşılaştırma yöntemi.",
    content: `Bu sorunun herkes için geçerli tek bir yanıtı yoktur; yanıt adresinize göre değişir. Önce iki operatörün adresinize hangi altyapıyla ve hangi hızla hizmet verebildiğine bakın, sonra aynı hızdaki paketlerin taahhüt süresi boyunca toplam maliyetini karşılaştırın. Adresinize yalnız biri fiber verebiliyorsa belirleyici olan çoğu zaman budur.

## Adım 1: Adresinizde kim, ne veriyor?

Her iki operatörün sitesinde tam adresinizle altyapı sorgusu yapın. Sonuçlar farklı çıkabilir: aynı adrese bir operatör eve kadar fiber sunarken diğeri bakır hat üzerinden daha düşük hız sunabilir. Bir operatör, bazı adreslerde hizmeti başka bir işletmecinin şebekesi üzerinden de verebilir; bu durumda sunulabilecek en yüksek hız o şebekeye bağlıdır.

Sorgu sonucundaki kısaltmaların (FTTH, FTTB, VDSL) anlamı [altyapı sorgulama rehberinde](/blog/altyapi-sorgulama-nasil-yapilir) açıklanıyor.

## Adım 2: Aynı hızı karşılaştırın

Farklı hızdaki paketleri yan yana koymak yanıltır. İhtiyacınız olan hızı belirleyin ([kaç Mbps yeterli](/blog/kac-mbps-internet-yeterli) yazısı yardımcı olur), sonra iki operatörün o hızdaki paketlerine bakın. Güncel paketler ve fiyatlar şu sayfalarda listelenir:

- [Superonline paketleri](/internet/superonline)
- [Türk Telekom paketleri](/internet/turk-telekom)

## Adım 3: Toplam maliyeti hesaplayın

Her paket için şu kalemleri toplayın:

- Kampanyalı aylık ücret × kampanyanın geçerli olduğu ay sayısı
- Kampanya taahhütten kısa sürüyorsa kalan aylar × kampanya sonrası ücret
- Kurulum ya da aktivasyon ücreti
- Modem ücreti ya da kirası
- Paketle birlikte gelen ve sonradan ücretli hâle gelen ek hizmetler

Aylık ücreti düşük görünen paket, bu toplamda daha pahalı çıkabilir.

## Adım 4: Taahhüt ve çıkış koşulları

- Taahhüt süresi kaç ay?
- Taahhütsüz seçenek var mı, farkı ne kadar? [Taahhütsüz paketler](/internet/taahhutsuz) sayfasında görebilirsiniz.
- Erken çıkışta ne ödenir? Hesap yöntemi mevzuatla belirlenmiştir ve iki operatör için de aynıdır; ayrıntılar [cayma bedeli rehberinde](/blog/cayma-bedeli-nedir-nasil-hesaplanir).
- Taahhüt bitince fiyat ne olur? Bunu şimdiden sorun.

## Adım 5: Sözleşmede bakılacak ayrıntılar

- Yükleme hızı: Paket adındaki değer indirme hızıdır. Bulut yedekleme, görüntülü toplantı ve canlı yayın yapıyorsanız yükleme hızını ayrıca sorun.
- Modem: Kendi modeminizi kullanıp kullanamayacağınızı ve verilen modemin özelliklerini öğrenin.
- Nakil: Taşınma ihtimaliniz varsa hangi operatörün gideceğiniz bölgede altyapısı olduğuna bakın.
- Mobil hatla birleşik indirim: Evdeki mobil hatlar aynı gruptaysa sunulan indirimleri sorun, ama hesabı ev interneti ve mobil hat için ayrı ayrı yapın. Hat tarafını [mobil tarifeler](/mobil-tarifeler) sayfasında karşılaştırabilirsiniz.

## Adresinizde fiber yoksa

Superonline'ın mobil şebeke üzerinden çalışan Superbox ürünü, sabit altyapısı olmayan adresler için bir seçenektir; kotalıdır ve hız kapsamaya göre değişir. Ölçütler [Superbox mı fiber mi](/blog/superbox-mi-fiber-mi) yazısında yer alıyor. Türk Telekom tarafında adresinize sunulan altyapıyı ve hızı sorgu sonucu gösterir.

## Hizmet kalitesini nasıl öngörebilirsiniz?

Genel yorumlar adresinizdeki deneyimi göstermez; kalite binaya, hatta daireye göre değişir.

- Aynı binada o operatörü kullanan bir komşunuz varsa akşam saatinde [hız testi](/hiz-testi) yapmasını rica edin.
- Arıza durumunda teknisyen randevusunun ne kadar sürede verildiğini sorun.
- Emin değilseniz önce taahhütsüz başlamak, memnun kalmadığınızda maliyetsiz çıkış sağlar.

Tüm operatörleri aynı tabloda görmek için [paket karşılaştırma](/paket-karsilastir) sayfasını kullanabilirsiniz.`,
  },
  {
    title: "Altyapısız Ev, Köy ve Şantiye İçin İnternet Seçenekleri",
    slug: "altyapisiz-ev-koy-santiye-interneti",
    category: "Rehber",
    excerpt:
      "Fiber ya da bakır hat gelmeyen adreste internet için seçenekler: mobil şebekeli ev interneti, mobil hat paylaşımı ve uydu. Seçim ölçütleri ve adımlar.",
    content: `Adresinize sabit hat gelmiyorsa interneti mobil şebeke ya da uydu üzerinden alırsınız. Çoğu durumda ilk bakılacak seçenek, mobil şebekeye bağlanan ev interneti modemidir; onun da çalışmadığı yerde mobil hat paylaşımı ya da uydu interneti kalır. Hangisinin işe yarayacağını o noktadaki mobil sinyal belirler; bu yüzden karar ölçümle başlar.

## Önce gerçekten altyapı yok mu, kontrol edin

"Buraya internet gelmiyor" bilgisi eskimiş olabilir. Birden fazla operatörde tam adresle sorgu yapın; adımlar [altyapı sorgulama rehberinde](/blog/altyapi-sorgulama-nasil-yapilir). Köylerde ve yeni yapılarda adres sistemde çıkmayabilir; bu durumda operatöre sorun.

## Seçenek 1: Mobil şebekeli ev interneti

Mobil şebekeye bağlanan ve Wi-Fi yayını yapan modemlerdir. Kurulum gerekmez; elektrik ve yeterli sinyal yeterlidir.

- Hizmetin o adreste sunulup sunulmadığı başvuruda sorgulanır. Örnek adımlar [Superbox kapsama ve adres sorgulama](/blog/superbox-5g-kapsama-ve-adres-sorgulama) yazısında.
- Paketlerin çoğu kotalıdır. Kota dolunca ne olduğunu sözleşmeden okuyun.
- Hız, baz istasyonuna uzaklığa ve yoğunluğa göre değişir.
- Turkcell'in kampanya koşullarına göre Superbox evde kullanım paketleri beyan edilen hizmet adresi içindir; başka adreste kullanım için ayrı bir ek paket sunulur. Şantiye gibi yer değiştiren kullanımlarda başvurmadan önce güncel koşulu teyit edin.

Güncel paketler [kablosuz internet](/internet/kablosuz) sayfasında listelenir.

## Seçenek 2: Mobil hat ve taşınabilir modem

Bir mobil hattın internetini telefondan ya da SIM kart takılan taşınabilir bir modemden paylaşabilirsiniz.

- Adrese bağlı değildir; şantiye, bağ evi ve geçici konaklama için esnektir.
- İnternet miktarı tarifeyle sınırlıdır. Tarifenizde paylaşıma ilişkin sınır olup olmadığını kontrol edin.
- Aynı noktada operatörlerin sinyali çok farklı olabilir. Hat almadan önce o noktada sinyali deneyin.

Tarifeleri [mobil tarifeler](/mobil-tarifeler) sayfasında karşılaştırabilirsiniz.

## Seçenek 3: Uydu interneti

Mobil sinyalin de zayıf olduğu yerlerde uydu üzerinden internet hizmeti veren işletmeciler bulunur.

- Çanak anten kurulumu ve gökyüzünü açık gören bir konum gerekir.
- Donanım ve kurulum maliyeti diğer seçeneklerden yüksektir; paketler çoğunlukla kotalıdır.
- Hizmet koşulları işletmeciye göre değişir. Başvurmadan önce kota, aşım koşulu, taahhüt ve donanım iadesini yazılı öğrenin.

## Karar için yerinde ölçüm yapın

- Farklı operatörlerin hattını kullanan telefonlarla o noktada [hız testi](/hiz-testi) yapın. Komşulardan ya da çalışma arkadaşlarından yardım isteyin.
- Testi bina içinde, pencere önünde ve dışarıda tekrarlayın. Kalın duvarlar ve metal çatı sinyali zayıflatır.
- Gündüz ve akşam ölçün; yoğun saatte hız düşebilir.
- En kararlı sonucu veren operatörle ilerleyin.

## Sinyal zayıfsa

- Modemi pencere önüne, yüksek bir noktaya koyun.
- Modeminiz destekliyorsa harici anten sinyali iyileştirebilir. Anten girişinin olup olmadığını cihazı almadan önce kontrol edin.
- Elektrik kesintisi olan yerlerde modemi kesintisiz güç kaynağına bağlayın.

## Şantiye ve geçici kullanım için ek notlar

- Süre belirsizse taahhütsüz seçenekleri tercih edin; taahhütlü pakette erken çıkış maliyeti [cayma bedeli rehberindeki](/blog/cayma-bedeli-nedir-nasil-hesaplanir) yöntemle hesaplanır.
- Abonelik bir şirket adına açılacaksa kurumsal tarifeler ve koşullar bireysel olanlardan farklıdır; operatörün kurumsal kanalına sorun.
- Kamera ve uzaktan izleme gibi sürekli veri gönderen cihazlar kotayı hızla tüketir; kotayı buna göre seçin.

## Yazlık ve dönemlik kullanım

Adresi yalnız yılın bir bölümünde kullanıyorsanız toplam maliyet hesabı değişir. Ayrıntılar [yazlık ve kısa süreli internet seçenekleri](/blog/yazlik-ve-kisa-sureli-internet-secenekleri) yazısında yer alıyor.`,
  },
  {
    title: "Öğrenci Evi İnterneti: 9 Aylık Toplam Maliyet Nasıl Hesaplanır?",
    slug: "ogrenci-evi-interneti-9-aylik-maliyet",
    category: "Rehber",
    excerpt:
      "Öğrenci evinde internet dokuz ay kullanılır, taahhütler on iki aydır. Taahhütsüz, taahhütlü ve kablosuz seçenekler için toplam maliyet formülü.",
    content: `Öğrenci evinde internet çoğunlukla dokuz ay kullanılır, taahhütler ise genellikle on iki aydır. Bu yüzden doğru karşılaştırma aylık fiyatla değil, dokuz ayın toplam maliyetiyle yapılır: aylık ücret × 9 + tek seferlik ücretler + taahhütlüyse erken çıkış bedeli. Aylık ücreti düşük olan taahhütlü paket, haziranda iptal edildiğinde taahhütsüz paketten pahalıya gelebilir.

## Gerekli veriler

Her aday paket için şunları not edin:

- Taahhütlü aylık ücret (T)
- Aynı paketin taahhütsüz aylık ücreti (L)
- Taahhüt süresi (ay)
- Kurulum, aktivasyon ve modem ücretleri (K)
- Taahhüt kapsamında verilen cihaz ya da ek avantajların bedeli

Güncel fiyatları [paket karşılaştırma](/paket-karsilastir) sayfasından alabilirsiniz. Fiyatlar değiştiği için bu yazıda rakam vermiyoruz; formülü kendi rakamlarınızla doldurun.

## Senaryo A: Taahhütsüz paket, dokuz ay

Toplam = 9 × L + K

Haziranda aboneliği sonlandırırsınız, ek bedel doğmaz. Seçenekler [taahhütsüz paketler](/internet/taahhutsuz) sayfasında.

## Senaryo B: On iki ay taahhüt, dokuzuncu ayda iptal

Toplam = 9 × T + K + cayma bedeli

Mevzuata göre cayma bedeli şu iki tutardan düşük olanı aşamaz:

- O güne kadar aldığınız indirim: 9 × (L − T), varsa cihaz ve ek avantaj bedelleriyle birlikte
- Kalan ayların ücreti: 3 × T

Hesabın ayrıntısı [cayma bedeli rehberinde](/blog/cayma-bedeli-nedir-nasil-hesaplanir). Cayma bedeli indirim tutarına eşit çıkarsa ve başka avantaj yoksa toplam 9 × L + K olur; yani taahhüdün sağladığı indirimi geri vermiş olursunuz.

## Senaryo C: On iki ay taahhüt, sonuna kadar ödeme

Toplam = 12 × T + K

Yaz aylarında ev boş olsa da ödersiniz. 12 × T tutarı 9 × L tutarından düşükse bu yol taahhütsüz paketten ucuza gelir. Ertesi yıl aynı evde kalacaksanız çoğu zaman en mantıklı yol budur, çünkü eylülde yeniden kurulum beklemezsiniz.

## Senaryo D: Taahhütlü paket ve yazın nakil

Haziranda aboneliği iptal etmek yerine başka bir adrese nakil ettirebilirsiniz. Operatör yeni adreste hizmet verebiliyorsa taahhüt devam eder ve cayma bedeli doğmaz. Nakil ücretini ve koşullarını [internet nakil rehberinden](/blog/internet-nakil-ucret-sure-altyapi-yoksa) okuyun.

## Senaryo E: Kablosuz ev interneti

Kurulum beklemeden başlar; altyapısı olmayan eski binalarda işe yarar. Öğrenci evinde dikkat edilecek nokta kotadır: birkaç kişinin video izlediği evde kota hızlı biter ve ek paketler toplamı artırır. Bu paketlerin bir kısmı da taahhütlüdür; aynı formülü uygulayın. Seçenekler [kablosuz internet](/internet/kablosuz) sayfasında.

## Karşılaştırma tablosunu kurun

Bir kâğıda ya da hesap tablosuna her paket için A, B ve C toplamlarını yazın. Sonra şu soruları yanıtlayın:

- Gelecek yıl aynı evde kalma ihtimaliniz yüksek mi? Yüksekse C'ye, düşükse A ve B'ye bakın.
- Ev arkadaşlarından biri yazın evde kalacak mı? Kalacaksa on iki aylık kullanım söz konusudur.
- Evde kaç kişi var ve kullanım ne kadar yoğun? Hız seçimi için [kaç Mbps yeterli](/blog/kac-mbps-internet-yeterli) yazısına bakın; gereğinden yüksek hız toplamı boşuna artırır.

## Abonelik kimin adına olacak?

- Sözleşme tek kişi adına yapılır ve fatura ile cayma bedelinden o kişi sorumludur. Ev arkadaşlarıyla paylaşımı baştan yazılı kararlaştırın.
- Abone olan kişi evden ayrılırsa aboneliğin devri mümkün olabilir; koşulları operatöre sorun.
- Modem operatöre aitse yıl sonunda iade edin ve teslim belgesini saklayın.

## Yıl sonunda

İptal edecekseniz adımlar [internet iptali rehberinde](/blog/internet-iptali-adimlar-ve-e-devlet) yer alıyor. Taahhüdünüz yaz aylarında doluyorsa [taahhüdü biten abone ne yapmalı](/blog/taahhudu-biten-abone-ne-yapmali) yazısındaki adımları izleyin.

⚖️ Bu yazı genel bilgilendirme amaçlıdır; cayma bedeli için sözleşmeniz ve mevzuatın güncel metni esastır.`,
  },
];

export type SeedPost = (typeof SEED_POSTS)[number];
