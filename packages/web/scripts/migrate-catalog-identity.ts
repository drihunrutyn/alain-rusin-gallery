import { createClient, type InStatement } from "@libsql/client";
import { copyFile, access } from "node:fs/promises";
import { resolve } from "node:path";
import { allocateSlug, catalogNumber, originalSeries, seriesPrefix } from "../src/shared/catalog-identity";
import { dimensionsPattern, formatDimensions } from "../src/shared/gallery";

type Work = { id: string; title: string; series: string; dimensions: string; image_url: string; year: number; price: number; status: string; created_at: string };
type Series = { id: number; title: string; slug: string; created_at: number };
type Content = { id: string; title: string; type: string; created_at: string };
const args = process.argv.slice(2);
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
const client = createClient({ url: process.env.DATABASE_URL, authToken: process.env.DATABASE_MIGRATION_AUTH_TOKEN || process.env.DATABASE_AUTH_TOKEN });
const publicRoot = resolve(import.meta.dirname, "../public");
const queries = ["SELECT id,title,series,dimensions,image_url,year,price,status,created_at FROM artworks ORDER BY created_at,id", "SELECT id,title,slug,created_at FROM series ORDER BY id", "SELECT id,title,type,created_at FROM content ORDER BY created_at,id"];
const readSql = async (suffix = "") => (await Bun.file(new URL(`../drizzle/0003_catalog_identity${suffix}.sql`, import.meta.url)).text()).split("--> statement-breakpoint").map(v => v.trim()).filter(Boolean);
const run = (sql: string, ...args: (string | number | null)[]): InStatement => ({ sql, args });
const imageFile = (url: string) => {
  if (!/^\/images\/(?:[a-z0-9_-]+\/)*[a-z0-9_.-]+\.jpg$/i.test(url)) throw new Error(`Unexpected image path: ${url}`);
  return resolve(publicRoot, "." + url);
};
const before = await readSql();
const after = await readSql("_constraints");
const tx = args.includes("--apply") ? await client.transaction("write") : null;
try {
  const catalogs = [];
  for (const query of queries) catalogs.push((await (tx ?? client).execute(query)).rows.map(r => ({ ...r })));
  const [works, series, content] = catalogs as unknown as [Work[], Series[], Content[]];
  const seriesMap = new Map<string, { slug: string; prefix: string }>();
  const reservedSlugs = new Set<string>(Object.values(originalSeries).map(s => s[0]));
  const prefixes = new Set<string>(Object.values(originalSeries).map(s => s[1]));
  const changes: InStatement[] = [];
  for (const s of series) {
    const [slug, prefix] = originalSeries[s.slug as keyof typeof originalSeries] || (() => {
      const slug = allocateSlug(s.title, reservedSlugs);
      return [slug, seriesPrefix(slug, prefixes)];
    })();
    reservedSlugs.add(slug);
    prefixes.add(prefix);
    seriesMap.set(s.slug, { slug, prefix });
    changes.push(run("UPDATE series SET slug=?, catalog_prefix=?, updated_at=? WHERE id=?", slug, prefix, new Date(s.created_at * 1000).toISOString(), s.id));
  }
  for (const prefix of prefixes) changes.push(run("INSERT INTO series_prefixes(prefix) VALUES(?)", prefix));
  const taken = new Set<string>();
  const sequences = new Map<string, number>();
  const mappings = [];
  for (const w of works) {
    const s = seriesMap.get(w.series);
    if (!s) throw new Error(`Unknown series ${w.series} for ${w.id}`);
    const slug = allocateSlug(w.title, taken);
    taken.add(slug);
    const key = `${s.prefix}-${w.year}`;
    const sequence = (sequences.get(key) || 0) + 1;
    sequences.set(key, sequence);
    const number = catalogNumber(s.prefix, w.year, sequence);
    const dimensions = formatDimensions(w.dimensions).replace(/^(\d{1,3}×\d{1,3})$/, "$1 см");
    if (!dimensionsPattern.test(dimensions) || !Number.isSafeInteger(w.price) || w.price < 0) throw new Error(`Invalid label data: ${w.id}`);
    const request = w.id === "2a753948-64d0-4c0e-931c-757cfc73bab5" || w.price === 0;
    const imageUrl = w.image_url.startsWith("/images/uploads/") ? `/images/uploads/${slug}.jpg` : w.image_url;
    if (imageUrl !== w.image_url) {
      const [oldFile, newFile] = [imageFile(w.image_url), imageFile(imageUrl)];
      if (args.includes("--prepare-images")) {
        try { await copyFile(oldFile, newFile, 1); } catch (e) { if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e; }
      }
      if (tx || args.includes("--prepare-images")) {
        await access(newFile);
        if (!Buffer.from(await Bun.file(oldFile).arrayBuffer()).equals(Buffer.from(await Bun.file(newFile).arrayBuffer()))) throw new Error(`Image mismatch: ${imageUrl}`);
      }
    }
    changes.push(run("UPDATE artworks SET slug=?,catalog_number=?,series=?,price_on_request=?,dimensions=?,image_url=?,updated_at=? WHERE id=?", slug, number, s.slug, Number(request), dimensions, imageUrl, w.created_at, w.id));
    mappings.push({ id: w.id, slug, number, series: s.slug, dimensions, priceOnRequest: request, status: w.status, imageUrl });
  }
  for (const [key, sequence] of sequences) {
    const [prefix, year] = key.split("-");
    changes.push(run("INSERT INTO catalog_counters(prefix,year,sequence) VALUES(?,?,?)", prefix!, Number(year), sequence));
  }
  taken.clear();
  for (const c of content) {
    const slug = c.type === "article" ? allocateSlug(c.title, taken) : null;
    if (slug) taken.add(slug);
    changes.push(run("UPDATE content SET slug=?,updated_at=? WHERE id=?", slug, c.created_at, c.id));
  }
  if (tx) {
    await tx.batch([...before, ...changes, ...after]);
    await tx.commit();
  }
  console.log(JSON.stringify(mappings, null, 2));
} catch (error) {
  if (tx && !tx.closed) await tx.rollback();
  throw error;
} finally {
  client.close();
}
