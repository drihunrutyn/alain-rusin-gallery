import type { ArtistProfile } from "./artist-profile";
import type { ArtworkData, ContentData } from "./gallery";
import type { SeriesData } from "./series";
export interface PublicSnapshot {
  artworks: ArtworkData[];
  series: SeriesData[];
  content: ContentData[];
  rooms: { id: string; imageUrl: string; createdAt: string }[];
  profile: { email: string; city: string };
  artist?: ArtistProfile;
  imageSizes?: Record<string, { width: number; height: number }>;
  builtAt: string;
}
