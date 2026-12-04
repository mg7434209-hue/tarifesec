/**
 * Sunucuda basılan taranabilir içerik.
 *
 * SPA olduğu için #root istemcide doldurulur; JS çalıştırmayan istemciler
 * (GPTBot, ClaudeBot, PerplexityBot, ilk tur Googlebot) bu içeriği görür.
 * React yüklendiğinde createRoot aynı düğümün içeriğini değiştirir.
 *
 * KURAL: Buradaki bilgi, kullanıcının gördüğü bilgiyle AYNI olmalıdır —
 * gizli metin veya farklı içerik sunmak (cloaking) cezalandırılır.
 */
import { esc, tl, fullName } from "./util";
import { FAQ, type Faq } from "./faq";
import type { Pkg, Mobile, Post } from "./data";
import { summarize, summarizeMobile } from "./data";
import { pickHouseAd, PARTNER_REL } from "../../shared/partners";
import { legalBySlug } from "../../shared/legal";
import { checkedLabel, checkedAt, STALE_AFTER_DAYS } from "../../shared/freshness";
import { parsePost, readingMinutes, type Inline } from "../../shared/blog-format";
import { relatedFor } from "../../shared/blog-related";
import { ABOUT_INTRO, ABOUT_SECTIONS } from "../../shared/about";
import { speedText, speedTextLong } from "../../shared/format";
import { SITE_INFO } from "../../shared/site";
import { LANDINGS, landingSummary, type Landing, type LandingKind } from "../../shared/landings";
import { PRICES_PATH, monthLabel, homeFeatured, pathIndex } from "../../shared/pages";
import { TAAHHUT_LANDING_LINK, TAAHHUT_SAYFA, TAAHHUT_YAYINDA } from "../../shared/tools/taahhut";

const faqBlock = (items: Faq[]) =>
  !items.length
    ? ""
    : `<section><h2>Sık Sorulan Sorular</h2><dl>${items
        .map((f) => `<dt><h3>${esc(f.q)}</h3></dt><dd><p>${esc(f.a)}</p></dd>`)
        .join("")}</dl></section>`;

/**
 * Reklam bloğu — bağlama göre TEK reklam (shared/partners.ts → pickHouseAd).
 *
 * İstemcideki reklam bileşeni AYNI pickHouseAd(pageType, slot) çağrısını
 * yapar; sunucu ile tarayıcı farklı reklam gösterirse bu cloaking olur.
 * Bağlantı görünür "Reklam" etiketi, rel="sponsored" ve UTM taşır.
 */
export const houseAdBlock = (pageType: string, path: string, slot = "icerik-alti") => {
  // İpucu = adres yolu; istemcideki PartnerCard da aynı ipucunu verir (aynı reklam çıksın)
  const ad = pickHouseAd(pageType, slot, { text: path });
  if (!ad) return "";
  return `<aside aria-label="Reklam" data-house-ad="${esc(ad.id)}"><p><small>Reklam</small> · <a href="${esc(
    ad.href
  )}" rel="${PARTNER_REL}" target="_blank">${esc(ad.name)}</a> — ${esc(ad.tagline)}</p></aside>`;
};

/** Verinin ne kadar taze olduğunu herkese göster — güven ve şeffaflık. */
export const freshnessLine = (rows: Parameters<typeof checkedAt>[0][]) => {
  // Tarama VE elle doğrulama tarihine bakar (shared/freshness.ts → checkedAt)
  const stamps = rows.map((r) => checkedAt(r)).filter(Boolean) as Date[];
  if (!stamps.length) return "";

  const newest = new Date(Math.max(...stamps.map((d) => new Date(d).getTime())));
  const gun = Math.floor((Date.now() - newest.getTime()) / 864e5);
  const tarih = newest.toLocaleDateString("tr-TR", {
    day: "numeric", month: "long", year: "numeric",
  });

  // Veri eskiyse bunu gizlemiyoruz — kullanıcı yanlış fiyatla başvurmasın
  return gun > STALE_AFTER_DAYS
    ? `<p><small>Fiyatlar son olarak ${tarih} tarihinde (${gun} gün önce) kontrol edildi. ` +
      `Başvuru öncesi güncel fiyatı operatörün resmi sayfasından doğrulayın.</small></p>`
    : `<p><small>Fiyatlar son olarak ${tarih} tarihinde kontrol edildi. ` +
      `Kesin fiyat için operatörün resmi sayfasını ziyaret edin.</small></p>`;
};

/**
 * Açılış sayfalarına iç bağlantılar. İstemcideki <LandingLinks> ile AYNI
 * liste — yalnızca verisi olan sayfalar (boş sayfa 404'tür, ona bağlantı
 * verilmez).
 */
export const landingLinks = (kind: LandingKind, live: Set<string>, exclude?: string) => {
  const list = LANDINGS.filter((l) => l.kind === kind && l.path !== exclude && live.has(l.path));
  if (!list.length) return "";
  const title = kind === "internet" ? "Ev interneti: operatöre ve türe göre" : "Mobil tarifeler: operatöre ve hat türüne göre";
  return `<nav aria-label="${esc(title)}"><h2>${esc(title)}</h2><ul>${list
    .map((l) => `<li><a href="${esc(l.path)}">${esc(l.label)}</a></li>`)
    .join("")}</ul></nav>`;
};


/**
 * id → detay sayfası yolu (shared/pages.ts pathIndex; tablonun TAM listesinden
 * hesaplanır). Verilirse satıra "Detay" bağlantısı eklenir — istemcideki
 * kartlar da aynı bağlantıyı taşır.
 */
export type DetailPaths = Map<number, string>;

const detailLink = (id: number, name: string, paths?: DetailPaths) => {
  const href = paths?.get(id);
  return href ? ` · <a href="${esc(href)}">Detay<span> — ${esc(name)}</span></a>` : "";
};

const pkgRow = (p: Pkg, paths?: DetailPaths) => {
  const feats = (() => {
    try {
      const arr = JSON.parse(p.features ?? "[]");
      return Array.isArray(arr) ? arr.filter((x) => typeof x === "string") : [];
    } catch {
      return [];
    }
  })();

  return `<li>
    <h3>${esc(fullName(p.operator, p.name))}</h3>
    <p><strong>${tl(p.priceMonthly)}/ay</strong> · ${esc(speedTextLong(p.downloadSpeed))}${
      p.uploadSpeed ? ` · ${esc(p.uploadSpeed)} Mbps yükleme` : ""
    } · ${esc(p.dataLimit ?? "Limitsiz")}${
      p.commitmentMonths ? ` · ${esc(p.commitmentMonths)} ay taahhüt` : ""
    }${p.priceNoCommitment ? ` · taahhütsüz ${tl(p.priceNoCommitment)}${
      p.priceNoCommitment > p.priceMonthly ? ` (+${tl(p.priceNoCommitment - p.priceMonthly)})` : ""
    }` : ""}${
      p.modemIncluded ? " · modem dahil" : ""
    }</p>
    ${feats.length ? `<ul>${feats.map((f: string) => `<li>${esc(f)}</li>`).join("")}</ul>` : ""}
    <p><small>${esc(checkedLabel(p))}</small>${detailLink(p.id, fullName(p.operator, p.name), paths)}</p>
  </li>`;
};

const mobileRow = (t: Mobile, paths?: DetailPaths) => `<li>
    <h3>${esc(fullName(t.operator, t.name))}</h3>
    <p><strong>${tl(t.priceMonthly)}/ay</strong> · ${
      t.gbLimit ? `${esc(t.gbLimit)} GB internet` : "Sınırsız internet"
    } · ${t.minuteLimit ? `${esc(t.minuteLimit)} dakika` : "sınırsız dakika"} · ${
      t.isContract ? "faturalı" : "faturasız"
    } hat</p>
    <p><small>${esc(checkedLabel(t))}</small>${detailLink(t.id, fullName(t.operator, t.name), paths)}</p>
  </li>`;

/** Ana sayfa */
export function homeContent(pkgs: Pkg[], mobile: Mobile[], live: Set<string>): string {
  const s = summarize(pkgs);
  const m = summarizeMobile(mobile);

  return `<h1>Türkiye'nin Tüm İnternet ve Mobil Tarifelerini Tek Yerde Karşılaştırın</h1>
<p>tarifesec.net.tr, Superonline, Türk Telekom, Vodafone, Turkcell ve TurkNet
ev interneti paketlerini ve mobil hat tarifelerini bağımsız olarak karşılaştıran
ücretsiz bir platformdur. Sıralama ücret karşılığı değiştirilmez; bazı başvuru bağlantıları iş ortaklığı (bayi) bağlantısıdır ve fiyatı ya da sıralamayı etkilemez.</p>

${
  s
    ? `<p>Şu anda <strong>${s.count} ev interneti paketi</strong> listeleniyor.
Fiyatlar aylık <strong>${tl(s.minPrice)}</strong> ile <strong>${tl(s.maxPrice)}</strong> arasında,
en yüksek hız <strong>${s.maxSpeed} Mbps</strong>. En uygun paket:
<strong>${esc(fullName(s.cheapest.operator, s.cheapest.name))}</strong> —
${tl(s.cheapest.priceMonthly)}/ay, ${esc(speedText(s.cheapest.downloadSpeed))}.</p>`
    : ""
}
${
  m
    ? `<p><strong>${m.count} mobil tarife</strong> karşılaştırılıyor; aylık
${tl(m.minPrice)} ile ${tl(m.maxPrice)} arasında. En uygun tarife:
<strong>${esc(fullName(m.cheapest.operator, m.cheapest.name))}</strong> — ${tl(m.cheapest.priceMonthly)}/ay.</p>`
    : ""
}

<h2>Ne yapabilirsiniz?</h2>
<ul>
  <li><a href="/paket-karsilastir">Ev interneti paket karşılaştırma</a> — fiber, kablosuz ve ADSL paketlerini hız ve fiyata göre filtreleyin.</li>
  <li><a href="/mobil-tarifeler">Mobil tarife karşılaştırma</a> — faturalı ve faturasız hatları GB ve dakikaya göre inceleyin.</li>
  <li><a href="/hiz-testi">Ücretsiz internet hız testi</a> — indirme, yükleme ve ping değerlerinizi ölçün.</li>
  <li><a href="/blog">Rehber yazıları</a> — taahhüt, altyapı ve paket seçimi üzerine bağımsız içerikler.</li>
</ul>

${s ? `<h2>Öne çıkan paketler</h2><ul>${homeFeatured(pkgs).map((p) => pkgRow(p, pathIndex("internet", pkgs))).join("")}</ul>` : ""}
${landingLinks("internet", live)}
${landingLinks("mobil", live)}
${houseAdBlock("anasayfa", "/")}
${faqBlock(FAQ["/"] ?? [])}`;
}

/** Ev interneti karşılaştırma */
export function packagesContent(pkgs: Pkg[], live: Set<string>, paths?: DetailPaths): string {
  const s = summarize(pkgs);
  const byOperator = new Map<string, Pkg[]>();
  for (const p of pkgs) {
    if (!byOperator.has(p.operator)) byOperator.set(p.operator, []);
    byOperator.get(p.operator)!.push(p);
  }

  return `<h1>Ev İnterneti Paket Karşılaştırma</h1>
<p>Fiber, kablosuz ve ADSL ev interneti paketlerini aylık ücret, indirme hızı ve
taahhüt süresine göre karşılaştırın. Tüm fiyatlar aylık ve KDV dahildir.</p>
${
  s
    ? `<p>Listede <strong>${s.count} paket</strong> ve <strong>${s.operators.length} operatör</strong>
bulunuyor: ${s.operators.map((o) => esc(o)).join(", ")}. Fiyat aralığı
${tl(s.minPrice)} – ${tl(s.maxPrice)}, en yüksek hız ${s.maxSpeed} Mbps.</p>`
    : "<p>Paket listesi yükleniyor.</p>"
}

${freshnessLine(pkgs)}
${
  pkgs.length
    ? `<p>Operatöre ve hız kademesine göre özet tablo: <a href="${PRICES_PATH}">ev interneti fiyatları — ${esc(monthLabel())}</a>.</p>`
    : ""
}

${[...byOperator.entries()]
  .map(
    ([op, list]) =>
      `<section><h2>${esc(op)} internet paketleri</h2><ul>${list.map((p) => pkgRow(p, paths)).join("")}</ul></section>`
  )
  .join("")}

<section>
  <h2>Paket seçerken nelere dikkat etmeli?</h2>
  <p>Aylık ücret tek başına yeterli bir ölçüt değildir. Karar verirken şu
  başlıkları birlikte değerlendirin:</p>
  <ul>
    <li><strong>Altyapı:</strong> Adresinizde fiber yoksa yüksek hızlı paketler kurulamaz; kablosuz seçenekleri değerlendirin.</li>
    <li><strong>Taahhüt süresi:</strong> 24 ay taahhüt aylık ücreti düşürür, erken çıkışta cayma bedeli doğurur.</li>
    <li><strong>Taahhütsüz fiyat:</strong> Kısa süreli kullanımda toplam maliyeti hesaplayın.</li>
    <li><strong>Modem ve kurulum:</strong> Modemin ücretsiz olup olmadığını ve kurulum bedelini kontrol edin.</li>
    <li><strong>Gerçek hız:</strong> Taahhüt edilen hız üst sınırdır; <a href="/hiz-testi">hız testi</a> ile mevcut bağlantınızı ölçebilirsiniz.</li>
  </ul>
</section>

${landingLinks("internet", live)}
${houseAdBlock("paket-liste", "/paket-karsilastir")}
${faqBlock(FAQ["/paket-karsilastir"] ?? [])}`;
}

/** Mobil tarifeler */
export function mobileContent(rows: Mobile[], live: Set<string>, paths?: DetailPaths): string {
  const m = summarizeMobile(rows);
  const byOperator = new Map<string, Mobile[]>();
  for (const t of rows) {
    if (!byOperator.has(t.operator)) byOperator.set(t.operator, []);
    byOperator.get(t.operator)!.push(t);
  }

  return `<h1>Mobil Hat Tarifeleri Karşılaştırma</h1>
<p>Faturalı ve faturasız mobil tarifeleri
aylık ücret, internet (GB) ve dakika bakımından karşılaştırın.</p>
${
  m
    ? `<p>Listede <strong>${m.count} tarife</strong> var; aylık ${tl(m.minPrice)} –
${tl(m.maxPrice)} aralığında. Operatörler: ${m.operators.map((o) => esc(o)).join(", ")}.</p>`
    : "<p>Tarife listesi yükleniyor.</p>"
}

${[...byOperator.entries()]
  .map(
    ([op, list]) =>
      `<section><h2>${esc(op)} mobil tarifeleri</h2><ul>${list.map((t) => mobileRow(t, paths)).join("")}</ul></section>`
  )
  .join("")}

${landingLinks("mobil", live)}
${houseAdBlock("mobil-liste", "/mobil-tarifeler")}
${faqBlock(FAQ["/mobil-tarifeler"] ?? [])}`;
}

/** Arama niyetine özel açılış sayfası (shared/landings.ts) */
export function landingContent(l: Landing, rows: (Pkg | Mobile)[], live: Set<string>, paths?: DetailPaths): string {
  const isNet = l.kind === "internet";
  const summary = landingSummary(l, rows as any);
  const back = isNet
    ? `<p>Tüm operatörleri filtrelemek için <a href="/paket-karsilastir">ev interneti karşılaştırma</a> sayfasına bakın.</p>`
    : `<p>Tüm operatörleri filtrelemek için <a href="/mobil-tarifeler">mobil tarife karşılaştırma</a> sayfasına bakın.</p>`;

  return `<h1>${esc(l.h1)}</h1>
${l.intro.map((para) => `<p>${esc(para)}</p>`).join("\n")}
${summary ? `<p><strong>${esc(summary)}</strong></p>` : ""}
${freshnessLine(rows)}
<ol>${rows.map((r) => (isNet ? pkgRow(r as Pkg, paths) : mobileRow(r as Mobile, paths))).join("")}</ol>
${back}
${
  TAAHHUT_YAYINDA && l.path === TAAHHUT_LANDING_LINK.landingPath
    ? `<p>${esc(TAAHHUT_LANDING_LINK.once)}<a href="${esc(TAAHHUT_SAYFA.path)}">${esc(TAAHHUT_LANDING_LINK.metin)}</a>${esc(TAAHHUT_LANDING_LINK.sonra)}</p>`
    : ""
}
${landingLinks(l.kind, live, l.path)}
${houseAdBlock("landing", l.path)}
${faqBlock(l.faq)}`;
}

/** Hız testi */
export function speedTestContent(): string {
  return `<h1>Ücretsiz İnternet Hız Testi</h1>
<p>İnternet bağlantınızın indirme (download) hızını, yükleme (upload) hızını ve
gecikme (ping) değerini tarayıcı üzerinden ölçün. Kurulum veya üyelik gerekmez;
ölçüm kendi sunucumuz üzerinden yapılır.</p>

<h2>Test hangi değerleri ölçer?</h2>
<ul>
  <li><strong>İndirme hızı (Mbps):</strong> İnternetten cihazınıza veri aktarım hızı. Video izleme ve dosya indirmeyi belirler.</li>
  <li><strong>Yükleme hızı (Mbps):</strong> Cihazınızdan internete aktarım hızı. Görüntülü görüşme ve bulut yedeklemede önemlidir.</li>
  <li><strong>Ping (ms):</strong> Sinyalin gidip dönme süresi. Online oyun ve canlı görüşmede düşük olması gerekir.</li>
</ul>

<h2>Sonucunuz beklediğinizden düşükse</h2>
<p>Wi-Fi yerine kabloyla bağlanın, arka plandaki indirmeleri durdurun ve testi
farklı saatlerde tekrarlayın. Ölçüm sürekli olarak paketinizin belirgin altında
kalıyorsa operatörünüze arıza kaydı açın. Daha hızlı bir pakete geçmeyi
düşünüyorsanız <a href="/paket-karsilastir">ev interneti paketlerini karşılaştırabilirsiniz</a>.</p>

${faqBlock(FAQ["/hiz-testi"] ?? [])}`;
}

/** Blog listesi */
export function blogContent(posts: Post[]): string {
  return `<h1>İnternet ve Mobil Tarife Rehberi</h1>
<p>Fiber altyapı, taahhüt şartları, numara taşıma ve doğru paket seçimi üzerine
bağımsız rehber yazıları.</p>
${
  posts.length
    ? `<ul>${posts
        .map(
          (p) =>
            `<li><h2><a href="/blog/${esc(p.slug)}">${esc(p.title)}</a></h2>${
              p.excerpt ? `<p>${esc(p.excerpt)}</p>` : ""
            }<p><small>${esc(p.category)} · ${new Date(p.createdAt).toLocaleDateString("tr-TR")}</small></p></li>`
        )
        .join("")}</ul>`
    : "<p>Henüz yayınlanmış yazı bulunmuyor.</p>"
}`;
}

/** Rehber yazısı gövdesi — istemcideki <YaziGovdesi> ile AYNI yapı */
const inlineHtml = (parts: Inline[]) =>
  parts.map((x) => ("href" in x ? `<a href="${esc(x.href)}">${esc(x.text)}</a>` : esc(x.text))).join("");

export function postBodyHtml(content: string): string {
  return parsePost(content)
    .map((b) =>
      b.type === "p"
        ? `<p>${inlineHtml(b.parts)}</p>`
        : b.type === "ul"
        ? `<ul>${b.items.map((it) => `<li>${inlineHtml(it)}</li>`).join("")}</ul>`
        : `<${b.type} id="${esc(b.id)}">${esc(b.text)}</${b.type}>`
    )
    .join("\n");
}

/** Tek blog yazısı */
export function postContent(post: Post): string {
  const trd = (d: Date | string) => new Date(d).toLocaleDateString("tr-TR");
  const updated = new Date(post.updatedAt).getTime() - new Date(post.createdAt).getTime() > 864e5;
  const toc = parsePost(post.content).filter((b) => b.type === "h2") as { text: string; id: string }[];
  const related = relatedFor(post.slug, post.title);

  return `<nav aria-label="Konum"><a href="/">Ana Sayfa</a> › <a href="/blog">Rehber</a> › ${esc(post.title)}</nav>
<article>
  <h1>${esc(post.title)}</h1>
  <p><small>${esc(post.category)} · Yayın: ${trd(post.createdAt)}${
    updated ? ` · Güncelleme: ${trd(post.updatedAt)}` : ""
  } · ${readingMinutes(post.content)} dk okuma · ${esc(SITE_INFO.name)} editörlüğü</small></p>
  ${post.excerpt ? `<p><strong>${esc(post.excerpt)}</strong></p>` : ""}
  ${
    toc.length >= 3
      ? `<nav aria-label="İçindekiler"><h2>İçindekiler</h2><ol>${toc
          .map((t) => `<li><a href="#${esc(t.id)}">${esc(t.text)}</a></li>`)
          .join("")}</ol></nav>`
      : ""
  }
  ${postBodyHtml(post.content)}
</article>
<aside><h2>İlgili sayfalar</h2><ul>${related
    .map((r) => `<li><a href="${esc(r.href)}">${esc(r.label)}</a></li>`)
    .join("")}</ul></aside>`;
}

/** KVKK / gizlilik / çerez metinleri */
export function legalContent(slug: string): string {
  const doc = legalBySlug(slug);
  if (!doc) return "";
  return `<h1>${esc(doc.title)}</h1>
<p>${esc(doc.intro)}</p>
<p><small>Son güncelleme: ${esc(SITE_INFO.legalUpdatedAt)}</small></p>
${doc.sections
  .map(
    (sec) =>
      `<section><h2>${esc(sec.heading)}</h2>${sec.paragraphs
        .map((para) => `<p>${esc(para)}</p>`)
        .join("")}</section>`
  )
  .join("")}`;
}

export function contactContent(): string {
  // Site anonimdir: tek iletişim kanalı e-posta (telefon/adres/unvan yazılmaz)
  const email = SITE_INFO.email;
  return `<h1>İletişim</h1>
<p>Soru, öneri veya kişisel verilerinizle ilgili taleplerinizi bize iletebilirsiniz.</p>
<ul>
  <li>E-posta: <a href="mailto:${esc(email)}">${esc(email)}</a></li>
</ul>
<p>Kişisel verilerinizin silinmesini veya düzeltilmesini talep etmek için yukarıdaki
e-posta adresine yazmanız yeterlidir. Talebiniz en geç 30 gün içinde sonuçlandırılır.
Ayrıntılar <a href="/kvkk">KVKK Aydınlatma Metni</a>'ndedir.</p>`;
}

export function aboutContent(): string {
  return `<h1>Hakkımızda</h1>
<p>${esc(SITE_INFO.name)}, ${esc(ABOUT_INTRO)}</p>
${ABOUT_SECTIONS.map((sec) => `<section><h2>${esc(sec.title)}</h2><p>${esc(sec.text)}</p></section>`).join("\n")}`;
}
