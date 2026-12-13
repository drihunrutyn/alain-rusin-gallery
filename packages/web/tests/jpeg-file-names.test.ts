import { expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { jpegFileNames } from "../src/api/lib/repository-images";

const bytes = new Uint8Array([1, 2, 3]);
const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 16);

test("semantic stem keeps its name, hash only as fallback", () => {
  expect(jpegFileNames(bytes, "alain-rusin-2026.jpg")).toEqual(["alain-rusin-2026.jpg", `alain-rusin-2026-${hash}.jpg`]);
  expect(jpegFileNames(bytes, "slug.jpg")[0]).toBe("slug.jpg");
  expect(jpegFileNames(bytes, "slug.jpg").join(" ")).not.toContain("-jpg-");
});

test("legacy prefix keeps prefix-hash form", () => {
  expect(jpegFileNames(bytes, "cover-abc")).toEqual([`cover-abc-${hash}.jpg`]);
  expect(jpegFileNames(bytes, "a b/c")).toEqual([`a-b-c-${hash}.jpg`]);
});

test("empty stem falls back to hash name", () => {
  expect(jpegFileNames(bytes, ".jpg")).toEqual([`${hash}.jpg`]);
});
