const ru = Object.fromEntries([..."абвгдеёжзийклмнопрстуфхцчшщъыьэюя"].map((c, i) => [c, "a b v g d e yo zh z i y k l m n o p r s t u f kh ts ch sh shch _ y _ e yu ya".split(" ")[i]!.replace("_", "")]));
export function slugStem(title: string): string {
  return [...title.normalize("NFC").toLowerCase()].map(c => ru[c] ?? c).join("")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "rabota";
}
function truncate(stem: string, limit: number) {
  if (stem.length <= limit) return stem;
  const n = stem.lastIndexOf("-", limit);
  return stem.slice(0, n > 0 ? n : limit);
}
export function allocateSlug(title: string, taken: ReadonlySet<string>): string {
  const stem = slugStem(title);
  for (let i = 1; ; i++) {
    const suffix = i === 1 ? "" : `-${i}`;
    const candidate = truncate(stem, 60 - suffix.length) + suffix;
    if (!taken.has(candidate)) return candidate;
  }
}
export const originalSeries = {
  aquatica: ["akvatika", "AQ"], quiet_life: ["tikhaya-zhizn", "TL"], iris_flowers: ["tsvety-iridy", "CI"],
  northern_palmyra: ["severnaya-palmyra", "SP"], memoria: ["sledy-stranstviy", "SS"],
} as const;
export const catalogNumber = (prefix: string, year: number, sequence: number) => `${prefix}-${year}-${String(sequence).padStart(2, "0")}`;
export function seriesPrefix(slug: string, taken: ReadonlySet<string>) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const letters = slug.toUpperCase().replace(/[^A-Z]/g, "");
  const preferred = letters.slice(0, 2);
  if (preferred.length === 2 && !taken.has(preferred)) return preferred;
  for (const a of alphabet) for (const b of alphabet) if (!taken.has(a + b)) return a + b;
  throw new Error("Исчерпаны двухбуквенные префиксы серий");
}
export const artworkPath = (slug: string) => `/artwork/${slug}/`;
export const seriesPath = (slug: string) => `/series/${slug}/`;
export const journalPath = (slug: string) => `/journal/${slug}/`;
