import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Minus, Plus, RotateCcw, X } from "lucide-react";

export interface LightboxImage {
  url: string;
  kind: "main" | "detail" | "frame" | "scale";
  alt: string;
}

interface LightboxProps {
  images: LightboxImage[];
  initialIndex?: number;
  open: boolean;
  onClose: () => void;
}

const MIN_SCALE = 1;
const MAX_SCALE = 4;

export function Lightbox({ images, initialIndex = 0, open, onClose }: LightboxProps) {
  const [index, setIndex] = useState(initialIndex);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dialogRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const rafRef = useRef<number | null>(null);
  const lastFocusRef = useRef<HTMLElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    pointerId: number;
    swipeStartY: number;
  }>({ active: false, startX: 0, startY: 0, origX: 0, origY: 0, pointerId: -1, swipeStartY: 0 });
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{ dist: number; scale: number } | null>(null);

  const current = images[index] ?? images[0];

  const clampOffset = useCallback((x: number, y: number, s: number) => {
    const stage = stageRef.current;
    if (!stage || s <= 1) return { x: 0, y: 0 };
    const maxX = ((s - 1) * stage.clientWidth) / 2;
    const maxY = ((s - 1) * stage.clientHeight) / 2;
    return {
      x: Math.max(-maxX, Math.min(maxX, x)),
      y: Math.max(-maxY, Math.min(maxY, y)),
    };
  }, []);

  const resetZoom = useCallback(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  const applyZoomAt = useCallback(
    (nextScale: number, clientX?: number, clientY?: number) => {
      const clampedScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, nextScale));
      if (clampedScale === 1) {
        resetZoom();
        return;
      }
      const stage = stageRef.current;
      if (!stage || clientX === undefined || clientY === undefined) {
        setScale(clampedScale);
        setOffset((prev) => clampOffset(prev.x, prev.y, clampedScale));
        return;
      }
      const rect = stage.getBoundingClientRect();
      const dx = clientX - (rect.left + rect.width / 2);
      const dy = clientY - (rect.top + rect.height / 2);
      setScale((prevScale) => {
        const ratio = clampedScale / prevScale;
        setOffset((prev) => clampOffset(prev.x * ratio + dx * (1 - ratio), prev.y * ratio + dy * (1 - ratio), clampedScale));
        return clampedScale;
      });
    },
    [clampOffset, resetZoom],
  );

  const goTo = useCallback(
    (nextIdx: number) => {
      if (images.length <= 1) return;
      const wrapped = (nextIdx + images.length) % images.length;
      setIndex(wrapped);
      resetZoom();
    },
    [images.length, resetZoom],
  );

  // Sync initial index & scroll-lock + focus trap
  useEffect(() => {
    if (!open) return;
    setIndex(initialIndex);
    resetZoom();
    lastFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowLeft") {
        goTo(index - 1);
      } else if (e.key === "ArrowRight") {
        goTo(index + 1);
      } else if (e.key === "Tab" && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      lastFocusRef.current?.focus();
    };
  }, [open, initialIndex, onClose, goTo, index, resetZoom]);

  // Preload adjacent frames
  useEffect(() => {
    if (!open || images.length <= 1) return;
    const next = images[(index + 1) % images.length];
    const prev = images[(index - 1 + images.length) % images.length];
    [next, prev].forEach((item) => {
      if (item?.url) {
        const img = new Image();
        img.src = item.url;
      }
    });
  }, [open, index, images]);

  // Passive-safe wheel zoom toward cursor
  useEffect(() => {
    if (!open) return;
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        const factor = e.deltaY < 0 ? 1.2 : 1 / 1.2;
        applyZoomAt(scale * factor, e.clientX, e.clientY);
      });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [open, scale, applyZoomAt]);

  if (!open || !current) return null;

  const handlePointerDown = (e: React.PointerEvent) => {
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 2) {
      const pts = [...pointersRef.current.values()];
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pinchStartRef.current = { dist, scale };
      return;
    }
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: offset.x,
      origY: offset.y,
      pointerId: e.pointerId,
      swipeStartY: e.clientY,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (pointersRef.current.size === 2 && pinchStartRef.current) {
      const pts = [...pointersRef.current.values()];
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      applyZoomAt(pinchStartRef.current.scale * (dist / pinchStartRef.current.dist), midX, midY);
      return;
    }
    if (!dragRef.current.active || scale <= 1) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setOffset(clampOffset(dragRef.current.origX + dx, dragRef.current.origY + dy, scale));
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchStartRef.current = null;
    if (dragRef.current.active && scale === 1) {
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.swipeStartY;
      if (dy > 90 && Math.abs(dx) < 60) {
        onClose();
      } else if (images.length > 1 && Math.abs(dx) > 60 && Math.abs(dy) < 60) {
        goTo(dx < 0 ? index + 1 : index - 1);
      }
    }
    dragRef.current.active = false;
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    if (scale > 1.05) {
      resetZoom();
    } else {
      applyZoomAt(2, e.clientX, e.clientY);
    }
  };

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={current.alt}
      tabIndex={-1}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1000,
        background: "rgba(15, 15, 15, 0.96)",
        color: "#edeae4",
        display: "flex",
        flexDirection: "column",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "12px 20px",
          borderBottom: "1px solid #2a2a2a",
          gap: 12,
        }}
      >
        <span style={{ fontSize: 13, color: "#a6a29b", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {current.alt}
          {images.length > 1 ? ` (${index + 1}/${images.length})` : ""}
        </span>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
          <button type="button" onClick={() => applyZoomAt(scale - 0.5)} aria-label="Уменьшить" style={{ padding: 6 }}>
            <Minus size={16} />
          </button>
          <span style={{ fontSize: 12, minWidth: 42, textAlign: "center", fontVariantNumeric: "tabular-nums" }}>
            {Math.round(scale * 100)}%
          </span>
          <button type="button" onClick={() => applyZoomAt(scale + 0.5)} aria-label="Увеличить" style={{ padding: 6 }}>
            <Plus size={16} />
          </button>
          <button type="button" onClick={resetZoom} aria-label="Сбросить масштаб" style={{ padding: 6 }}>
            <RotateCcw size={15} />
          </button>
          <button type="button" onClick={onClose} aria-label="Закрыть просмотр" style={{ padding: 6, marginLeft: 8 }}>
            <X size={20} />
          </button>
        </div>
      </div>

      <div
        ref={stageRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={handleDoubleClick}
        onClick={(e) => {
          if (e.target === stageRef.current && scale === 1) onClose();
        }}
        style={{
          flex: 1,
          position: "relative",
          overflow: "hidden",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          touchAction: "none",
          cursor: scale > 1 ? "grab" : "zoom-in",
        }}
      >
        <img
          ref={imgRef}
          src={current.url}
          alt={current.alt}
          draggable={false}
          style={{
            maxWidth: "92vw",
            maxHeight: "84vh",
            objectFit: "contain",
            willChange: "transform",
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
            transition: dragRef.current.active ? "none" : "transform 160ms cubic-bezier(0.16, 1, 0.3, 1)",
            userSelect: "none",
          }}
        />

        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goTo(index - 1);
              }}
              aria-label="Предыдущий кадр"
              style={{
                position: "absolute",
                left: 16,
                top: "50%",
                transform: "translateY(-50%)",
                padding: 10,
                background: "rgba(22, 22, 22, 0.85)",
                border: "1px solid #2a2a2a",
              }}
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                goTo(index + 1);
              }}
              aria-label="Следующий кадр"
              style={{
                position: "absolute",
                right: 16,
                top: "50%",
                transform: "translateY(-50%)",
                padding: 10,
                background: "rgba(22, 22, 22, 0.85)",
                border: "1px solid #2a2a2a",
              }}
            >
              <ChevronRight size={20} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
