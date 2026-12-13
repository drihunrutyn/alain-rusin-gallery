import { useState } from "react";
import { Download, LoaderCircle } from "lucide-react";
import { filterPublicArtworks, sortArtworks } from "../../shared/sort";
import { usePublicData } from "../public-data";
import { ErrorMessage } from "./gallery-ui";
import type { PublicSnapshot } from "../../shared/public-data";

type CatalogSource = Pick<PublicSnapshot, "artworks" | "profile" | "series"> & { artist?: PublicSnapshot["artist"] };

// Public pages read the static snapshot; the admin passes loadData with management data.
export function PdfButton({ loadData }: { loadData?: () => Promise<CatalogSource> } = {}) {
  const snapshot = usePublicData();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function download() {
    setPending(true);
    setError("");
    try {
      const source: CatalogSource = loadData
        ? await loadData()
        : { artworks: snapshot.artworks, profile: snapshot.profile, series: snapshot.series, artist: snapshot.artist };
      const publicSorted = sortArtworks(filterPublicArtworks(source.artworks), "recommended");
      const { createCatalog } = await import("./catalog-document");
      const blob = await createCatalog(publicSorted, source.profile, source.series, source.artist);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `A-Rusin-${new Date().getFullYear()}.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не удалось создать PDF-каталог");
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <button className="button" onClick={download} disabled={pending}>
        {pending ? <LoaderCircle className="spin" size={17} /> : <Download size={16} />}{" "}
        {pending ? "Подготовка каталога…" : "Получить кураторский PDF-каталог"}
      </button>
      {error && <ErrorMessage message={error} />}
    </div>
  );
}
