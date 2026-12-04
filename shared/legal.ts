/**
 * Yasal metinler — hem sunucu (SSR) hem istemci buradan okur.
 *
 * Site lead/başvuru formu, telefon ya da ad TOPLAMAZ ("teklif formu"
 * 01.10.2026'da kaldırıldı, POST /api/leads kapalıdır). Bu metinler sitenin
 * GERÇEKTE işlediği veriyi anlatır; kodu değiştiren burayı da günceller:
 *  - ziyaretçi sayacı çerezi "tsv" ............ server/routes/visitors.ts
 *  - "şu an sitede" (bellekte IP+UA karması) ... server/routes/visitors.ts
 *  - hız testi kaydı (IP'siz) ................. server/routes/speedtest.ts
 *  - hız sınırı (bellekte IP) ................. server/middleware/rateLimit.ts
 *  - çerez bildirimi tercihi (localStorage) ... client/src/components/CerezBilgisi.tsx
 *  - isteğe bağlı GA4 (yalnız onayla; VITE_GA4_ID boşsa hiç yüklenmez)
 *
 * Site anonim yayınlanır: veri sorumlusu olarak site adı yazılır, unvan/adres/
 * telefon yazılmaz (bkz. shared/site.ts).
 *
 * ⚠️ Bu metinler iyi niyetli bir taslaktır, hukuki danışmanlık değildir.
 * Metin değişince shared/site.ts → legalUpdatedAt ilerletilir.
 */
import { SITE_INFO } from "./site";

export type LegalSection = { heading: string; paragraphs: string[] };
export type LegalDoc = {
  slug: string;
  title: string;
  description: string;
  intro: string;
  sections: LegalSection[];
};

const veriSorumlusu = SITE_INFO.name;
const iletisim = SITE_INFO.email;

/** GA4 anlatımı üç metinde de AYNI olmalı — tek yerden */
const OLCUM_KOSULLU =
  "Sitede Google Analytics 4 ölçümü etkinse, bu ölçüm yalnızca çerez bildiriminde onay verirseniz çalışır. " +
  "Onay vermezseniz Google Analytics kodu yüklenmez ve tarayıcınıza analiz çerezi yerleştirilmez.";

export const KVKK: LegalDoc = {
  slug: "kvkk",
  title: "KVKK Aydınlatma Metni",
  description:
    "6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında kişisel verilerinizin nasıl işlendiğine dair aydınlatma metni.",
  intro:
    `Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu'nun ("KVKK") 10. maddesi ` +
    `uyarınca, ${veriSorumlusu} tarafından veri sorumlusu sıfatıyla hazırlanmıştır.`,
  sections: [
    {
      heading: "Hangi verileri işliyoruz?",
      paragraphs: [
        "Sitede üyelik, başvuru veya iletişim formu yoktur; adınızı, adresinizi veya kimlik bilginizi istemiyoruz. Siteyi hiçbir bilgi vermeden kullanabilirsiniz.",
        "Siteyi ziyaret ettiğinizde: ziyaretçi sayımı için tarayıcınıza yerleştirilen teknik bir çerez. Bu çerez kimliğinizi taşımaz, yalnızca aynı ziyaretçinin gün içinde bir kez sayılmasını sağlar.",
        "Sunucu, \"şu an sitede\" sayısını gösterebilmek ve kötüye kullanımı (çok sık istek) sınırlayabilmek için IP adresinizi geçici olarak, yalnızca bellekte işler. IP adresiniz veritabanına yazılmaz.",
        "Hız testi yaptığınızda: ölçüm sonuçları (indirme, yükleme, gecikme), testin sitenin hangi sayfasından başlatıldığı ve ölçüm zamanı kaydedilir. IP adresiniz veya sizi tanımlayacak başka bir bilgi bu kayda eklenmez.",
        "Bize e-posta yazarsanız: e-posta adresiniz ve mesajınızın içeriği.",
        OLCUM_KOSULLU,
      ],
    },
    {
      heading: "Verileriniz hangi amaçla işleniyor?",
      paragraphs: [
        "Çerez ve hız testi verileri, sitenin kullanım istatistiklerini çıkarmak ve hizmeti geliştirmek için toplu (anonim) olarak kullanılır.",
        "Bellekte geçici olarak işlenen IP adresi, sitenin güvenliğini sağlamak ve kötüye kullanımı önlemek için kullanılır.",
        "E-posta adresiniz ve mesajınız, yalnızca sorunuzu veya talebinizi yanıtlamak için kullanılır.",
        "Onay vermeniz hâlinde ölçüm verileri, hangi sayfaların ne kadar kullanıldığını anlamak için kullanılır.",
      ],
    },
    {
      heading: "Hukuki sebep",
      paragraphs: [
        "Teknik çerez ve güvenlik amaçlı işlemler, KVKK 5/2-f uyarınca meşru menfaat kapsamında yürütülür; kişiselleştirme veya reklam amacı taşımaz.",
        "Onaya bağlı ölçüm, KVKK 5/1 uyarınca açık rızanıza dayanır. Onay vermek zorunda değilsiniz; vermediğinizde site aynı şekilde çalışır.",
      ],
    },
    {
      heading: "Verileriniz kimlerle paylaşılıyor?",
      paragraphs: [
        "Kişisel verileriniz üçüncü kişilere satılmaz, kiralanmaz veya pazarlama amacıyla aktarılmaz.",
        "Verileriniz, sitenin barındırıldığı sunucu altyapısında saklanır. Yasal bir zorunluluk doğması hâlinde yetkili kamu kurumlarıyla paylaşılabilir.",
        "Ölçüme onay verirseniz kullanım verileri, hizmeti sağlayan Google tarafından da işlenir.",
      ],
    },
    {
      heading: "Ne kadar süre saklanıyor?",
      paragraphs: [
        "Ziyaretçi sayacı çerezi gün sonunda kendiliğinden silinir. \"Şu an sitede\" bilgisi birkaç dakika içinde bellekten düşer.",
        "Hız testi kayıtları kimliğinizle ilişkilendirilemeyen ölçüm değerleridir ve istatistik amacıyla saklanır.",
        "E-posta yazışmaları, talebiniz yanıtlanana kadar saklanır; silinmesini aşağıdaki adresten isteyebilirsiniz.",
      ],
    },
    {
      heading: "Haklarınız",
      paragraphs: [
        "KVKK 11. madde uyarınca; kişisel verinizin işlenip işlenmediğini öğrenme, işlenmişse bilgi talep etme, işlenme amacını öğrenme, yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme, eksik veya yanlış işlenmişse düzeltilmesini isteme, silinmesini veya yok edilmesini isteme, bu işlemlerin verilerin aktarıldığı üçüncü kişilere bildirilmesini isteme ve zarara uğramanız hâlinde zararın giderilmesini talep etme haklarına sahipsiniz.",
        `Bu haklarınızı kullanmak için ${iletisim} adresine başvurabilirsiniz. Talebiniz en geç 30 gün içinde sonuçlandırılır.`,
      ],
    },
  ],
};

export const GIZLILIK: LegalDoc = {
  slug: "gizlilik",
  title: "Gizlilik Politikası",
  description:
    "tarifesec.net.tr olarak kişisel verilerinizi nasıl koruduğumuzu ve hangi bilgileri sakladığımızı açıklıyoruz.",
  intro:
    "Bu politika, siteyi kullanırken hangi bilgilerin toplandığını, nasıl korunduğunu ve haklarınızı sade bir dille açıklar.",
  sections: [
    {
      heading: "Kısaca",
      paragraphs: [
        "Siteyi gezmek için hiçbir bilgi vermeniz gerekmez. Sitede üyelik, başvuru veya iletişim formu yoktur; bize ulaşmanın tek yolu e-postadır.",
        "Bilgilerinizi satmıyoruz, kiralamıyoruz ve pazarlama listelerine eklemiyoruz.",
      ],
    },
    {
      heading: "Ölçüm ve reklam",
      paragraphs: [
        OLCUM_KOSULLU,
        "Sitedeki \"Reklam\" etiketli bağlantılar başka sitelere yönlendirir. Bu bağlantılara tıkladığınızda adresin sonuna, ziyaretin bu siteden geldiğini gösteren bir kaynak etiketi (UTM) eklenir; bu etiket sizinle ilgili bir bilgi içermez.",
        "İleride sitede Google AdSense gibi üçüncü taraf reklam hizmetleri kullanılmaya başlanırsa bu politika ve çerez politikası buna göre güncellenir.",
      ],
    },
    {
      heading: "Güvenlik",
      paragraphs: [
        "Site HTTPS üzerinden sunulur; tarayıcınız ile sunucu arasındaki trafik şifrelenir.",
        "Yönetim paneli şifre korumalıdır ve şifre düz metin olarak saklanmaz.",
        "Buna rağmen internet üzerinden yapılan hiçbir aktarımın %100 güvenli olduğu garanti edilemez.",
      ],
    },
    {
      heading: "Dış bağlantılar",
      paragraphs: [
        "Sitede operatörlerin resmi sayfalarına ve reklam bağlantılarına yer verilir. Bu sitelere gittiğinizde onların kendi gizlilik politikaları geçerlidir.",
        "Reklam bağlantıları sitede açıkça \"Reklam\" olarak işaretlenir ve karşılaştırma sonuçlarının sıralamasını etkilemez.",
      ],
    },
    {
      heading: "Değişiklikler",
      paragraphs: [
        `Bu politika güncellenebilir. Son güncelleme: ${SITE_INFO.legalUpdatedAt}.`,
      ],
    },
  ],
};

export const CEREZ: LegalDoc = {
  slug: "cerez-politikasi",
  title: "Çerez Politikası",
  description:
    "tarifesec.net.tr'de kullanılan çerezler, ne işe yaradıkları ve nasıl yönetebileceğiniz.",
  intro:
    "Çerez, siteyi ziyaret ettiğinizde tarayıcınıza kaydedilen küçük bir metin dosyasıdır. Bu sitede zorunlu teknik bir çerez kullanılır; ölçüm çerezleri ise yalnızca onay verirseniz kullanılır.",
  sections: [
    {
      heading: "Kullanılan çerezler",
      paragraphs: [
        "Ziyaretçi sayacı çerezi (tsv): Aynı ziyaretçinin gün içinde birden fazla sayılmasını engeller. Gün sonunda kendiliğinden silinir. Kimliğinizi, konumunuzu veya gezinme geçmişinizi taşımaz.",
        "Ölçüm çerezleri (isteğe bağlı): " + OLCUM_KOSULLU,
        "Sitede sosyal medya piksel kodu bulunmaz. İleride üçüncü taraf reklam hizmeti (ör. Google AdSense) eklenirse kullandığı çerezler bu sayfada ayrıca listelenir.",
      ],
    },
    {
      heading: "Tarayıcı depolaması",
      paragraphs: [
        "Çerez bildirimini kapattığınızda veya ölçüm tercihinizi belirttiğinizde, bu tercih bildirimin yeniden gösterilmemesi için tarayıcınızın yerel depolamasında saklanır; sunucuya gönderilmez.",
        "Yönetim paneline giriş yaptığınızda şifreniz yalnızca o sekme açık kaldığı sürece tarayıcınızın oturum belleğinde tutulur; sekmeyi kapattığınızda silinir.",
      ],
    },
    {
      heading: "Çerezleri nasıl yönetirsiniz?",
      paragraphs: [
        "Tarayıcınızın ayarlarından çerezleri ve site verilerini silebilir veya engelleyebilirsiniz. Ziyaretçi sayacı çerezini engellerseniz site normal çalışmaya devam eder; yalnızca ziyaretiniz sayıma birden fazla kez yansıyabilir.",
        "Site verilerini sildiğinizde çerez bildirimindeki tercihiniz de sıfırlanır ve bildirim yeniden gösterilir.",
      ],
    },
  ],
};

export const LEGAL_DOCS: LegalDoc[] = [KVKK, GIZLILIK, CEREZ];
export const legalBySlug = (slug: string) => LEGAL_DOCS.find((d) => d.slug === slug);
