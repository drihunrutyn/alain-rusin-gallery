import { galleryOrigin } from "../../shared/site";

export const publicSiteUrl = (import.meta.env.VITE_PUBLIC_SITE_URL || galleryOrigin).replace(/\/$/, "");
export const adminSiteUrl = (import.meta.env.VITE_ADMIN_SITE_URL || "https://alain-rusin.onrender.com").replace(/\/$/, "");
export const routerBase = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");
export function assetUrl(value: string) {
  if (!value.startsWith("/") || value.startsWith("//") || (routerBase && value.startsWith(routerBase + "/"))) return value;
  return routerBase + value;
}
export function requestLinks(title: string, dimensions: string, contact: string, name = "", message = "", email = "telnov.aleosch@yandex.ru") {
  const text = title
    ? `Здравствуйте, Алексей! Меня интересует картина "${title}" (${dimensions}).${contact ? ` Мой контакт: ${contact}` : ""}`
    : `Здравствуйте, Алексей! Мой контакт: ${contact}`;
  const body = text + (name ? `\nИмя: ${name}` : "") + (message ? `\n${message}` : "");
  return {
    body,
    telegram: `https://t.me/a_rusin_ru?text=${encodeURIComponent(body)}`,
    whatsapp: `https://wa.me/79247131704?text=${encodeURIComponent(body)}`,
    mail: `mailto:${email}?subject=${encodeURIComponent(title ? `Заявка на картину: ${title}` : "Запрос — Alain Rusin")}&body=${encodeURIComponent(body + "\n\nАлексей Русин · @a_rusin_ru")}`,
    vk: `https://vk.me/a_rusin_ru?text=${encodeURIComponent(body)}`,
  };
}
