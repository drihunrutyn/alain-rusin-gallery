import { afterAll, expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import type { AppRouterClient } from "../src/api";

let folder: string;
const previous = { ...process.env };
afterAll(async () => {
  for (const key of ["DATABASE_URL", "DATABASE_AUTH_TOKEN", "AUTH_SECRET", "ADMIN_LOGIN", "ADMIN_PASSWORD", "WEBSITE_URL", "NODE_ENV"]) {
    if (previous[key] === undefined) delete process.env[key]; else process.env[key] = previous[key];
  }
  if (folder) await rm(folder, { recursive: true, force: true });
});

test("existing login protects artist profile writes, which round-trip through the public adapter", async () => {
  folder = await mkdtemp(tmpdir() + "/rusin-profile-");
  process.env.DATABASE_URL = `file:${folder}/qa.sqlite`;
  delete process.env.DATABASE_AUTH_TOKEN;
  process.env.AUTH_SECRET = "local-test-only-auth-secret-123456789";
  process.env.ADMIN_LOGIN = "qa-local";
  process.env.ADMIN_PASSWORD = "qa-local-password";
  process.env.WEBSITE_URL = "https://local.example";
  process.env.NODE_ENV = "production";
  const db = new Database(`${folder}/qa.sqlite`);
  db.exec("CREATE TABLE admin_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)");
  db.close();
  const app = (await import("../src/api")).default;
  const login = await app.fetch(new Request("https://local.example/api/auth/login", {
    method: "POST", headers: { "Content-Type": "application/json", Origin: "https://local.example" },
    body: JSON.stringify({ login: "qa-local", password: "qa-local-password" }),
  }));
  expect(login.status).toBe(200);
  const token = login.headers.get("set-cookie")!.split(";")[0]!;
  const client = (headers: Record<string, string>) => createORPCClient<AppRouterClient>(new RPCLink({
    url: "https://local.example/api/rpc", headers, fetch: (input, init) => app.fetch(new Request(input, init)),
  }));
  const admin = client({ Cookie: token, Origin: "https://local.example" });
  const anon = client({});
  const profile = await admin.management.artistProfile();
  await expect(anon.management.artistProfile()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  await expect(anon.management.saveArtistProfile(profile)).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  await expect(client({ Cookie: token, Origin: "https://foreign.example" }).management.saveArtistProfile(profile)).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(admin.management.saveArtistProfile({ ...profile, portraitUrl: "https://wrong.example/a.jpg" })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  await admin.management.saveArtistProfile({ ...profile, name: "Локальная проверка", aboutParagraphs: ["Изменённый текст"] });
  expect((await admin.management.artistProfile()).name).toBe("Локальная проверка");
  expect((await anon.gallery.profile()).artist.aboutParagraphs).toEqual(["Изменённый текст"]);
});
