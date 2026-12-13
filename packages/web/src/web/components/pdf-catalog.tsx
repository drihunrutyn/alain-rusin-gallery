import { useState } from "react";
import { Download, LoaderCircle } from "lucide-react";
import { client } from "../lib/api";
import { filterPublicArtworks, sortArtworks } from "../../shared/sort";
import { ErrorMessage } from "./gallery-ui";

export function PdfButton() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function download() {
    setPending(true);
    setError("");
    try {
      const [works, profile, series, { createCatalog }] = await Promise.all([
        client.gallery.artworks(),
        client.gallery.profile(),
        client.gallery.series(),
        import("./catalog-document"),
      ]);
      const publicSorted = sortArtworks(filterPublicArtworks(works), "recommended");
      const blob = await createCatalog(publicSorted, profile, series, profile.artist);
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
