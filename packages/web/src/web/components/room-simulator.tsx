import { assetUrl } from "../lib/site";
import { optimizeJpeg } from "../lib/optimize-image";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { ArrowUpRight, ImagePlus } from "lucide-react";
import { useRooms } from "../public-data";
import { defaultRoomScenes } from "../../shared/room-scenes";
import type { ArtworkData } from "../../shared/gallery";

type FrameMode = "dark-wood" | "oak" | "frameless";

export function RoomSimulator({
  artwork,
  onRequest,
  requestLabel = "Запросить работу",
}: {
  artwork: ArtworkData;
  onRequest: () => void;
  requestLabel?: string;
}) {
  const rooms = [...defaultRoomScenes, ...useRooms().data.map((r, i) => ({ ...r, label: `Интерьер галереи ${i + 1}` }))];
  const initialScene = defaultRoomScenes[0]!.imageUrl;
  const [scene, setScene] = useState(initialScene);
  const [customPhoto, setCustomPhoto] = useState<{ url: string; name: string; info: string } | null>(
    null,
  );
  const [uploadError, setUploadError] = useState("");
  const [compressing, setCompressing] = useState(false);
  const [scale, setScale] = useState(100);
  const [frame, setFrame] = useState<FrameMode>("dark-wood");
  const [position, setPosition] = useState({ x: 50, y: 37 });
  const wall = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const drag = useRef<{ x: number; y: number; startX: number; startY: number } | null>(null);

  useEffect(() => {
    return () => {
      if (customPhoto?.url.startsWith("blob:")) URL.revokeObjectURL(customPhoto.url);
    };
  }, [customPhoto]);

  const photo = !scene.startsWith("#");
  const resolvedScene = photo ? assetUrl(scene) : scene;

  async function handleCustomUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setCompressing(true);
    setUploadError("");
    try {
      const result = await optimizeJpeg(file, 1600, 380 * 1024);
      const url = URL.createObjectURL(result);
      const info = `${Math.ceil(file.size / 1024)} КБ → ${Math.ceil(result.size / 1024)} КБ`;
      setCustomPhoto({ url, name: file.name, info });
      setScene(url);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Не удалось загрузить фото");
    } finally {
      setCompressing(false);
    }
  }

  return (
    <section className="room-section" id="room-simulator">
      <div className="section-heading">
        <div>
          <span className="eyebrow">Примерить в интерьер</span>
          <h2>
            Работа <em>в пространстве</em>
          </h2>
        </div>
        <button
          type="button"
          className="text-link"
          onClick={() => {
            setPosition({ x: 50, y: 37 });
            setScale(100);
          }}
        >
          Сбросить
        </button>
      </div>

      <div className="room-toolbar">
        <div className="room-options" role="group" aria-label="Выбор стены или интерьера">
          {rooms.map((r) => (
            <button
              type="button"
              className={
                scene === r.imageUrl
                  ? "room-choice room-choice-photo active"
                  : "room-choice room-choice-photo"
              }
              key={r.id}
              onClick={() => setScene(r.imageUrl)}
              aria-label={r.label}
              title={r.label}
            >
              <img src={assetUrl(r.imageUrl)} alt={r.label} referrerPolicy="no-referrer" />
            </button>
          ))}

          {customPhoto && (
            <button
              type="button"
              className={
                scene === customPhoto.url
                  ? "room-choice room-choice-photo active"
                  : "room-choice room-choice-photo"
              }
              key={customPhoto.url}
              onClick={() => setScene(customPhoto.url)}
              aria-label={`Ваш интерьер (${customPhoto.info})`}
              title={`Ваш интерьер (${customPhoto.info})`}
            >
              <img src={customPhoto.url} alt="Ваш интерьер" />
            </button>
          )}

          {[
            ["#333431", "Графитовая стена"],
            ["#c9b79c", "Тёплый беж"],
            ["#243650", "Глубокий синий"],
          ].map(([color, label]) => (
            <button
              type="button"
              className={scene === color ? "room-choice active" : "room-choice"}
              key={color}
              style={{ background: color }}
              onClick={() => setScene(color)}
              aria-label={label}
              title={label}
            />
          ))}

          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only-input"
            onChange={(e) => void handleCustomUpload(e)}
            aria-label="Загрузить своё фото стены"
          />
          <button
            type="button"
            className="room-upload-btn"
            disabled={compressing}
            onClick={() => fileInput.current?.click()}
          >
            <ImagePlus size={14} />{" "}
            {compressing ? "Сжатие фото…" : "Загрузить фото стены"}
          </button>
        </div>

        <div className="room-frame-tabs" role="group" aria-label="Вариант рамы">
          {(
            [
              ["dark-wood", "Тёмный багет"],
              ["oak", "Светлый дуб"],
              ["frameless", "Без рамы"],
            ] as const
          ).map(([mode, label]) => (
            <button
              type="button"
              key={mode}
              className={frame === mode ? "active" : ""}
              onClick={() => setFrame(mode)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {uploadError && <p className="form-error">{uploadError}</p>}

      <div
        className={`room-wall ${photo ? "photo-room" : ""}`}
        style={{
          backgroundColor: photo ? "#333" : resolvedScene,
          backgroundImage: photo ? `url("${resolvedScene}")` : undefined,
        }}
        ref={wall}
      >
        {!photo && (
          <>
            <div className="room-floor" />
            <div className="room-console">
              <div className="console-top" />
              <div className="console-leg left" />
              <div className="console-leg right" />
              <div className="room-vase" />
            </div>
          </>
        )}
        <button
          type="button"
          className={`room-artwork frame-${frame}`}
          style={{
            left: `${position.x}%`,
            top: `${position.y}%`,
            width: `${(22 * scale) / 100}%`,
          }}
          aria-label="Положение картины на стене"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { x: e.clientX, y: e.clientY, startX: position.x, startY: position.y };
          }}
          onPointerMove={(e) => {
            if (!drag.current || !wall.current) return;
            const b = wall.current.getBoundingClientRect();
            setPosition({
              x: Math.max(
                15,
                Math.min(85, drag.current.startX + ((e.clientX - drag.current.x) / b.width) * 100),
              ),
              y: Math.max(
                15,
                Math.min(70, drag.current.startY + ((e.clientY - drag.current.y) / b.height) * 100),
              ),
            });
          }}
          onPointerUp={() => {
            drag.current = null;
          }}
          onPointerCancel={() => {
            drag.current = null;
          }}
          onKeyDown={(e) => {
            if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
              e.preventDefault();
              setPosition((p) => ({
                x: Math.max(
                  15,
                  Math.min(85, p.x + (e.key === "ArrowLeft" ? -2 : e.key === "ArrowRight" ? 2 : 0)),
                ),
                y: Math.max(
                  15,
                  Math.min(70, p.y + (e.key === "ArrowUp" ? -2 : e.key === "ArrowDown" ? 2 : 0)),
                ),
              }));
            }
          }}
        >
          <img
            src={assetUrl(artwork.imageUrl)}
            alt={artwork.title}
            draggable={false}
            referrerPolicy="no-referrer"
          />
        </button>
      </div>

      <div className="room-controls">
        <label htmlFor="art-scale">
          Масштаб <span className="tabular-nums">{scale}%</span>
          <input
            aria-label="Масштаб"
            id="art-scale"
            type="range"
            min={30}
            max={150}
            value={scale}
            onChange={(e) => setScale(Number(e.target.value))}
          />
        </label>
        <div className="room-meta-cta">
          <span className="muted small">
            Размер: <strong className="room-dim">{artwork.dimensions}</strong>
          </span>
          <button type="button" className="button" onClick={onRequest}>
            {requestLabel} <ArrowUpRight size={16} />
          </button>
        </div>
      </div>
      <p className="muted small">
        Перетащите картину мышью или касанием. Загруженные фото стен автоматически сжимаются в
        браузере. Примерка иллюстративна.
      </p>
    </section>
  );
}
