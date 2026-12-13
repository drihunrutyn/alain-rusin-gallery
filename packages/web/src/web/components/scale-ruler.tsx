import { useState } from "react";
import { Ruler } from "lucide-react";
import { getScaleHint } from "../../shared/scale";

export function ScaleRuler({ dimensions, title }: { dimensions: string; title: string }) {
  const [open, setOpen] = useState(false);
  const info = getScaleHint(dimensions);
  if (!info) return null;

  const pxPerCm = 1.15;
  const floorY = 212;
  const humanH = 170 * pxPerCm;
  const a4W = 21 * pxPerCm;
  const a4H = 29.7 * pxPerCm;
  const artW = Math.max(12, Math.min(130, info.widthCm)) * pxPerCm;
  const artH = Math.max(12, Math.min(130, info.heightCm)) * pxPerCm;
  const artY = Math.max(12, floorY - 135 * pxPerCm - artH / 2);

  return (
    <div style={{ borderTop: "1px solid var(--border)", paddingTop: 14, marginTop: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <span style={{ fontSize: 13 }}>
          <span style={{ color: "var(--muted)" }}>Масштаб: </span>
          {info.hint}
        </span>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--bronze)" }}
        >
          <Ruler size={14} /> {open ? "Скрыть линейку" : "Показать линейку"}
        </button>
      </div>
      {open && (
        <div style={{ marginTop: 12, background: "var(--surface)", border: "1px solid var(--border)", padding: 14 }}>
          <svg viewBox="0 0 380 230" style={{ width: "100%", maxWidth: 420, height: "auto", display: "block" }} role="img" aria-label={`Масштаб ${title} (${dimensions}) рядом с А4 и фигурой 170 см`}>
            <line x1="20" y1={floorY} x2="360" y2={floorY} stroke="#2a2a2a" />
            <g fill="#a6a29b" opacity="0.5">
              <circle cx="64" cy={floorY - humanH + 12} r="9" />
              <rect x="52" y={floorY - humanH + 24} width="24" height={humanH - 96} />
              <rect x="54" y={floorY - 72} width="8" height="72" />
              <rect x="66" y={floorY - 72} width="8" height="72" />
            </g>
            <text x="64" y={floorY + 14} textAnchor="middle" fill="#a6a29b" fontSize="10">170 см</text>
            <rect x="148" y={floorY - 125 * pxPerCm} width={a4W} height={a4H} fill="none" stroke="#a6a29b" strokeDasharray="3 2" />
            <text x={148 + a4W / 2} y={floorY - 125 * pxPerCm + a4H + 14} textAnchor="middle" fill="#a6a29b" fontSize="10">А4</text>
            <rect x="214" y={artY} width={artW} height={artH} fill="#b8996f" fillOpacity="0.22" stroke="#b8996f" strokeWidth="1.5" />
            <text x={214 + artW / 2} y={artY + artH + 14} textAnchor="middle" fill="#b8996f" fontSize="10">{info.widthCm}×{info.heightCm} см</text>
          </svg>
        </div>
      )}
    </div>
  );
}
