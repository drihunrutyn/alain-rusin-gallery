export interface ScaleHint {
  widthCm: number;
  heightCm: number;
  maxSideCm: number;
  format: "A5" | "A4" | "A3" | "A2+";
  hint: string;
}

export function parseDimensionsCm(dimensions: string): { widthCm: number; heightCm: number } | null {
  const match = /(\d{1,3})\s*[xх×]\s*(\d{1,3})/iu.exec(dimensions);
  if (!match) return null;
  const widthCm = Number(match[1]);
  const heightCm = Number(match[2]);
  if (!Number.isFinite(widthCm) || !Number.isFinite(heightCm) || widthCm <= 0 || heightCm <= 0) {
    return null;
  }
  return { widthCm, heightCm };
}

export function getScaleHint(dimensions: string): ScaleHint | null {
  const parsed = parseDimensionsCm(dimensions);
  if (!parsed) return null;
  const maxSideCm = Math.max(parsed.widthCm, parsed.heightCm);

  if (maxSideCm <= 21) {
    return {
      ...parsed,
      maxSideCm,
      format: "A5",
      hint: "Формат А5 — для рабочего стола или серии из 2–3 работ",
    };
  }
  if (maxSideCm <= 30) {
    return {
      ...parsed,
      maxSideCm,
      format: "A4",
      hint: "Формат А4 — лист для стены или пары",
    };
  }
  if (maxSideCm <= 40) {
    return {
      ...parsed,
      maxSideCm,
      format: "A3",
      hint: "А3 — самостоятельный акцент",
    };
  }
  return {
    ...parsed,
    maxSideCm,
    format: "A2+",
    hint: "А2 и крупнее — для простенка или диванной зоны",
  };
}
