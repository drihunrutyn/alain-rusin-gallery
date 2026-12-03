import { z } from "zod";
import { award } from "./gallery";
import { isPublicImagePath } from "./images";

const line = (max: number) => z.string().trim().min(1).max(max);
const entryId = z.string().regex(/^[a-zA-Z0-9_-]{1,60}$/);
const https = z.string().max(500).refine(value => {
  if (!value) return true;
  try { const url = new URL(value); return url.protocol === "https:" && !!url.hostname && !url.username && !url.password; } catch { return false; }
}, "Укажите HTTPS-ссылку");
export const artistInput = z.object({
  name: line(100), latinName: line(100), city: line(100),
  portraitUrl: z.string().max(500).refine(isPublicImagePath, "Укажите JPG из репозитория"),
  behanceUrl: https, awardLine: z.string().trim().max(600), homeLead: z.string().trim().max(1000),
  aboutParagraphs: z.array(line(2000)).max(20),
  cvMilestones: z.array(z.object({ id: entryId, year: line(40), title: line(250), detail: z.string().trim().max(450) })).max(40),
  materialHighlights: z.array(z.object({ id: entryId, label: line(120), detail: line(900) })).max(15),
  curatorialStatement: z.array(line(1800)).max(15),
}).refine(p => [p.cvMilestones, p.materialHighlights].every(rows => new Set(rows.map(r => r.id)).size === rows.length), "Повторяющиеся идентификаторы");
export type ArtistProfile = z.infer<typeof artistInput>;
export const artistSettingKey = "public_artist_profile_v1";

export const aboutParagraphs = [
  "Алексей Русин (Alain Rusin) — художник и средовой дизайнер из Санкт-Петербурга. Мой путь — постоянный диалог двух миров: точного языка архитектурной графики и эмоциональной стихии живописи.",
  "Пройдя через глубокое изучение академического реализма, я пришёл к собственной манере — абстрактному реализму: предмет и пространство остаются узнаваемыми, но пропускаются через призму личного впечатления, игры света и внутреннего чувства формы.",
  "Опыт средового дизайнера даёт особое отношение к масштабу, фактуре стены и свету в помещении: каждая работа задумывается не как изолированный лист, а как живой цветовой и ритмический акцент реального пространства.",
  "Мои художественные проводники — Николай Фешин и французские импрессионисты, соединявшие смелый, почти осязаемый мазок и штрих с тонкой драматургией воздуха и света.",
];

const award2026 = {
  id: "cv-2",
  year: "2026",
  title: "Лауреат премии «Золотой Трезини»",
  detail: "Бронза, серебро, специальная номинация",
};

export const cvMilestones = [
  award2026,
  {
    id: "cv-1",
    year: "2026",
    title: "Член Национального союза пастелистов",
    detail: "Профессиональное объединение художников-пастелистов России",
  },
  {
    id: "cv-3",
    year: "2025",
    title: "Лауреат премии «Золотой Трезини» (серебро / золото)",
    detail: "Государственный Эрмитаж, Санкт-Петербург",
  },
  {
    id: "cv-4",
    year: "2023",
    title: "Выставка графики и живописи «Снег, зима, гранаты!»",
    detail: "Персональная новогодняя экспозиция, Братск",
  },
  {
    id: "cv-5",
    year: "2022",
    title: "Выставка цветной графики «Дежавю»",
    detail: "Омск",
  },
  {
    id: "cv-6",
    year: "2022",
    title: "Первая персональная выставка «Краски уходящего лета»",
    detail: "Братск",
  },
];

export const materialHighlights = [
  {
    id: "mat-1",
    label: "Материалы музейного уровня",
    detail: "Сухая пастель на фактурной бумаге Pastelmat, тонированный крафт, карандаш, акрил на холсте.",
  },
  {
    id: "mat-2",
    label: "Авторское оформление",
    detail: "Деревянные и итальянские рамы с патиной, паспарту, стекло с защитой от выгорания — работы готовы к развеске.",
  },
  {
    id: "mat-3",
    label: "Провенанс и подлинность",
    detail: "Каждая оригинальная работа подписывается автором и сопровождается сертификатом подлинности.",
  },
];

export const buyerAssurances = [
  {
    title: "Готова к экспозиции",
    text: "Оригинальная работа оформлена и защищена согласно технике (рама, паспарту или подрамник).",
  },
  {
    title: "Сертификат подлинности",
    text: "Оригинал в единственном экземпляре с подписью Алексея Русина.",
  },
  {
    title: "Бережная доставка",
    text: "Надёжная жёсткая упаковка с отправкой из Санкт-Петербурга по России и миру.",
  },
  {
    title: "Примерка в СПб",
    text: "Для коллекционеров и дизайнеров в Петербурге возможен просмотр и примерка в пространстве.",
  },
];

export const curatorialStatement = [
  "Экспозиции Алексея Русина строятся вокруг напряжения между конструктивной точностью средового дизайнера и живой вибрацией сухой пастели и графики. В работах нет иллюстративности — город, вода, предметы тихой жизни и цветы работают как световые партитуры.",
  "Пять авторских серий («Акватика», «Тихая жизнь», «Цветы Ириды», «Северная Пальмира» и «Следы странствий») позволяют собирать как камерные монографические развески на 8–12 листов, так и тематические диалоги о памяти места, северном свете и архитектуре.",
];

export const defaultArtistProfile: ArtistProfile = {
  name: "Алексей Русин",
  latinName: "Alain Rusin",
  city: "Санкт-Петербург",
  portraitUrl: "/images/artist-portrait.jpg",
  behanceUrl: "https://www.behance.net/liveeasier",
  awardLine: award,
  homeLead:
    "Мой путь — постоянный диалог двух миров: точного языка графики и эмоциональной стихии живописи.",
  aboutParagraphs,
  cvMilestones,
  materialHighlights,
  curatorialStatement,
};


export function readArtistProfile(value?: string): ArtistProfile {
  if (value) {
    try {
      const profile = artistInput.parse(JSON.parse(value));
      const trezzini2026 = (row: ArtistProfile["cvMilestones"][number]) =>
        row.year === "2026" && /золотой трезини/i.test(row.title);
      const milestones = profile.cvMilestones.map(row =>
        trezzini2026(row) && /^Номинант/i.test(row.title)
          ? { ...award2026, id: row.id }
          : row,
      );
      if (!milestones.some(trezzini2026) && milestones.length < 40) {
        let id = "trezzini-2026";
        while (milestones.some(row => row.id === id)) id += "-award";
        milestones.unshift({ ...award2026, id });
      }
      const year = (value: string) => Number(value.match(/\d{4}/)?.[0] ?? 0);
      return {
        ...profile,
        awardLine: profile.awardLine === "Алексей Русин (Alain Rusin) • Лауреат архитектурной премии «Золотой Трезини» 2025 (серебро/золото, Эрмитаж) • Номинант 2026" ? award : profile.awardLine,
        cvMilestones: milestones.sort((a, b) => year(b.year) - year(a.year)),
      };
    } catch { /* Preserve the storefront if a stored draft is invalid. */ }
  }
  return defaultArtistProfile;
}
