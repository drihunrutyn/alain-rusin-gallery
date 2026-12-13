import { artistInput, artistSettingKey, readArtistProfile } from "../../shared/artist-profile";
import { z } from "zod";
import { eq, desc, asc, sql, max } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { db } from "../database";
import * as t from "../database/schema";
import { admin, settings, setSetting, validPassword } from "../lib/security";
import { artworkInput, artworkSaveInput, contentInput } from "../../shared/gallery";
import { series as seriesManagement } from "./series";
import { resolveEmbed } from "../../shared/embed";
import { automaticCover } from "../lib/repository-images";
import { upload as repositoryUpload } from "./upload";
import { imageInput } from "../../shared/images";
import { storeRepositoryImage } from "../lib/remote-image-import";

import { allocateSlug, catalogNumber } from "../../shared/catalog-identity";
import { artworkRow } from "../lib/artwork-row"; // adapted-by: runable

const itemId = z.object({ id: z.string().uuid() });
function safeUrl(value: string) {
  if (!value) return "";
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) throw new Error();
    return url.toString();
  } catch {
    throw new ORPCError("BAD_REQUEST", { message: "Нужна безопасная HTTPS-ссылка" });
  }
}
export const management = {
  ...seriesManagement,
  artworks: admin.handler(async () => (await db.select().from(t.artworks).orderBy(asc(t.artworks.manualOrder), desc(t.artworks.createdAt))).map(a => ({ ...a, ...artworkInput.parse(artworkRow(a)), id: a.id, price: a.price }))),
  saveArtwork: admin.input(artworkSaveInput).handler(async ({ input }) => {
    const base = `artwork-${input.id || crypto.randomUUID()}`;
    input.imageUrl = await storeRepositoryImage(input.imageUrl, base);
    input.images = await Promise.all(input.images.map(async (img, i) => ({ ...img, url: await storeRepositoryImage(img.url, `${base}-${i + 1}`) })));
    if (input.images.length) input.imageUrl = (input.images.find(img => img.kind === "main") ?? input.images[0]!).url;
    return db.transaction(async tx => {
    const { id, ...rest } = input;
    const data = { ...rest, images: JSON.stringify(rest.images) };
    const [s] = await tx.select().from(t.series).where(eq(t.series.slug, data.series));
    if (!s) throw new ORPCError("BAD_REQUEST", { message: "Выберите существующую серию" });
    if (s.archived) {
      const [old] = id ? await tx.select().from(t.artworks).where(eq(t.artworks.id, id)) : [];
      if (!old || old.series !== s.slug) throw new ORPCError("BAD_REQUEST", { message: "Нельзя добавлять работы в архивную серию" });
    }
    if (id) {
      const [row] = await tx.update(t.artworks).set({ ...data, price: data.priceOnRequest ? 0 : data.price!, updatedAt: new Date().toISOString() }).where(eq(t.artworks.id, id)).returning();
      if (!row) throw new ORPCError("NOT_FOUND");
      return row;
    }
    const slug = allocateSlug(data.title, new Set((await tx.select({ slug: t.artworks.slug }).from(t.artworks)).map(r => r.slug)));
    const [counter] = await tx.insert(t.catalogCounters).values({ prefix: s.catalogPrefix, year: data.year, sequence: 1 })
      .onConflictDoUpdate({ target: [t.catalogCounters.prefix, t.catalogCounters.year], set: { sequence: sql`${t.catalogCounters.sequence} + 1` } }).returning();
    const [top] = await tx.select({ value: max(t.artworks.manualOrder) }).from(t.artworks);
    const [row] = await tx.insert(t.artworks).values({ ...data, manualOrder: data.manualOrder ?? (top?.value ?? 0) + 10, slug, catalogNumber: catalogNumber(s.catalogPrefix, data.year, counter!.sequence), price: data.priceOnRequest ? 0 : data.price!, updatedAt: new Date().toISOString() }).returning();
    return row!;
    });
  }),
  deleteArtwork: admin.input(itemId).handler(async ({ input }) => {
    await db.delete(t.artworks).where(eq(t.artworks.id, input.id));
    return { success: true };
  }),
  content: admin.handler(() => db.select().from(t.content).orderBy(desc(t.content.createdAt))),
  saveContent: admin.input(contentInput).handler(async ({ input }) => {
    const { id, ...data } = input;
    const recordId = id || crypto.randomUUID();
    data.link = safeUrl(data.link);
    if (data.embedUrl && !resolveEmbed(data.embedUrl).src) throw new ORPCError("BAD_REQUEST", { message: "Нужна корректная HTTP(S)-ссылка на видео" });
    data.imageUrl = await storeRepositoryImage(data.imageUrl, `content-${recordId}`);
    data.coverUrl = await storeRepositoryImage(data.coverUrl, `cover-${recordId}`);
    // Store the original URL, not the provider's player URL.
    if (!data.coverUrl) {
      const videoUrl = data.embedUrl || data.link;
      data.coverUrl = resolveEmbed(videoUrl).autoCover ? await automaticCover(recordId, videoUrl) : data.imageUrl;
    }
    return db.transaction(async tx => {
      const [old] = id ? await tx.select().from(t.content).where(eq(t.content.id, id)) : [];
      if (id && !old) throw new ORPCError("NOT_FOUND");
      const slug = old?.slug ?? (data.type === "article" ? allocateSlug(data.title, new Set((await tx.select({ slug: t.content.slug }).from(t.content)).flatMap(r => r.slug ? [r.slug] : []))) : null);
      const value = { ...data, slug, body: data.type === "article" ? data.body : "", updatedAt: new Date().toISOString() };
      const [row] = id ? await tx.update(t.content).set(value).where(eq(t.content.id, id)).returning() : await tx.insert(t.content).values({ ...value, id: recordId }).returning();
      return row!;
    });
  }),
  deleteContent: admin.input(itemId).handler(async ({ input }) => {
    await db.delete(t.content).where(eq(t.content.id, input.id));
    return { success: true };
  }),
  requests: admin.handler(() => db.select().from(t.requests).orderBy(desc(t.requests.createdAt))),
  processRequest: admin
    .input(z.object({ id: z.string().uuid(), status: z.enum(["new", "processed"]) }))
    .handler(async ({ input }) => {
      await db.update(t.requests).set({ status: input.status }).where(eq(t.requests.id, input.id));
      return { success: true };
    }),
  stats: admin.handler(async () => {
    const [works, requests, views, subscriptions] = await Promise.all([
      db.select().from(t.artworks),
      db.select().from(t.requests).orderBy(desc(t.requests.createdAt)),
      db.select().from(t.pageViews),
      db.select().from(t.subscribers),
    ]);
    const now = new Date();
    const cutoff = new Date(now.getTime() - 30 * 86400000).toISOString();
    const days = Array.from({ length: 30 }, (_, i) => {
      const key = new Date(now.getTime() - (29 - i) * 86400000).toISOString().slice(0, 10);
      return { label: key, count: views.filter((v) => v.viewedAt.startsWith(key)).length };
    });
    const months = Array.from({ length: 6 }, (_, i) => {
      const key = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + i, 1))
        .toISOString()
        .slice(0, 7);
      return { label: key, count: requests.filter((r) => r.createdAt.startsWith(key)).length };
    });
    const top = works
      .map((a) => ({
        id: a.id,
        title: a.title,
        views: views.filter((v) => v.artworkId === a.id).length,
      }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 5);
    return {
      available: works.filter((a) => a.status === "available").length,
      newRequests: requests.filter((r) => r.status === "new").length,
      views30: views.filter((v) => v.viewedAt >= cutoff).length,
      subscribers: subscriptions.length,
      days,
      months,
      top,
      recent: requests.slice(0, 6),
    };
  }),
  artistProfile: admin.handler(async () => {
    const [row] = await db.select({ value: t.adminSettings.value }).from(t.adminSettings).where(eq(t.adminSettings.key, artistSettingKey));
    return readArtistProfile(row?.value);
  }),
  saveArtistProfile: admin.input(artistInput).handler(async ({ input }) => {
    await setSetting(artistSettingKey, JSON.stringify(input));
    return input;
  }),
  settings: admin.handler(async () => {
    const s = await settings();
    return {
      email: s.email ?? "",
      city: s.city ?? "Санкт-Петербург",
      telegramConfigured: !!(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID),
    };
  }),
  saveSettings: admin
    .input(
      z.object({
        email: z.union([z.literal(""), z.string().email()]),
        city: z.string().min(1).max(100),
      }),
    )
    .handler(async ({ input }) => {
      await setSetting("email", input.email);
      await setSetting("city", input.city);
      return { success: true };
    }),
  password: admin
    .input(
      z.object({ currentPassword: z.string().min(1), newPassword: z.string().min(12).max(300) }),
    )
    .handler(async ({ input }) => {
      if (!(await validPassword(process.env.ADMIN_LOGIN ?? "", input.currentPassword)))
        throw new ORPCError("BAD_REQUEST", { message: "Текущий пароль неверен" });
      await setSetting(
        "password_hash",
        await Bun.password.hash(input.newPassword, { algorithm: "argon2id" }),
      );
      await setSetting("session_version", crypto.randomUUID());
      return { success: true };
    }),
  upload: repositoryUpload,
  saveRoom: admin.input(z.object({ imageUrl: imageInput.refine(Boolean) })).handler(async ({ input }) => {
    const [r] = await db
      .insert(t.rooms)
      .values({ imageUrl: await storeRepositoryImage(input.imageUrl, `room-${crypto.randomUUID()}`) })
      .returning();
    return r!;
  }),
  
  saveOrder: admin
    .input(z.object({ ids: z.array(z.string().uuid()).min(1) }))
    .handler(async ({ input }) => {
      await db.transaction(async (tx) => {
        for (let i = 0; i < input.ids.length; i++) {
          await tx
            .update(t.artworks)
            .set({ manualOrder: i * 10, updatedAt: new Date().toISOString() })
            .where(eq(t.artworks.id, input.ids[i]!));
        }
      });
      return { success: true };
    }),
  setArchived: admin
    .input(z.object({ id: z.string().uuid(), archived: z.boolean() }))
    .handler(async ({ input }) => {
      await db
        .update(t.artworks)
        .set({ archived: input.archived, updatedAt: new Date().toISOString() })
        .where(eq(t.artworks.id, input.id));
      return { success: true };
    }),
  deleteRoom: admin.input(itemId).handler(async ({ input }) => {
    await db.delete(t.rooms).where(eq(t.rooms.id, input.id));
    return { success: true };
  }),
  subscribers: admin.handler(() =>
    db.select().from(t.subscribers).orderBy(desc(t.subscribers.createdAt)),
  ),
};
