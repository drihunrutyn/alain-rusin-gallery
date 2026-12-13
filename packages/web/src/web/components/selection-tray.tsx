import { useEffect, useMemo, useState } from "react";
import { Briefcase, Check, Copy, Mail, Send, Trash2, X } from "lucide-react";
import { formatPositionsCount } from "../../shared/plural";
import { canShowPrice, isInStockStatus } from "../../shared/sort";
import { money } from "../../shared/gallery";
import { publicSiteUrl } from "../lib/site";

export const SELECTION_STORAGE_KEY = "a_rusin_selection_v1";
export const SELECTION_LIMIT = 5;

export interface SelectionArtwork {
  id: string;
  slug: string;
  title: string;
  catalogNumber: string;
  dimensions: string;
  price: number;
  priceOnRequest?: boolean;
  status: string;
  imageUrl: string;
  archived?: boolean;
}

export function readSelectionIds(): string[] {
  try {
    const raw = localStorage.getItem(SELECTION_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string").slice(0, SELECTION_LIMIT) : [];
  } catch {
    return [];
  }
}

export function writeSelectionIds(ids: string[]) {
  try {
    localStorage.setItem(SELECTION_STORAGE_KEY, JSON.stringify(ids.slice(0, SELECTION_LIMIT)));
    window.dispatchEvent(new CustomEvent("selection:change", { detail: ids }));
  } catch {
    // ignore storage errors
  }
}

interface SelectionTrayProps {
  artworks: SelectionArtwork[];
  email?: string;
}

export function SelectionTray({ artworks, email = "telnov.aleosch@yandex.ru" }: SelectionTrayProps) {
  const [ids, setIds] = useState<string[]>(() => (typeof window === "undefined" ? [] : readSelectionIds()));
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onChange = (e: Event) => {
      const detail = (e as CustomEvent<string[]>).detail;
      setIds(Array.isArray(detail) ? detail : readSelectionIds());
    };
    window.addEventListener("selection:change", onChange);
    return () => window.removeEventListener("selection:change", onChange);
  }, []);

  const items = useMemo(() => {
    const map = new Map(artworks.filter((a) => !a.archived && isInStockStatus(a.status)).map((a) => [a.id, a]));
    return ids.map((id) => map.get(id)).filter((a): a is SelectionArtwork => Boolean(a));
  }, [ids, artworks]);

  const totalSum = useMemo(
    () => items.reduce((sum, a) => (canShowPrice(a) && !a.priceOnRequest ? sum + a.price : sum), 0),
    [items],
  );

  const shareText = useMemo(() => {
    const lines = items.map((w, i) => {
      const priceStr = w.priceOnRequest ? "по запросу" : money(w.price);
      const url = `${publicSiteUrl.replace(/\/$/, "")}/artwork/${w.slug}/?utm_source=selection`;
      return `${i + 1}) ${w.title} кат.${w.catalogNumber} ${w.dimensions} ${priceStr} ${url}`;
    });
    return `Подборка A Rusin: ${lines.join(" ")} Итого ${new Intl.NumberFormat("ru-RU").format(totalSum)} ₽`;
  }, [items, totalSum]);

  if (items.length === 0 && !open) return null;

  const remove = (id: string) => {
    const next = ids.filter((x) => x !== id);
    setIds(next);
    writeSelectionIds(next);
  };

  const clear = () => {
    setIds([]);
    writeSelectionIds([]);
  };

  const copyList = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const tgHref = `https://t.me/share/url?url=${encodeURIComponent(publicSiteUrl)}&text=${encodeURIComponent(shareText)}`;
  const vkHref = `https://vk.me/a_rusin_ru?ref_text=${encodeURIComponent(shareText)}`;
  const mailHref = `mailto:${email}?subject=${encodeURIComponent("Подборка работ A Rusin")}&body=${encodeURIComponent(shareText)}`;

  return (
    <div style={{ position: "fixed", right: 20, bottom: 20, zIndex: 90 }}>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="button filled"
          style={{ gap: 10, padding: "12px 18px" }}
        >
          <Briefcase size={15} />
          <span>Подборка</span>
          <span style={{ fontVariantNumeric: "tabular-nums" }}>
            {items.length}/{SELECTION_LIMIT}
          </span>
        </button>
      ) : (
        <div
          role="dialog"
          aria-label="Подборка для дизайнеров"
          style={{
            width: "min(92vw, 390px)",
            maxHeight: "78vh",
            display: "flex",
            flexDirection: "column",
            background: "var(--surface)",
            border: "1px solid var(--border)",
            color: "var(--foreground)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 16px", borderBottom: "1px solid var(--border)" }}>
            <div>
              <div style={{ fontFamily: "Cormorant Garamond, serif", fontSize: 22 }}>Подборка</div>
              <div style={{ fontSize: 12, color: "var(--muted)", fontVariantNumeric: "tabular-nums" }}>
                {formatPositionsCount(items.length)} из {SELECTION_LIMIT}
              </div>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Закрыть подборку" style={{ padding: 4 }}>
              <X size={18} />
            </button>
          </div>

          {items.length >= SELECTION_LIMIT && (
            <div style={{ padding: "8px 16px", fontSize: 12, color: "var(--bronze)", borderBottom: "1px solid var(--border)" }}>
              Лимит подборки: {SELECTION_LIMIT} позиций. Удалите работу, чтобы добавить другую.
            </div>
          )}

          <div style={{ overflowY: "auto", padding: "0 16px" }}>
            {items.length === 0 ? (
              <p style={{ padding: "24px 0", fontSize: 13, color: "var(--muted)" }}>
                В подборке пока нет работ. В подборку добавляются только работы в наличии и в брони.
              </p>
            ) : (
              items.map((w) => (
                <div
                  key={w.id}
                  style={{
                    display: "flex",
                    gap: 12,
                    padding: "12px 0",
                    borderBottom: "1px solid var(--border)",
                    alignItems: "center",
                  }}
                >
                  <img src={w.imageUrl} alt={w.title} style={{ width: 52, height: 60, objectFit: "cover", flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontFamily: "Cormorant Garamond, serif", fontSize: 18, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {w.title}
                    </div>
                    <div style={{ fontSize: 12, color: "var(--muted)", fontVariantNumeric: "tabular-nums" }}>
                      {w.catalogNumber} · {w.dimensions}
                    </div>
                    <div style={{ fontSize: 12, marginTop: 2, fontVariantNumeric: "tabular-nums" }}>
                      {w.priceOnRequest ? "Стоимость по запросу" : money(w.price)}
                    </div>
                  </div>
                  <button type="button" onClick={() => remove(w.id)} aria-label={`Удалить ${w.title}`} style={{ padding: 4 }}>
                    <X size={15} />
                  </button>
                </div>
              ))
            )}
          </div>

          {items.length > 0 && (
            <div style={{ padding: 16, borderTop: "1px solid var(--border)", display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                <span style={{ color: "var(--muted)" }}>Итого:</span>
                <span style={{ fontVariantNumeric: "tabular-nums" }}>{money(totalSum)}</span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <button type="button" onClick={copyList} className="button filled" style={{ justifyContent: "center", padding: "9px 10px", fontSize: 12 }}>
                  {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Скопировано" : "Скопировать"}
                </button>
                <a href={tgHref} target="_blank" rel="noreferrer" className="button" style={{ justifyContent: "center", padding: "9px 10px", fontSize: 12 }}>
                  <Send size={14} /> Telegram
                </a>
                <a href={vkHref} target="_blank" rel="noreferrer" className="button" style={{ justifyContent: "center", padding: "9px 10px", fontSize: 12 }}>
                  ВКонтакте
                </a>
                <a href={mailHref} className="button" style={{ justifyContent: "center", padding: "9px 10px", fontSize: 12 }}>
                  <Mail size={14} /> Почтой
                </a>
              </div>
              <button
                type="button"
                onClick={clear}
                style={{ fontSize: 12, color: "var(--muted)", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 2 }}
              >
                <Trash2 size={13} /> Очистить подборку
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
