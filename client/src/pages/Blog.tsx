import { Link, useRoute } from "wouter";
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, FileText, Clock, ChevronRight } from "lucide-react";
import { parsePost, readingMinutes, type Inline } from "@shared/blog-format";
import { relatedFor } from "@shared/blog-related";
import { fetchBlogPosts, fetchBlogPost, isNotFound } from "@/lib/api";
import { useSeo, useRouteSeo } from "@/lib/hooks";
import { BLOG, ROBOTS_INDEX, longDate, titleWithSite } from "@shared/copy";
import VeriHatasi from "@/components/VeriHatasi";
import NotFound from "./NotFound";

type Post = {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  category: string;
  author: string | null;
  createdAt: string;
  updatedAt: string;
};

// Tarih biçimi SSR ile AYNI işlevden (shared/copy.ts longDate): "4 Aralık 2026"
const trDate = longDate;

export function BlogListesi() {
  const { data, isLoading, isError } = useQuery<Post[]>({ queryKey: ["blog"], queryFn: fetchBlogPosts });
  const posts = data ?? [];

  useRouteSeo("/blog");

  // Yazı yokken sayfa indekslenmez — sunucu da aynı kararı verir
  // (server/seo/render.ts); SPA içi gezinmede etiket burada eşitlenir.
  // API hatası "yazı yok" DEĞİLDİR: noindex yazılmaz, boş durum gösterilmez.
  const empty = !isLoading && !isError && posts.length === 0;
  useEffect(() => {
    if (!empty) return;
    const meta = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!meta) return;
    meta.content = "noindex, follow";
    // Çıkışta varsayılan indeksli değer (NotFound/Admin ile aynı): boş /blog
    // doğrudan açıldıysa "önceki değer" sunucunun noindex'idir, gidilen sayfada kalırdı.
    return () => {
      meta.content = ROBOTS_INDEX;
    };
  }, [empty]);

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      {/* H1 ve giriş SSR ile AYNI sabitten (shared/copy.ts BLOG) */}
      <h1 className="text-2xl font-bold text-gray-900 mb-1">{BLOG.h1}</h1>
      <p className="text-sm text-gray-500 mb-8">{BLOG.intro}</p>

      {isLoading && <p className="text-sm text-gray-400">Yükleniyor…</p>}
      {isError && <VeriHatasi />}

      {empty && (
        <div className="text-center py-16 text-gray-400 border border-dashed border-gray-200 rounded-2xl">
          <FileText className="w-10 h-10 mx-auto mb-3 opacity-40" />
          <p>{BLOG.empty}</p>
        </div>
      )}

      <div className="grid gap-4">
        {posts.map((p) => (
          <Link
            key={p.id}
            href={`/blog/${p.slug}`}
            className="block bg-white border border-gray-200 rounded-2xl p-6 hover:shadow-md hover:border-[#0097a7]/40 transition-all"
          >
            <span className="text-xs font-semibold text-[#0097a7] bg-[#e0f7fa] rounded-full px-2 py-0.5">
              {p.category}
            </span>
            <h2 className="text-lg font-semibold text-gray-900 mt-3 mb-1.5">{p.title}</h2>
            {p.excerpt && <p className="text-sm text-gray-500 mb-3">{p.excerpt}</p>}
            <span className="text-xs text-gray-400 flex items-center gap-1.5">
              <CalendarDays className="w-3.5 h-3.5" /> {trDate(p.createdAt)}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function BlogYazisi() {
  const [, params] = useRoute("/blog/:slug");
  const slug = params?.slug;

  const { data: post, isLoading, isError, error } = useQuery<Post>({
    queryKey: ["blog", slug],
    queryFn: () => fetchBlogPost(slug as string),
    enabled: Boolean(slug),
  });

  // Yayındaki yazı listesi (liste sayfasıyla aynı sorgu/önbellek): gövdedeki
  // yayında olmayan /blog/<slug> bağlantıları düz metne iner — SSR ile AYNI kural.
  // Liste gelmediyse bağlantılara dokunulmaz.
  const listQ = useQuery<Post[]>({ queryKey: ["blog"], queryFn: fetchBlogPosts });
  const liveSlugs = listQ.data ? listQ.data.map((x) => x.slug) : null;

  useSeo({
    // Uzun başlıkta sonek kısalır/düşer (≤ 75) — SSR (render.ts) AYNI işlevi çağırır
    // Veri yokken (yükleniyor / API hatası) sunucunun bastığı başlık KORUNUR.
    title: post ? titleWithSite(post.title) : null,
    description: post?.excerpt ?? undefined,
    canonicalPath: slug ? `/blog/${slug}` : undefined,
  });

  if (isLoading) return <p className="max-w-3xl mx-auto px-4 py-16 text-gray-400">Yükleniyor…</p>;

  // Yalnız GERÇEK 404 "bulunamadı"dır (sunucu da 404 basar). Ağ hatası / 5xx:
  // kısa bildirim; başlık ve robots etiketi değişmez.
  if (isError && !isNotFound(error)) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <VeriHatasi className="mb-4" />
        <Link href="/blog" className="text-[#0097a7] font-medium">← Tüm yazılar</Link>
      </div>
    );
  }
  if (isError || !post) return <NotFound />;

  const blocks = parsePost(post.content, liveSlugs);
  const toc = blocks.filter((b) => b.type === "h2") as { text: string; id: string }[];
  const updated = new Date(post.updatedAt).getTime() - new Date(post.createdAt).getTime() > 864e5;
  const related = relatedFor(post.slug, post.title);

  return (
    <article className="max-w-3xl mx-auto px-4 py-10">
      <nav aria-label="Konum" className="text-xs text-gray-500 mb-4">
        <ol className="flex flex-wrap items-center gap-1">
          <li><Link href="/" className="hover:text-[#0097a7]">Ana Sayfa</Link></li>
          <li aria-hidden="true"><ChevronRight className="w-3 h-3" /></li>
          <li><Link href="/blog" className="hover:text-[#0097a7]">Rehber</Link></li>
          <li aria-hidden="true"><ChevronRight className="w-3 h-3" /></li>
          <li aria-current="page" className="text-gray-700 line-clamp-1">{post.title}</li>
        </ol>
      </nav>
      <span className="text-xs font-semibold text-[#0097a7] bg-[#e0f7fa] rounded-full px-2 py-0.5">
        {post.category}
      </span>
      <h1 className="text-3xl font-bold text-gray-900 mt-3 mb-2">{post.title}</h1>
      <p className="text-xs text-gray-400 mb-6 flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays className="w-3.5 h-3.5" /> Yayın: {trDate(post.createdAt)}
        </span>
        {updated && <span>Güncelleme: {trDate(post.updatedAt)}</span>}
        <span className="inline-flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5" /> {readingMinutes(post.content)} dk okuma
        </span>
        <span>tarifesec.net.tr editörlüğü</span>
      </p>
      {post.excerpt && <p className="text-gray-700 font-medium mb-6">{post.excerpt}</p>}

      {toc.length >= 3 && (
        <nav aria-label="İçindekiler" className="bg-gray-50 border border-gray-200 rounded-xl p-4 mb-8">
          <h2 className="text-sm font-semibold text-gray-900 mb-2">İçindekiler</h2>
          <ol className="list-decimal list-inside text-sm space-y-1">
            {toc.map((t) => (
              <li key={t.id}><a href={`#${t.id}`} className="text-[#0097a7] hover:underline">{t.text}</a></li>
            ))}
          </ol>
        </nav>
      )}

      {/* Güvenli işaretleme: HTML yorumlanmaz, dangerouslySetInnerHTML YOK */}
      <div className="text-gray-700 leading-relaxed space-y-4">
        {blocks.map((b, i) =>
          b.type === "h2" ? (
            <h2 key={i} id={b.id} className="text-xl font-bold text-gray-900 pt-4 scroll-mt-24">{b.text}</h2>
          ) : b.type === "h3" ? (
            <h3 key={i} id={b.id} className="text-lg font-semibold text-gray-900 pt-2 scroll-mt-24">{b.text}</h3>
          ) : b.type === "ul" ? (
            <ul key={i} className="list-disc pl-5 space-y-1.5">
              {b.items.map((it, j) => <li key={j}><Satir parts={it} /></li>)}
            </ul>
          ) : b.type === "p" ? (
            <p key={i}><Satir parts={b.parts} /></p>
          ) : null
        )}
      </div>

      <aside className="mt-10 border-t border-gray-200 pt-6">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500 mb-3">İlgili sayfalar</h2>
        <ul className="flex flex-wrap gap-2">
          {related.map((r) => (
            <li key={r.href}>
              <Link
                href={r.href}
                className="inline-block text-sm bg-white border border-gray-200 rounded-full px-3 py-1.5 text-gray-700 hover:border-[#0097a7] hover:text-[#0097a7]"
              >
                {r.label}
              </Link>
            </li>
          ))}
        </ul>
      </aside>
    </article>
  );
}

/** Satır içi metin + site içi bağlantılar */
function Satir({ parts }: { parts: Inline[] }) {
  return (
    <>
      {parts.map((x, i) =>
        "href" in x ? (
          <Link key={i} href={x.href} className="text-[#0097a7] font-medium hover:underline">{x.text}</Link>
        ) : (
          <span key={i}>{x.text}</span>
        )
      )}
    </>
  );
}
