import type { ComponentProps } from "react";
import { usePublicData } from "../public-data";
import { assetUrl } from "../lib/site";
export function PublicImage({ src, alt, ...props }: Omit<ComponentProps<"img">, "src" | "alt" | "width" | "height"> & { src: string; alt: string }) {
  const size = usePublicData().imageSizes?.[src];
  return <img {...props} src={assetUrl(src)} alt={alt} width={size?.width} height={size?.height} />;
}
