import { mkdir, readFile, writeFile, rm, access } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "vite";
import { readPublicSnapshot, snapshotHash } from "./public-snapshot";
import { galleryOrigin } from "../src/shared/site";
import sharp from "sharp";
import { artworkPath, seriesPath, journalPath } from "../src/shared/catalog-identity";
import { pageMetadata, routeMetadata, socialTags } from "../src/shared/metadata";
import type { PublicSnapshot } from "../src/shared/public-data";

const root = path.resolve(import.meta.dirname, "../../..");
const web = path.join(root, "packages/web");
const out = path.join(root, "out");
const staging = path.join(root, ".build");
const serverBuild = path.join(web, ".build/ssr");
const base = process.env.VITE_BASE_PATH || "/";
if (!/^\/(?:[A-Za-z0-9._-]+\/)*$/.test(base)) throw new Error("VITE_BASE_PATH must start and end with / and contain safe path segments");
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required: static build reads the live catalog, never substitutes seed data");
const site = (process.env.PUBLIC_SITE_URL || galleryOrigin).replace(/\/$/, "");
if (new URL(site).protocol !== "https:") throw new Error("PUBLIC_SITE_URL must use HTTPS");
process.env.VITE_BASE_PATH = base;
process.env.PUBLIC_SITE_URL = site;

// Reads only public tables/keys. A workflow builds exactly the snapshot whose hash it checked.
const snapshot: PublicSnapshot = process.argv.includes("--from-snapshot") ? JSON.parse(await readFile(path.join(staging, "snapshot.json"), "utf8")) : await readPublicSnapshot();
await mkdir(staging, { recursive: true });
await writeFile(path.join(staging, "snapshot.json"), JSON.stringify(snapshot).replace(/</g, "\\u003c"));
await writeFile(path.join(staging, "snapshot.sha256"), snapshotHash(snapshot));
if (process.argv.includes("--snapshot-only")) {
  console.log(`Validated public snapshot: ${snapshot.artworks.length} works, ${snapshot.series.length} series.`);
  process.exit(0);
}
const imagePaths = new Set([
  ...snapshot.artworks.filter((a) => !a.archived).map(a => a.imageUrl),
  ...snapshot.content.flatMap(c => [c.imageUrl, c.coverUrl]),
  ...snapshot.series.map(s => s.coverUrl),
  ...snapshot.rooms.map(r => r.imageUrl),
  snapshot.artist?.portraitUrl || "",
].filter(Boolean));
for (const image of ["/images/og.jpg", "/images/artist-portrait.jpg", "/images/hero-triptych.jpg", "/images/seeds/aquatika.jpg", "/images/logo.png"]) imagePaths.add(image);
snapshot.imageSizes = {};
for (const image of imagePaths) {
  const file = path.join(web, "public", image);
  await access(file);
  const { autoOrient } = await sharp(file).metadata();
  snapshot.imageSizes[image] = { width: autoOrient.width, height: autoOrient.height };
}
await writeFile(path.join(staging, "snapshot.json"), JSON.stringify(snapshot).replace(/</g, "\\u003c"));
// Do not destroy the previous successful out until the database snapshot validates.
await rm(out, { recursive: true, force: true });
await build({ root: web, configFile: path.join(web, "vite.config.ts"), mode: "static", build: { outDir: out, emptyOutDir: true } });
await build({ root: web, configFile: path.join(web, "vite.config.ts"), mode: "static", build: {
  ssr: path.join(web, "src/web/static-render.tsx"), outDir: serverBuild, emptyOutDir: true,
  rollupOptions: { output: { entryFileNames: "render.mjs" } },
} });
const { render } = await import(pathToFileURL(path.join(serverBuild, "render.mjs")).href);
const template = await readFile(path.join(out, "index.html"), "utf8");
const escape = (v: string) => v.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const trim = (route: string) => route.replace(/\/$/, "");
const routes = [...Object.keys(routeMetadata), ...snapshot.artworks.filter((a) => !a.archived).map(a => trim(artworkPath(a.slug))),
  ...snapshot.series.map(s => trim(seriesPath(s.slug))),
  ...snapshot.content.flatMap(c => c.type === "article" && c.slug ? [trim(journalPath(c.slug))] : [])];
const asset = (v: string) => base + v.replace(/^\//, "");
const abs = (v: string) => new URL(asset(v), site).href;
const json = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c");
const tags = (meta: ReturnType<typeof pageMetadata>) => Object.entries(socialTags(meta)).map(([k, v]) => `<meta ${k.startsWith("twitter:") ? "name" : "property"}="${k}" content="${escape(v)}">`).join("");
await mkdir(path.join(out, "images/og"), { recursive: true });
const sitemap: string[] = [];
const ogFiles = new Map<string, string>();
for (const route of [...routes, "/404"]) {
  const meta = pageMetadata(route, snapshot, site, asset);
  // Artwork files retain the requested bare slug; avoid collisions with a reserved landing name.
  if (ogFiles.has(meta.imageName) && ogFiles.get(meta.imageName) !== meta.leadImage) throw new Error(`Conflicting Open Graph image: ${meta.imageName}`);
  ogFiles.set(meta.imageName, meta.leadImage);
  await sharp(path.join(web, "public", meta.leadImage)).autoOrient().resize(1200, 630, { fit: "cover", position: "centre" }).jpeg({ quality: 86 }).toFile(path.join(out, "images/og", meta.imageName));
  const extra = `<link rel="canonical" href="${escape(meta.canonical)}">${tags(meta)}${route === "/404" ? '<meta name="robots" content="noindex">' : ""}${meta.schema ? `<script type="application/ld+json" id="page-jsonld">${json(meta.schema)}</script>` : ""}`;
  const html = template.replace(/<title>.*?<\/title>/, () => `<title>${escape(meta.title)}</title>`)
    .replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${escape(meta.description)}">`)
    .replace(/<meta property="og:image"[^>]*>/, "")
    .replace('</head>', () => extra + '</head>')
    .replace('<div id="root"></div>', () => `<div id="root">${render(route)}</div>`);
  const file = route === "/404" ? path.join(out, "404.html") : path.join(out, route.slice(1), "index.html");
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, html);
  if (route !== "/404") sitemap.push(`<url><loc>${escape(meta.canonical)}</loc>${meta.lastmod ? `<lastmod>${escape(new Date(meta.lastmod).toISOString())}</lastmod>` : ""}<image:image><image:loc>${escape(abs(meta.leadImage))}</image:loc></image:image></url>`);
}
for (const work of snapshot.artworks) {
  const meta = pageMetadata(artworkPath(work.slug), snapshot, site, asset);
  const dest = escape(meta.canonical);
  const dir = path.join(out, "artwork", work.id);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "index.html"), `<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>${escape(meta.title)}</title><meta name="description" content="${escape(meta.description)}"><link rel="canonical" href="${dest}"><meta http-equiv="refresh" content="0; url=${dest}">${tags(meta)}<script>location.replace(${json(meta.canonical)})</script></head><body><a href="${dest}">${escape(work.title)}</a></body></html>`);
}
await writeFile(path.join(out, ".nojekyll"), "");
await writeFile(path.join(out, "robots.txt"), `User-agent: *\nAllow: /\nDisallow: ${base}admin\nSitemap: ${site}/sitemap.xml\n`);
await writeFile(path.join(out, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${sitemap.join("")}</urlset>`);
console.log(`Static storefront ready: ${routes.length} public routes, ${snapshot.artworks.length} UUID redirects. Admin not exported.`);
