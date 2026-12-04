import { useEffect } from "react";
import { useLocation } from "wouter";
import { pageMetadata, socialTags } from "../../shared/metadata";
import { usePublicData } from "../public-data";
import { assetUrl, publicSiteUrl } from "../lib/site";
import { client } from "../lib/api";
export function PageMetadata() {
  const [path] = useLocation();
  const data = usePublicData();
  useEffect(() => {
    window.scrollTo(0, 0);
    const meta = pageMetadata(path, data, publicSiteUrl, assetUrl);
    document.title = meta.title;
    for (const [key, value] of Object.entries({ description: meta.description, ...socialTags(meta) })) {
      const attr = key.startsWith("og:") ? "property" : "name";
      const el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`) || document.createElement("meta");
      el.setAttribute(attr, key);
      el.content = value;
      if (!el.isConnected) document.head.append(el);
    }
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]') || document.createElement("link");
    canonical.rel = "canonical";
    canonical.href = meta.canonical;
    if (!canonical.isConnected) document.head.append(canonical);
    document.querySelector('#page-jsonld')?.remove();
    if (meta.schema) {
      const script = document.createElement("script");
      script.id = "page-jsonld";
      script.type = "application/ld+json";
      script.textContent = JSON.stringify(meta.schema).replace(/</g, "\\u003c");
      document.head.append(script);
    }
    if (meta.exists) void client.gallery.view({ route: path, artworkId: meta.artworkId }).catch(() => {});
  }, [path, data]);
  return null;
}
