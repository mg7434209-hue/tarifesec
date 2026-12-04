/**
 * Açılış kurulumu — dağıtımda ELLE KOMUT ÇALIŞTIRMAYI ortadan kaldırır.
 *
 * 1. Veritabanı şemasını günceller (drizzle/migrations — idempotent)
 * 2. Tablolar boşsa başlangıç verisini yükler (paketler, tarifeler, yazılar)
 *
 * Var olan veriye DOKUNMAZ: doldurma yalnızca tablo tamamen boşken çalışır,
 * böylece elle düzenlenen fiyatlar her dağıtımda geri alınmaz.
 *
 * Hata durumunda süreç ÇÖKMEZ — site veritabanısız da ayakta kalır, sorun
 * günlüklere yazılır.
 */
import path from "path";
import { createHash } from "crypto";
import fs from "fs";
import { db } from "../drizzle/db";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { packages, mobileTariffs, blogPosts, settings } from "../drizzle/schema";
import { DATA_UPDATES, isVerifyUpdate, type SetUpdate, type VerifyUpdate } from "../drizzle/data-updates";
import { verifiedDate } from "../shared/freshness";
import { campaignEndFromDay } from "../shared/campaign";
import { recordPrice, seedPriceHistory } from "./priceHistory";
import { SEED_PACKAGES, SEED_MOBILE } from "../drizzle/seed-data";
import { SEED_POSTS } from "../drizzle/seed-posts";

async function countRows(table: any): Promise<number> {
  const [row] = await db.select({ n: sql<number>`count(*)` }).from(table);
  return Number(row?.n ?? 0);
}

async function migrate() {
  // Derlenmiş sunucu dist/ içinden çalışır; migration SQL'leri depo kökünde
  const candidates = [
    path.join(process.cwd(), "drizzle", "migrations"),
    path.join(process.cwd(), "..", "drizzle", "migrations"),
  ];
  const folder = candidates.find((c) => fs.existsSync(c));

  if (!folder) {
    console.warn("[bootstrap] migration klasörü bulunamadı — şema güncellemesi atlandı");
    return;
  }

  const { migrate: run } = await import("drizzle-orm/node-postgres/migrator");
  await run(db, { migrationsFolder: folder });
  console.log("[bootstrap] veritabanı şeması güncel");
}

async function seedIfEmpty() {
  const [pkgCount, mobCount, postCount] = await Promise.all([
    countRows(packages),
    countRows(mobileTariffs),
    countRows(blogPosts),
  ]);

  if (pkgCount === 0) {
    await db.insert(packages).values(SEED_PACKAGES);
    console.log(`[bootstrap] ${SEED_PACKAGES.length} ev interneti paketi yüklendi`);
  }

  if (mobCount === 0) {
    await db.insert(mobileTariffs).values(SEED_MOBILE);
    console.log(`[bootstrap] ${SEED_MOBILE.length} mobil tarife yüklendi`);
  }

  if (postCount === 0) {
    await db
      .insert(blogPosts)
      .values(SEED_POSTS.map((p) => ({ ...p, isPublished: true, author: "tarifesec.net.tr" })));
    console.log(`[bootstrap] ${SEED_POSTS.length} rehber yazısı yüklendi`);
  }

  if (pkgCount && mobCount && postCount) {
    console.log("[bootstrap] veri mevcut — doldurma atlandı");
  }
}

/**
 * Yeni rehber yazıları — tablo doluyken de eklenir (slug yoksa). Var olan
 * yazıya dokunulmaz; admin'in düzenlemesi korunur.
 */
async function addMissingPosts() {
  const existing = new Set((await db.select({ slug: blogPosts.slug }).from(blogPosts)).map((r) => r.slug));
  const missing = SEED_POSTS.filter((p) => !existing.has(p.slug));
  if (!missing.length) return;

  // SATIR SATIR: eskiden tek çok satırlı insert'ti; bir yazı hata verince
  // (ör. çok uzun başlık, slug çakışması) hiçbiri eklenmiyordu.
  let added = 0;
  const failed: string[] = [];
  for (const p of missing) {
    try {
      await db.insert(blogPosts).values({ ...p, isPublished: true, author: "tarifesec.net.tr" });
      added++;
    } catch (err) {
      failed.push(p.slug);
      console.error(`[bootstrap] rehber yazısı eklenemedi (${p.slug}):`, (err as Error).message.split("\n")[0]);
    }
  }
  if (added) {
    console.log(`[bootstrap] ${added} yeni rehber yazısı eklendi`);
    contentChanged = true;
  }
  // Adım "hata" olarak görünsün (/api/health → kurulum), ama eklenenler kalır
  if (failed.length) throw new Error(`${failed.length} rehber yazısı eklenemedi: ${failed.join(", ")}`);
}

/**
 * Var olan rehber yazılarını seed-posts.ts'teki GÜNCEL sürüme taşır.
 *
 * Güvenlik: yazı ancak admin tarafından elle düzenlenmemişse güncellenir.
 * Ölçüt: veritabanındaki metnin özeti, en son bizim yazdığımız sürümün
 * özetiyle aynı (settings → seed_post_hashes) YA DA yazı eklendiğinden beri
 * hiç güncellenmemiş. Admin bir yazıyı değiştirdiyse dokunulmaz.
 */
async function refreshSeedPosts() {
  const KEY = "seed_post_hashes";
  const h = (t: string) => createHash("sha256").update(t).digest("hex").slice(0, 16);
  const [row] = await db.select().from(settings).where(eq(settings.key, KEY));
  const known: Record<string, string> = row ? JSON.parse(row.value) : {};
  const rows = await db.select().from(blogPosts);
  let n = 0;

  for (const seed of SEED_POSTS) {
    const cur = rows.find((r) => r.slug === seed.slug);
    if (!cur) continue;
    const seedSig = h(seed.title + seed.excerpt + seed.content);
    const curSig = h(cur.title + (cur.excerpt ?? "") + cur.content);
    if (curSig === seedSig) {
      known[seed.slug] = seedSig;
      continue;
    }
    const untouched =
      known[seed.slug] === curSig ||
      new Date(cur.updatedAt).getTime() - new Date(cur.createdAt).getTime() < 60_000;
    if (!untouched) continue; // admin düzenlemiş — dokunma

    await db
      .update(blogPosts)
      .set({ title: seed.title, excerpt: seed.excerpt, content: seed.content, updatedAt: new Date() })
      .where(eq(blogPosts.id, cur.id));
    known[seed.slug] = seedSig;
    n++;
  }

  const value = JSON.stringify(known);
  await db
    .insert(settings)
    .values({ key: KEY, value })
    .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: new Date() } });
  if (n) {
    console.log(`[bootstrap] ${n} rehber yazısı güncel sürüme taşındı`);
    contentChanged = true;
  }
}

/** Bu açılışta içerik değişti mi? (IndexNow bildirimi için) */
let contentChanged = false;

/** Listede bu kayıttan SONRA aynı satırı hedefleyen bir güncelleme var mı? */
function supersededLater(u: SetUpdate): boolean {
  const i = DATA_UPDATES.indexOf(u);
  return DATA_UPDATES.slice(i + 1).some(
    (v) =>
      !isVerifyUpdate(v) &&
      v.table === u.table &&
      v.match.operatorSlug === u.match.operatorSlug &&
      v.match.name === u.match.name
  );
}

/** Atlanan veri güncellemeleri — settings anahtarı (server/health.ts okur) */
export const SKIPPED_KEY = "data_updates_skipped";
export type SkippedUpdate = { id: string; neden: string; at: string };

/**
 * Toplu "doğrulandı" kaydı: eşleşen AKTİF satırların yalnız last_verified_at'i
 * yazılır. updatedAt'e, fiyata ve rozetlere DOKUNULMAZ. Tarih geriye alınmaz.
 * Dönüş: atlanma nedeni ya da (uygulandıysa) null.
 */
async function applyVerify(u: VerifyUpdate): Promise<string | null> {
  const day = verifiedDate(u.verifiedAt);
  if (!day) return `geçersiz verifiedAt: ${u.verifiedAt}`;

  const excluded = new Set((u.verify.exclude ?? []).map((e) => `${e.operatorSlug}|${e.name}`));
  const tables =
    u.verify.table === "all" ? [packages, mobileTariffs] : [u.verify.table === "packages" ? packages : mobileTariffs];
  let matched = 0;

  for (const table of tables) {
    const where = u.verify.operatorSlug
      ? and(eq(table.isActive, true), eq(table.operatorSlug, u.verify.operatorSlug))
      : eq(table.isActive, true);
    const rows = await db
      .select({ id: table.id, operatorSlug: table.operatorSlug, name: table.name, at: table.lastVerifiedAt })
      .from(table)
      .where(where);
    const own = rows.filter((r) => !excluded.has(`${r.operatorSlug}|${r.name}`));
    matched += own.length;
    const ids = own.filter((r) => !r.at || new Date(r.at).getTime() < day.getTime()).map((r) => r.id);
    if (ids.length) await db.update(table).set({ lastVerifiedAt: day }).where(inArray(table.id, ids));
  }

  if (!matched) return "eşleşen aktif satır yok";
  console.log(`[bootstrap] doğrulama kaydı uygulandı: ${u.id} (${matched} satır, ${u.verifiedAt})`);
  return null;
}

/**
 * "Son kontrol" kuralı değişti (shared/freshness.ts): artık yalnız
 * last_verified_at / last_scraped_at okunur, updatedAt yedeği YOK. Eski kuralla
 * tarih gösteren satırlar (doğrulama/tarama tarihi yok, oluşturulduktan sonra
 * güncellenmiş) BİR KEZ last_verified_at = updated_at olarak taşınır; böylece
 * canlıdaki etiketler "henüz doğrulanmadı"ya düşmez. Yeni kurulumda eşleşen
 * satır olmaz. Fiyata, rozete ve updatedAt'e dokunulmaz.
 */
async function backfillCheckedAt() {
  const KEY = "checked_at_backfill_v1";
  const [done] = await db.select().from(settings).where(eq(settings.key, KEY));
  if (done) return;
  for (const table of [packages, mobileTariffs]) {
    await db
      .update(table)
      .set({ lastVerifiedAt: sql`${table.updatedAt}` })
      .where(
        and(
          // Yalnız yayındaki satırlar: pasif satıra "doğrulandı" tarihi yazılmaz
          eq(table.isActive, true),
          isNull(table.lastVerifiedAt),
          isNull(table.lastScrapedAt),
          sql`${table.updatedAt} - ${table.createdAt} > interval '60 seconds'`
        )
      );
  }
  await db.insert(settings).values({ key: KEY, value: new Date().toISOString() }).onConflictDoNothing();
}

/** drizzle/data-updates.ts — kaynaklı fiyat düzeltmeleri, her biri bir kez */
async function applyDataUpdates() {
  const KEY = "data_updates_applied";
  const [row] = await db.select().from(settings).where(eq(settings.key, KEY));
  const done = new Set<string>(row ? JSON.parse(row.value) : []);
  const skipped: SkippedUpdate[] = [];
  const skip = (id: string, neden: string) => {
    skipped.push({ id, neden, at: new Date().toISOString() });
    console.warn(`[bootstrap] veri güncellemesi atlandı (${id}): ${neden}`);
  };

  for (const u of DATA_UPDATES) {
    if (done.has(u.id)) continue;

    if (isVerifyUpdate(u)) {
      const neden = await applyVerify(u);
      if (neden) skip(u.id, neden);
      done.add(u.id);
      continue;
    }

    const table = u.table === "packages" ? packages : mobileTariffs;
    const where = and(eq(table.operatorSlug, u.match.operatorSlug), eq(table.name, u.match.name));
    const rows = await db.select().from(table).where(where);
    const target = u.set.priceMonthly ?? u.expectPrice;

    // İsteğe bağlı doğrulama günü — yalnız ileriye taşınır
    const day = u.verifiedAt ? verifiedDate(u.verifiedAt) : null;
    if (u.verifiedAt && !day) console.warn(`[bootstrap] ${u.id}: geçersiz verifiedAt (${u.verifiedAt}) — yok sayıldı`);
    const newer = (cur: Date | null) => day && (!cur || new Date(cur).getTime() < day.getTime());

    if (rows.length === 1 && rows[0].priceMonthly === u.expectPrice) {
      const { features, campaignEndsAt, ...rest } = u.set as typeof u.set & { features?: string[] };
      const changed = !u.replaces && target !== u.expectPrice;

      // "YYYY-MM-DD" → gün sonu (İstanbul); null → temizle; geçersiz → dokunma
      let campaign: { campaignEndsAt: Date | null } | {} = {};
      if (campaignEndsAt === null) campaign = { campaignEndsAt: null };
      else if (typeof campaignEndsAt === "string") {
        const end = campaignEndFromDay(campaignEndsAt);
        if (end) campaign = { campaignEndsAt: end };
        else console.warn(`[bootstrap] ${u.id}: geçersiz campaignEndsAt (${campaignEndsAt}) — yok sayıldı`);
      }

      await db
        .update(table)
        .set({
          ...rest,
          ...(features ? { features: JSON.stringify(features) } : {}),
          ...campaign,
          // "Son kontrol": verifiedAt verildiyse o gün; verilmediyse ve fiyat
          // değiştiyse uygulama anı (fiyat değişikliği = doğrulama). Fiyatı
          // değiştirmeyen kayıt tarihi ilerletmez (shared/freshness.ts).
          ...(newer(rows[0].lastVerifiedAt)
            ? { lastVerifiedAt: day }
            : !day && target !== u.expectPrice
            ? { lastVerifiedAt: new Date() }
            : {}),
          // Aynı ürünün fiyatı değiştiyse rozet + üstü çizili eski fiyat;
          // başka ürüne geçildiyse (replaces) kıyas gösterilmez.
          previousPrice: changed ? u.expectPrice : null,
          priceChanged: changed,
          priceChangeDirection: changed ? (target > u.expectPrice ? "up" : "down") : "none",
          updatedAt: new Date(),
        } as any)
        .where(eq(table.id, rows[0].id));
      if (target !== u.expectPrice) {
        await recordPrice({
          table: u.table,
          itemId: rows[0].id,
          operatorSlug: u.match.operatorSlug,
          name: u.set.name ?? rows[0].name,
          price: target,
          // Başka ürüne geçildiyse eski fiyat kıyas değildir
          previousPrice: u.replaces ? null : u.expectPrice,
          source: "data-update",
        });
      }
      console.log(`[bootstrap] veri güncellemesi uygulandı: ${u.id}`);
      contentChanged = true;
    } else if (rows.length === 1 && rows[0].priceMonthly === target && u.set.isActive !== false) {
      // Zaten güncel (yeni kurulum güncel başlangıç verisiyle açıldı) —
      // yalnız doğrulama günü işlenir (updatedAt'e dokunulmaz)
      if (newer(rows[0].lastVerifiedAt)) {
        await db.update(table).set({ lastVerifiedAt: day }).where(eq(table.id, rows[0].id));
      }
    } else if (rows.length === 0 && (u.set.isActive === false || u.replaces)) {
      // Yeni kurulumda eski satır hiç yok — yapılacak bir şey yok
    } else if (supersededLater(u)) {
      // Aynı satır için daha yeni bir güncelleme var (yeni kurulum güncel
      // başlangıç verisiyle açıldı) — bu eski kayıt geçersiz, uyarı gereksiz
    } else {
      // Fiyat elle/taramayla değişmiş ya da satır bulunamadı — dokunma.
      // Kayıt yine "işlendi" sayılır (bir daha denenmez); atlandığı ayrıca
      // saklanır ki /api/health'te görülsün.
      skip(
        u.id,
        rows.length === 0
          ? `satır bulunamadı (${u.match.operatorSlug} / ${u.match.name})`
          : rows.length > 1
            ? `${rows.length} satır eşleşti (${u.match.operatorSlug} / ${u.match.name})`
            : `mevcut fiyat ${rows[0].priceMonthly}, beklenen ${u.expectPrice}`
      );
    }
    done.add(u.id);
  }

  const value = JSON.stringify([...done]);
  await db
    .insert(settings)
    .values({ key: KEY, value })
    .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: new Date() } });

  if (skipped.length) {
    const [old] = await db.select().from(settings).where(eq(settings.key, SKIPPED_KEY));
    let prev: SkippedUpdate[] = [];
    try {
      prev = old ? JSON.parse(old.value) : [];
    } catch {
      prev = [];
    }
    // Son 200 kayıt yeter; her kayıt yalnız bir kez atlanır (id tekildir)
    const all = JSON.stringify([...prev, ...skipped].slice(-200));
    await db
      .insert(settings)
      .values({ key: SKIPPED_KEY, value: all })
      .onConflictDoUpdate({ target: settings.key, set: { value: all, updatedAt: new Date() } });
  }
}

/** Geçmişi olmayan aktif satırlara 'baslangic' fiyat kaydı (idempotent) */
async function seedHistory() {
  const n = await seedPriceHistory();
  if (n) console.log(`[bootstrap] ${n} satır için başlangıç fiyat kaydı yazıldı`);
}

/**
 * Açılış durumu — /api/health ile tarayıcıdan okunur. Kurulumun hangi adımı
 * başarısız oldu, artık sunucu günlüğüne bakmadan görülebilir.
 */
export const bootstrapStatus: Record<string, string> = {};

/**
 * Sayaç ve ayar tablolarını GARANTİ eder (idempotent).
 *
 * Üretim veritabanı ilk kurulumda migration dışı bir yolla (ör. drizzle-kit
 * push) oluşturulduysa migrate() "tablo zaten var" hatasıyla durur ve sonraki
 * tablolar hiç oluşmaz. site_counters / visit_days yoksa ziyaretçi sayacı
 * yalnızca bellekte tutulur, her yeniden başlatmada 1.000'e döner — "sayaç
 * hiç artmıyor" belirtisinin kaynağı budur. Bu adım migrate'ten BAĞIMSIZ çalışır.
 */
export async function ensureCoreTables(): Promise<void> {
  await db.execute(sql`CREATE TABLE IF NOT EXISTS "site_counters" (
    "key" varchar(50) PRIMARY KEY NOT NULL,
    "value" integer DEFAULT 0 NOT NULL,
    "updated_at" timestamp DEFAULT now() NOT NULL
  )`);
  await db.execute(sql`CREATE TABLE IF NOT EXISTS "visit_days" (
    "day" varchar(10) PRIMARY KEY NOT NULL,
    "count" integer DEFAULT 0 NOT NULL
  )`);
  // Hız testi kaynağı (ana sayfa / test sayfası) — sonradan eklenen kolon
  await db.execute(sql`ALTER TABLE IF EXISTS "speed_tests" ADD COLUMN IF NOT EXISTS "source" varchar(20)`);
  await db.execute(sql`CREATE TABLE IF NOT EXISTS "settings" (
    "key" varchar(60) PRIMARY KEY NOT NULL,
    "value" text NOT NULL,
    "updated_at" timestamp DEFAULT now() NOT NULL
  )`);
  // Rehber yazıları — drizzle/migrations/0000_eminent_husk.sql ile BİREBİR.
  // Tablo yoksa getPosts boş döner, rehber sayfaları ve sitemap satırları kaybolur.
  await db.execute(sql`CREATE TABLE IF NOT EXISTS "blog_posts" (
    "id" serial PRIMARY KEY NOT NULL,
    "title" varchar(300) NOT NULL,
    "slug" varchar(300) NOT NULL,
    "excerpt" text,
    "content" text NOT NULL,
    "category" varchar(50) NOT NULL,
    "tags" text,
    "cover_image" varchar(500),
    "author" varchar(100) DEFAULT 'Editör',
    "is_published" boolean DEFAULT false NOT NULL,
    "view_count" integer DEFAULT 0,
    "created_at" timestamp DEFAULT now() NOT NULL,
    "updated_at" timestamp DEFAULT now() NOT NULL,
    CONSTRAINT "blog_posts_slug_unique" UNIQUE("slug")
  )`);
  // Doğrulama günü ("Son kontrol") ve açık kampanya bitişi — ekleyici kolonlar
  await db.execute(sql`ALTER TABLE IF EXISTS "packages" ADD COLUMN IF NOT EXISTS "last_verified_at" timestamp`);
  await db.execute(sql`ALTER TABLE IF EXISTS "mobile_tariffs" ADD COLUMN IF NOT EXISTS "last_verified_at" timestamp`);
  await db.execute(sql`ALTER TABLE IF EXISTS "packages" ADD COLUMN IF NOT EXISTS "campaign_ends_at" timestamp`);
  await db.execute(sql`ALTER TABLE IF EXISTS "mobile_tariffs" ADD COLUMN IF NOT EXISTS "campaign_ends_at" timestamp`);
  // Fiyat geçmişi (yalnız eklenir) — yazan/okuyan: server/priceHistory.ts
  await db.execute(sql`CREATE TABLE IF NOT EXISTS "price_history" (
    "id" serial PRIMARY KEY NOT NULL,
    "item_table" text NOT NULL,
    "item_id" integer NOT NULL,
    "operator_slug" text NOT NULL,
    "name" text NOT NULL,
    "price" integer NOT NULL,
    "previous_price" integer,
    "source" text NOT NULL,
    "changed_at" timestamp DEFAULT now() NOT NULL
  )`);
  await db.execute(
    sql`CREATE INDEX IF NOT EXISTS "price_history_item_idx" ON "price_history" ("item_table", "item_id", "changed_at")`
  );
  await db.execute(
    sql`CREATE INDEX IF NOT EXISTS "price_history_operator_idx" ON "price_history" ("operator_slug", "changed_at")`
  );
}

/**
 * Her adım AYRI denenir: eskiden tek try bloğundaydı ve migrate() hata
 * verince veri yükleme, fiyat güncellemeleri ve tablo garantisi sessizce
 * atlanıyordu.
 */
async function step(name: string, fn: () => Promise<void>) {
  try {
    await fn();
    bootstrapStatus[name] = "ok";
  } catch (err) {
    const msg = (err as Error).message;
    // "Tablo zaten var" = veritabanı migration dışı kurulmuş; sorun değil,
    // eksik tablolar bir sonraki adımda (ensureCoreTables) tamamlanır.
    // 42P07 = duplicate_table (PostgreSQL); drizzle asıl hatayı `cause`'ta taşır
    const code = (err as any)?.cause?.code ?? (err as any)?.code;
    const exists = name === "migrate" && code === "42P07";
    bootstrapStatus[name] = exists ? "atlandı (tablolar zaten var)" : `hata: ${msg.split("\n")[0].slice(0, 200)}`;
    if (exists) console.warn(`[bootstrap] ${name}: tablolar zaten var — eksikler ayrıca tamamlanıyor`);
    else console.error(`[bootstrap] ${name} hatası:`, msg);
  }
}

/**
 * Yalnız ŞEMA adımları (migrate + ensureCoreTables) — hızlı ve idempotent.
 *
 * server/index.ts bunu dinlemeye başlamadan ÖNCE (süre sınırıyla) bekler:
 * yeni sütunlar (last_verified_at, campaign_ends_at) eklenmeden gelen ilk
 * isteklerde /api/packages 500 vermesin. Söz bir kez üretilir; bootstrap()
 * aynı sözü bekler, adımlar iki kez ÇALIŞMAZ.
 */
let schemaPromise: Promise<void> | null = null;
export function bootstrapSchema(): Promise<void> {
  if (!process.env.DATABASE_URL) return Promise.resolve();
  schemaPromise ??= (async () => {
    await step("migrate", migrate);
    await step("tablolar", ensureCoreTables);
  })();
  return schemaPromise;
}

export async function bootstrap(): Promise<void> {
  if (!process.env.DATABASE_URL) {
    console.warn("[bootstrap] DATABASE_URL yok — kurulum atlandı");
    bootstrapStatus.database = "yapılandırılmamış";
    return;
  }

  // Şema adımları (çoğunlukla açılışta zaten tamamlandı — bkz. bootstrapSchema)
  await bootstrapSchema();
  await step("baslangicVerisi", seedIfEmpty);
  await step("rehberYazilari", addMissingPosts);
  await step("rehberGuncelleme", refreshSeedPosts);
  // Güncellemelerden ÖNCE: bu açılışta değişecek fiyatın eski hâli de geçmişe girsin
  await step("fiyatGecmisi", seedHistory);
  // Güncellemelerden ÖNCE: yalnız ESKİ kuralın durumu taşınsın
  await step("sonKontrolDevri", backfillCheckedAt);
  await step("fiyatGuncellemeleri", applyDataUpdates);
  bootstrapStatus.zaman = new Date().toISOString();

  // Fiyat veya yazı değiştiyse Bing/Yandex'e bildir (IndexNow). Yeni sürüm
  // trafiği devralana kadar beklenir: arama motoru anahtar dosyasını ve
  // sayfaları CANLI siteden okur.
  if (contentChanged) {
    const t = setTimeout(async () => {
      try {
        const { pingIndexNow } = await import("./seo/indexnow");
        const { sitemapEntries } = await import("./seo/sitemap");
        const r = await pingIndexNow((await sitemapEntries()).map((e) => e.loc));
        bootstrapStatus.indexNow = r.error ? `gönderilmedi: ${r.error}` : `${r.sent} adres, HTTP ${r.status}`;
      } catch (err) {
        bootstrapStatus.indexNow = `hata: ${(err as Error).message}`;
      }
    }, 2 * 60 * 1000);
    t.unref?.();
  }
}
