// adapted-by: runable — images is a JSON text column; shared schema expects an array.
type ArtworkRow = { images: string | unknown[] };

export function parseImages(value: string | unknown[] | null | undefined): unknown[] {
  if (Array.isArray(value)) return value;
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function artworkRow<T extends ArtworkRow>(row: T) {
  return { ...row, images: parseImages(row.images) };
}
