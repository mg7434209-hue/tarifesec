/**
 * llms.txt / llms-full.txt üretimi.
 *
 * Yapay zekâ arama motorları ve ajanlar için sitenin makine-okunur özeti.
 * llms.txt kısa yol haritası, llms-full.txt ise fiyat listesinin tamamını
 * içerir — böylece model, siteyi taramadan rakamı alıntılayabilir.
 *
 * DOĞRULAMA DURUMU fiyatla birlikte taşınır: her paket/tarife satırı kartlardaki
 * etiketin AYNISINI (shared/freshness.ts checkedLabel) yazar; özet satırları ve
 * dosya başı sayfa düzeyi tazelik cümlesini (freshnessText) kullanır. Fiyat,
 * doğrulanmamışken "güncel" diye tanıtılmaz.
 */
import { SITE, SITE_NAME } from "./meta";
import { getPackages, getMobile, getPosts, summarize, summarizeMobile, liveLandings, lastChanged } from "./data";
import { LANDINGS } from "../../shared/landings";
import { FAQ } from "./faq";
import { fullName, tl } from "./util";
import { PARTNERS, withUtm } from "../../shared/partners";
import { SISTER_SITES } from "../../shared/site";
import { speedTextLong } from "../../shared/format";
import { CHECK_FREQUENCY_TEXT, checkedLabel, freshnessText } from "../../shared/freshness";
import { PRICES_PATH, comparePairs, comparePath, historyPath, monthLabel, operatorSummaries, pathIndex, typeLabel } from "../../shared/pages";
import { LINKS_NOTE, contractKinds, joinTr, packageTypes } from "../../shared/copy";
import { liveHistoryOperators } from "./pages/sources";
import { TAAHHUT_SAYFA, TAAHHUT_YAYINDA } from "../../shared/tools/taahhut";
import { CAYMA_SAYFA, CAYMA_YAYINDA } from "../../shared/tools/cayma";

/** Yayındaki hesaplama araçları — bayrağı kapalı araç LİSTELENMEZ (sayfası 404'tür) */
const toolLines = (): string[] =>
  [
    TAAHHUT_YAYINDA ? TAAHHUT_SAYFA : null,
    CAYMA_YAYINDA ? CAYMA_SAYFA : null,
  ]
    .filter((s): s is NonNullable<typeof s> => !!s)
    .map((s) => `- [${s.h1}](${SITE}${s.path}): ${s.description}`);

/**
 * Veriden üretilen sayfa tipleri (server/seo/pages) — yalnız YAYINDAKİ
 * (verisi olan) sayfalar listelenir.
 */
async function dataPagesSection(pkgs: Awaited<ReturnType<typeof getPackages>>): Promise<string> {
  if (!pkgs.length) return "";
  const ops = operatorSummaries(pkgs);
  const nm = (slug: string) => ops.find((o) => o.slug === slug)?.name ?? slug;
  const history = await liveHistoryOperators().catch(() => []);
  const lines = [
    `- [Ev interneti fiyatları — ${monthLabel()}](${SITE}${PRICES_PATH}): operatöre ve hız kademesine göre en düşük/en yüksek aylık ücret; her ay kendiliğinden güncellenir`,
    ...comparePairs(pkgs).map(
      ([a, b]) => `- [${nm(a)} ve ${nm(b)} ev interneti karşılaştırması](${SITE}${comparePath(a, b)}): iki operatörün paketleri yan yana, yalnız rakamlar`
    ),
    ...history.map((o) => `- [${o.name} fiyat geçmişi](${SITE}${historyPath(o.slug)}): kayda geçen fiyat değişimleri (tarih, eski ve yeni fiyat)`),
    `- Paket detay sayfaları: ${SITE}/internet/{operatör}/{paket} — fiyat, taahhüt boyunca toplam maliyet, fiyat geçmişi, benzer paketler`,
    `- Tarife detay sayfaları: ${SITE}/mobil-tarifeler/{operatör}/{tarife} — fiyat, 12 aylık toplam, fiyat geçmişi, benzer tarifeler`,
    `- Her paketin ve tarifenin detay adresi llms-full.txt'te satırının sonunda yazar.`,
  ];
  return `\n## Fiyat özeti, karşılaştırma ve detay sayfaları\n${lines.join("\n")}\n`;
}

/**
 * Verinin GERÇEK son değişim tarihi. Eskiden her istekte "bugün" yazılıyordu;
 * bu, veri haftalardır değişmemişken bile dosyayı güncel gösteriyordu.
 * Tarih bilinmiyorsa satır hiç yazılmaz.
 */
const stampLine = (rows: Parameters<typeof lastChanged>[0]) => {
  const d = lastChanged(rows);
  return d ? `Veri son değişiklik: ${d.toISOString().slice(0, 10)}\n` : "";
};

export async function llmsTxt(): Promise<string> {
  const [pkgs, mob, live] = await Promise.all([getPackages(), getMobile(), liveLandings()]);
  const s = summarize(pkgs);
  const landingLines = LANDINGS.filter((l) => live.has(l.path))
    .map((l) => `- [${l.label}](${SITE}${l.path}): ${l.description}`)
    .join("\n");
  const m = summarizeMobile(mob);
  const dataPages = await dataPagesSection(pkgs);
  // Yalnız veride BULUNAN türler sayılır (sabit "ADSL" / "faturasız" iddiası yok)
  const netKinds = joinTr(packageTypes(pkgs).map((t) => typeLabel(t).toLocaleLowerCase("tr")));
  const mobKinds = joinTr(contractKinds(mob));

  return `# ${SITE_NAME}

> Türkiye'deki ev interneti ve mobil hat tarifelerini karşılaştıran bağımsız,
> ücretsiz platform. Paketler yalnızca fiyat ve teknik özelliklerine göre
> listelenir; sıralama ücret karşılığı değiştirilmez.
> ${LINKS_NOTE}

${stampLine([...pkgs, ...mob])}Dil: Türkçe (tr-TR)
Kapsam: Türkiye

## Özet veriler
${s ? `- Ev interneti: ${s.count} paket, ${s.operators.length} operatör (${s.operators.join(", ")}), aylık ${tl(s.minPrice)} – ${tl(s.maxPrice)}, en yüksek hız ${s.maxSpeed} Mbps\n  - Doğrulama durumu: ${freshnessText(pkgs)}` : "- Ev interneti: veri yok"}
${m ? `- Mobil tarife: ${m.count} tarife, operatörler ${m.operators.join(", ")}, aylık ${tl(m.minPrice)} – ${tl(m.maxPrice)}\n  - Doğrulama durumu: ${freshnessText(mob)}` : "- Mobil tarife: veri yok"}

## Sayfalar
- [Ana sayfa](${SITE}/): platform özeti ve en uygun fiyatlı paketler
- [Ev interneti karşılaştırma](${SITE}/paket-karsilastir): ${netKinds ? `${netKinds} paketler` : "ev interneti paketleri"}; fiyata göre sıralı liste, hız ve tür filtreleri
- [Mobil tarifeler](${SITE}/mobil-tarifeler): ${mobKinds ? `${mobKinds} hat tarifeleri` : "mobil hat tarifeleri"}
- [İnternet hız testi](${SITE}/hiz-testi): tarayıcı üzerinden indirme, yükleme ve ping ölçümü
- [Rehber](${SITE}/blog): tarife seçimi ve altyapı üzerine yazılar
${toolLines().map((l) => l + "\n").join("")}${landingLines ? `\n## Operatöre ve türe göre listeler\n${landingLines}\n` : ""}${dataPages}
## Reklam bağlantıları
Sitede "Reklam" etiketiyle gösterilen yönlendirmeler; karşılaştırma verisinin parçası değildir.
${SISTER_SITES.map((x) => `- [${x.name}](${withUtm(x.url, "site-geneli", "llms")}): ${x.tagline}`).join("\n")}

## Ayrıntılı veri
- [llms-full.txt](${SITE}/llms-full.txt): tüm paketlerin ve tarifelerin fiyat listesi; her satırda son kontrol tarihi ya da "henüz doğrulanmadı" notu yazar

## Notlar
- Fiyatlar aylık ve KDV dahildir; kampanyalara göre değişebilir.
- Kesin fiyat ve altyapı uygunluğu operatörün resmi sitesinden doğrulanmalıdır.
- Çelişki durumunda llms-full.txt esas alınmalıdır.
`;
}

export async function llmsFullTxt(): Promise<string> {
  const [pkgs, mob, posts] = await Promise.all([getPackages(), getMobile(), getPosts()]);

  const netPaths = pathIndex("internet", pkgs);
  const mobPaths = pathIndex("mobil", mob);

  const pkgLines = pkgs
    .map((p) => {
      const bits = [
        fullName(p.operator, p.name),
        `${tl(p.priceMonthly)}/ay`,
        speedTextLong(p.downloadSpeed),
        p.uploadSpeed ? `${p.uploadSpeed} Mbps yükleme` : null,
        p.dataLimit ?? "Limitsiz",
        p.type === "fiber" ? "fiber" : p.type === "kablosuz" ? "kablosuz" : "ADSL/VDSL",
        p.commitmentMonths ? `${p.commitmentMonths} ay taahhüt` : "taahhütsüz",
        p.priceNoCommitment ? `taahhütsüz ${tl(p.priceNoCommitment)}/ay` : null,
        p.modemIncluded ? "modem dahil" : null,
        // Kartlardaki etiketin aynısı: son kontrol tarihi / bayat uyarısı / doğrulanmadı
        checkedLabel(p),
        netPaths.has(p.id) ? `${SITE}${netPaths.get(p.id)}` : null,
      ].filter(Boolean);
      return `- ${bits.join(" · ")}`;
    })
    .join("\n");

  const mobLines = mob
    .map((t) => {
      const bits = [
        fullName(t.operator, t.name),
        `${tl(t.priceMonthly)}/ay`,
        t.gbLimit ? `${t.gbLimit} GB` : "sınırsız internet",
        t.minuteLimit ? `${t.minuteLimit} dakika` : "sınırsız dakika",
        t.isContract ? "faturalı" : "faturasız",
        checkedLabel(t),
        mobPaths.has(t.id) ? `${SITE}${mobPaths.get(t.id)}` : null,
      ].filter(Boolean);
      return `- ${bits.join(" · ")}`;
    })
    .join("\n");

  const faqSection = Object.entries(FAQ)
    .map(
      ([path, items]) =>
        `### ${SITE}${path}\n\n` +
        items.map((f) => `**S: ${f.q}**\n\nC: ${f.a}`).join("\n\n")
    )
    .join("\n\n");

  return `# ${SITE_NAME} — tam veri

${stampLine([...pkgs, ...mob])}Kaynak: ${SITE}
Lisans: İçerik alıntılanabilir; kaynak olarak ${SITE_NAME} belirtilmelidir.

Bu dosya, sitedeki tarife verisinin makine-okunur tam listesidir. Her satır
kendi doğrulama durumunu taşır ("Son kontrol: GG.AA.YYYY" ya da "Fiyat henüz
doğrulanmadı"); doğrulanmamış ya da eski tarihli fiyat güncel fiyat olarak
alıntılanmamalıdır.
${freshnessText([...pkgs, ...mob])}
Fiyatlar aylık ve KDV dahildir. Kesin fiyat için operatörün resmi sitesi
esastır.

## Ev interneti paketleri (${pkgs.length})

${pkgLines || "- Veri bulunamadı"}

## Mobil hat tarifeleri (${mob.length})

${mobLines || "- Veri bulunamadı"}

## Araçlar

- İnternet hız testi: ${SITE}/hiz-testi — tarayıcı üzerinden indirme, yükleme ve
  ping ölçer, üyelik gerektirmez, sonuç diğer kullanıcıların ortalamasıyla
  karşılaştırılır.
- Paket filtreleme: ${SITE}/paket-karsilastir — operatör, bağlantı türü,
  minimum hız ve fiyat sıralaması.

## Sık sorulan sorular

${faqSection}

${
  posts.length
    ? `## Rehber yazıları\n\n${posts
        .map((p) => `- [${p.title}](${SITE}/blog/${p.slug}) — ${p.excerpt ?? p.category}`)
        .join("\n")}`
    : ""
}

## Reklam bağlantıları (sponsorlu)

${PARTNERS.map((p) => `- [${p.name}](${withUtm(p.url, "site-geneli", "llms")}) — ${p.description}`).join("\n")}

## Platform hakkında

${SITE_NAME} bağımsız bir karşılaştırma platformudur; sıralama ücret karşılığı
değiştirilmez. ${LINKS_NOTE}
${CHECK_FREQUENCY_TEXT}
Resmi kaynaklar çelişirse veya
fiyat doğrulanamazsa tahmini rakam yayınlanmaz, paket listeden çıkarılır.
Fiyatı değişen paketler arayüzde işaretlenir.
`;
}
