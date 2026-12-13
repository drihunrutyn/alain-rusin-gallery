export const routeMetadata: Record<string, { title: string; description: string }> = {
  "/how-to-buy": { title: "Как купить и доставка — A Rusin", description: "Заявка, бронь 48 часов без предоплаты, оплата СБП или по счёту с чеком самозанятого и доставка СДЭК в жёстком коробе." },
  "/": {
    title: "Алексей Русин (Alain Rusin) — Абстрактный реализм",
    description: "Диалог между строгой графикой и эмоциональной стихией живописи.",
  },
  "/gallery": {
    title: "Каталог работ — A Rusin",
    description: "Акватика, Тихая жизнь, Цветы Ириды, Северная Пальмира.",
  },
  "/about": {
    title: "О художнике Алексее Русине — A Rusin",
    description: "Алексей Русин (Alain Rusin) — художник и средовой дизайнер, Санкт-Петербург.",
  },
  "/media": {
    title: "Выставки и пресса — A Rusin",
    description: "Интервью, мои статьи, СМИ обо мне, выставки.",
  },
  "/b2b": {
    title: "Галереям и дизайнерам — A Rusin",
    description: "Галереям и кураторам — выставочные проекты и актуальный кураторский каталог.",
  },
  "/privacy": {
    title: "Персональные данные — A Rusin",
    description: "Согласие на обработку персональных данных.",
  },
};

import { contacts, type ArtworkData } from "./gallery";
import { artworkPath, seriesPath } from "./catalog-identity";
import type { PublicSnapshot } from "./public-data";

routeMetadata["/journal"] = { title: "Журнал — A Rusin", description: "Авторские статьи художника Алексея Русина о живописи, пастели, натюрморте и архитектуре Петербурга." };
const clean = (text: string) => text.replace(/\s+/gu, " ").trim();
const clip = (text: string, max: number) => {
  if (text.length <= max) return text;
  const n = text.lastIndexOf(" ", max - 1);
  return `${text.slice(0, n > max * 0.65 ? n : max - 1).trimEnd()}…`;
};
const finish = (text: string, context: string) => {
  const v = clip(clean(text), 200);
  return v.length >= 150 ? v : clip(`${v} ${context}`, 200);
};
function artworkDescription(a: ArtworkData, series: string) {
  const label = `${clip(clean(a.technique || "Авторская живопись"), 78)}, ${a.dimensions}; оригинал, сертификат подлинности.`;
  let intro = clean(a.description || `«${a.title}» — работа Алексея Русина из серии «${series}».`);
  if (intro.length + label.length < 149) intro += ` Работа из серии «${series}»: живопись Алексея Русина, Санкт-Петербург.`;
  intro = clip(intro, 199 - label.length);
  const joined = `${intro}${/[.!?…]$/.test(intro) ? "" : "."} ${label}`;
  return joined.length >= 150 ? joined : finish(joined, "В каталоге представлены фотография работы, сведения об оформлении и другие произведения из этой серии.");
}
export function pageMetadata(path: string, data: PublicSnapshot, site: string, asset: (path: string) => string = v => v) {
  const route = path.replace(/\/+$/, "") || "/";
  const [section, slug] = route.slice(1).split("/");
  const a = section === "artwork" ? data.artworks.find(a => a.slug === slug) : undefined;
  const series = data.series.find(s => s.slug === (a?.series || (section === "series" ? slug : undefined)));
  const article = section === "journal" && slug ? data.content.find(c => c.type === "article" && c.slug === slug) : undefined;
  const known = routeMetadata[route];
  const seriesPage = !a && section === "series" && series;
  const fallback = "/images/og.jpg";
  const person = { "@type": "Person", name: "Алексей Русин", alternateName: "Alain Rusin", url: site + "/", sameAs: contacts.filter(c => c.label !== "WhatsApp").map(c => c.href) };
  const abs = (p: string) => new URL(asset(p), site).href;
  const canonical = site + (route === "/" ? "/" : route + "/");
  const title = a ? `${clip(clean(a.title), 56)} — A Rusin` : seriesPage ? `${clip(clean(series.title), 44)} — картины Алексея Русина` : article ? `${clip(clean(article.title), 56)} — A Rusin` : known?.title ?? "Страница не найдена — A Rusin";
  const desc = a ? (a.status === "private" ? `${a.title} — в частной коллекции. ${a.technique}, ${a.dimensions}. A Rusin — галерея.` : a.status === "sold" ? `${a.title} — продана. ${a.technique}, ${a.dimensions}. A Rusin — галерея.` : a.status === "reserved" && (a as { reservedUntil?: string | null }).reservedUntil ? `${a.title} — забронировано до ${String((a as { reservedUntil?: string | null }).reservedUntil).slice(8, 10)}.${String((a as { reservedUntil?: string | null }).reservedUntil).slice(5, 7)}. ${a.technique}, ${a.dimensions}. A Rusin — галерея.` : artworkDescription(a, series?.title ?? a.series)) : seriesPage ? finish(`${series.description} Серия «${series.title}» — оригинальные картины Алексея Русина.`, "В галерее представлены работы серии с фотографиями, годом создания, размерами, техникой и каталожными номерами.") : article ? finish(article.description || `«${article.title}» — авторская публикация в журнале Алексея Русина.`, "В журнале художник рассказывает о своём творческом процессе, работе с пастелью и источниках вдохновения.") : finish(known?.description ?? "Запрошенная страница не найдена.", "На сайте галереи Алексея Русина — оригинальная живопись, авторские серии, выставки, журнал и подробные сведения о работах.");
  const leadImage = a?.imageUrl || (seriesPage ? series.coverUrl || data.artworks.find(w => w.series === series.slug)?.imageUrl : undefined) || article?.coverUrl || article?.imageUrl || (route === "/about" ? data.artist?.portraitUrl || "/images/artist-portrait.jpg" : route === "/b2b" || route === "/" ? "/images/hero-triptych.jpg" : route === "/journal" ? data.content.find(c => c.type === "article" && (c.coverUrl || c.imageUrl))?.coverUrl || data.content.find(c => c.type === "article" && c.imageUrl)?.imageUrl : undefined) || fallback;
  const key = a ? a.slug : seriesPage ? `series-${series.slug}` : article ? `journal-${article.slug}` : route === "/" ? "home" : route.slice(1).replace(/\//g, "-");
  const reserved = new Set([...Object.keys(routeMetadata).map(r => r === "/" ? "home" : r.slice(1)), "404", ...data.series.map(s => `series-${s.slug}`), ...data.content.flatMap(c => c.slug ? [`journal-${c.slug}`] : [])]);
  let ogKey = key;
  if (a && reserved.has(key)) {
    const used = new Set([...reserved, ...data.artworks.map(w => w.slug)]);
    ogKey = `artwork-${key}`;
    while (used.has(ogKey)) ogKey = `artwork-${ogKey}`;
  }
  const imageName = `${ogKey}-1200x630.jpg`;
  const image = abs(`/images/og/${imageName}`);
  const size = data.imageSizes?.[leadImage];
  const imageObject = { "@type": "ImageObject", contentUrl: abs(leadImage), ...(size ?? {}) };
  const breadcrumbs = a && series ? [["Каталог", site + "/gallery/"], [series.title, site + seriesPath(series.slug)], [a.title, site + artworkPath(a.slug)]] : [];
  const validPrice = a && a.status === "available" && !a.priceOnRequest && Number.isSafeInteger(a.price) && a.price >= 0;
  const schema = a ? { "@context": "https://schema.org", "@graph": [
    { "@type": "VisualArtwork", name: a.title, description: desc, image: imageObject, artMedium: a.technique, dateCreated: String(a.year), artist: person, identifier: a.catalogNumber, url: canonical,
      ...(validPrice ? { offers: { "@type": "Offer", price: a.price, priceCurrency: "RUB", availability: "https://schema.org/InStock", url: canonical } } : {}) },
    { "@type": "BreadcrumbList", itemListElement: breadcrumbs.map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) },
  ] } : route === "/" || route === "/about" ? { "@context": "https://schema.org", ...person } : undefined;
  return { title, description: desc, canonical, type: a || article ? "article" : "website", leadImage, imageName, image, schema, artworkId: a?.id, exists: !!(a || seriesPage || article || known), lastmod: a?.updatedAt || (seriesPage ? series.updatedAt : article?.updatedAt) || undefined };
}
export const socialTags = (meta: ReturnType<typeof pageMetadata>) => ({
  "og:site_name": "A Rusin — галерея", "og:locale": "ru_RU", "og:type": meta.type, "og:url": meta.canonical,
  "og:title": meta.title, "og:description": meta.description, "og:image": meta.image, "og:image:width": "1200", "og:image:height": "630", "og:image:alt": meta.title,
  "twitter:card": "summary_large_image", "twitter:title": meta.title, "twitter:description": meta.description, "twitter:image": meta.image,
});
