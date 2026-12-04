import { z } from "zod";
import { imageInput } from "./images";

export const seriesInput = z.object({
  id: z.number().int().positive().optional(),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(60),
  title: z.string().trim().min(1).max(300),
  description: z.string().max(10000).default(""),
  coverUrl: imageInput.default(""),
  sortOrder: z.number().int().min(0).max(100000).default(0),
  archived: z.boolean().default(false),
});
export const seriesSaveInput = seriesInput.partial({ slug: true });
export type SeriesData = z.infer<typeof seriesInput> & { id: number; createdAt: number; updatedAt: string };
export const visibleSeries = (rows: SeriesData[]) => rows.filter(s => !s.archived).sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
export const catalogOrder = <T extends { series: string }>(works: T[], rows: SeriesData[]) => visibleSeries(rows).flatMap(s => works.filter(a => a.series === s.slug));
