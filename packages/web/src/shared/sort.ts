export type ArtworkStatus = "available" | "reserved" | "private" | "sold";

export type SortMode = "recommended" | "newest" | "price_asc" | "price_desc";

export interface SortableArtwork {
  id: string;
  status: string;
  manualOrder?: number | null;
  year: number;
  createdAt: string;
  price: number;
  priceOnRequest?: boolean;
  archived?: boolean;
  reservedUntil?: string | null;
}

export const STATUS_RANK: Record<ArtworkStatus, number> = {
  reserved: 0,
  available: 1,
  private: 2,
  sold: 2,
};

export function normalizeStatus(status: string): ArtworkStatus {
  if (status === "reserved" || status === "private" || status === "sold") return status;
  return "available";
}

export function statusRank(status: string): number {
  return STATUS_RANK[normalizeStatus(status)];
}

export function isInStockStatus(status: string): boolean {
  return statusRank(status) <= 1;
}

export function canShowPrice(artwork: {
  status?: string;
  priceOnRequest?: boolean;
  price?: number;
}): boolean {
  if (artwork.status === "private" || artwork.status === "sold") return false;
  return true;
}

export function formatReservationDate(isoDate?: string | null): string {
  if (!isoDate) return "";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim());
  if (!m) return isoDate;
  return `${m[3]}.${m[2]}`;
}

export function statusLabel(status: string, reservedUntil?: string | null): string {
  if (status === "reserved") {
    const formatted = formatReservationDate(reservedUntil);
    return formatted ? `Забронировано до ${formatted}` : "Забронировано";
  }
  if (status === "private") return "В частной коллекции";
  if (status === "sold") return "Продана";
  return "В наличии";
}

export function isReservationExpired(
  artwork: { status: string; reservedUntil?: string | null },
  nowIsoDate?: string,
): boolean {
  if (artwork.status !== "reserved" || !artwork.reservedUntil) return false;
  const today = nowIsoDate ?? new Date().toISOString().slice(0, 10);
  return artwork.reservedUntil.slice(0, 10) < today;
}

export function expireReservations<T extends SortableArtwork>(
  items: T[],
  nowIsoDate?: string,
): { items: T[]; expiredIds: string[] } {
  const expiredIds: string[] = [];
  const next = items.map((item) => {
    if (isReservationExpired(item, nowIsoDate)) {
      expiredIds.push(item.id);
      return { ...item, status: "available", reservedUntil: null };
    }
    return item;
  });
  return { items: next, expiredIds };
}

export function filterPublicArtworks<T extends { archived?: boolean }>(items: T[]): T[] {
  return items.filter((item) => !item.archived);
}

/**
 * Recommended order:
 * rank ASC (reserved=0, available=1, private=2, sold=2)
 * -> manual_order ASC (NULL last)
 * -> year DESC
 * -> created_at DESC
 * -> id ASC
 */
export function compareRecommended(a: SortableArtwork, b: SortableArtwork): number {
  const rankDiff = statusRank(a.status) - statusRank(b.status);
  if (rankDiff !== 0) return rankDiff;

  const orderA = a.manualOrder ?? Number.POSITIVE_INFINITY;
  const orderB = b.manualOrder ?? Number.POSITIVE_INFINITY;
  if (orderA !== orderB) return orderA - orderB;

  if (b.year !== a.year) return b.year - a.year;

  const createdDiff = b.createdAt.localeCompare(a.createdAt);
  if (createdDiff !== 0) return createdDiff;

  return a.id.localeCompare(b.id);
}

export function sortArtworks<T extends SortableArtwork>(
  items: T[],
  mode: SortMode = "recommended",
): T[] {
  const copy = [...items];
  if (mode === "recommended") {
    return copy.sort(compareRecommended);
  }
  if (mode === "newest") {
    return copy.sort((a, b) => {
      if (b.year !== a.year) return b.year - a.year;
      const createdDiff = b.createdAt.localeCompare(a.createdAt);
      return createdDiff !== 0 ? createdDiff : compareRecommended(a, b);
    });
  }
  const isPriceHidden = (w: SortableArtwork) => !canShowPrice(w) || Boolean(w.priceOnRequest);
  if (mode === "price_asc") {
    return copy.sort((a, b) => {
      const ha = isPriceHidden(a);
      const hb = isPriceHidden(b);
      if (ha && !hb) return 1;
      if (!ha && hb) return -1;
      if (ha && hb) return compareRecommended(a, b);
      return a.price - b.price;
    });
  }
  return copy.sort((a, b) => {
    const ha = isPriceHidden(a);
    const hb = isPriceHidden(b);
    if (ha && !hb) return 1;
    if (!ha && hb) return -1;
    if (ha && hb) return compareRecommended(a, b);
    return b.price - a.price;
  });
}
