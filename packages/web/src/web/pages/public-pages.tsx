import { journalPath, seriesPath } from "../../shared/catalog-identity";
import { PublicImage } from "../components/public-image";
import { assetUrl, requestLinks } from "../lib/site";
import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearch } from "wouter";
import { ArrowUpRight, SlidersHorizontal, X, Eye, Send, MessageCircle } from "lucide-react";
import { statuses, contentTypes, artworkPrice, artworkAlt } from "../../shared/gallery";
import { privacyText } from "../../shared/privacy";
import { expireReservations, filterPublicArtworks, sortArtworks, canShowPrice, type SortMode } from "../../shared/sort";
import { formatWorksCount } from "../../shared/plural";
import { useArtworks, useArtwork, useMedia, useSeries, useArtistProfile } from "../public-data";
import { EmbeddedMedia } from "../components/embedded-media";
import {
  ArtworkCard,
  ArchiveBanner,
  ErrorMessage,
  Loading,
  RequestModal,
  RequestForm,
} from "../components/gallery-ui";
import { RoomSimulator } from "../components/room-simulator";
import { PdfButton } from "../components/pdf-catalog";
import { Lightbox, type LightboxImage } from "../components/lightbox";
import { ScaleRuler } from "../components/scale-ruler";
import { readSelectionIds, writeSelectionIds, SELECTION_LIMIT } from "../components/selection-tray";

const dealTerms = [
  "Бронь 48 часов без предоплаты",
  "Оплата СБП или по счёту, чек самозанятого",
  "СДЭК в жёстком коробе за 1–3 дня",
];

function SelectionButton({ artworkId, disabled }: { artworkId: string; disabled: boolean }) {
  const [picked, setPicked] = useState(false);
  const [full, setFull] = useState(false);
  useEffect(() => {
    setPicked(readSelectionIds().includes(artworkId));
    setFull(false);
  }, [artworkId]);
  const toggle = () => {
    const ids = readSelectionIds();
    if (ids.includes(artworkId)) {
      writeSelectionIds(ids.filter(x => x !== artworkId));
      setPicked(false);
      setFull(false);
    } else if (ids.length >= SELECTION_LIMIT) {
      setFull(true);
    } else {
      writeSelectionIds([...ids, artworkId]);
      setPicked(true);
      setFull(false);
    }
  };
  return (
    <>
      <button type="button" className="button" onClick={toggle} disabled={disabled} aria-pressed={picked}>
        {picked ? "Убрать из подборки" : "В подборку"}
      </button>
      {full && <p className="catalog-count" role="status">В подборке уже {SELECTION_LIMIT} работ. Уберите одну, чтобы добавить другую.</p>}
    </>
  );
}

type CatalogPreset = "" | "under10k" | "small" | "large";

const presetLabels: Record<CatalogPreset, string> = {
  "": "Все размеры и цены",
  under10k: "До 10 000 ₽",
  small: "Миниатюры ≤25 см",
  large: "Крупнее 30 см",
};

const sortLabels: Record<SortMode, string> = {
  recommended: "Рекомендуемый",
  newest: "Сначала новые",
  price_asc: "Цена ↑",
  price_desc: "Цена ↓",
};

function maxDimension(dimensions: string): number {
  const nums = (dimensions.match(/\d+/g) || []).map(Number);
  return nums.length ? Math.max(...nums.slice(0, 2)) : 0;
}

function matchesPreset(a: { price: number; priceOnRequest?: boolean; status: string; dimensions: string }, preset: CatalogPreset) {
  if (!preset) return true;
  if (preset === "under10k") return canShowPrice(a) && !a.priceOnRequest && a.price <= 10000;
  const size = maxDimension(a.dimensions);
  if (preset === "small") return size > 0 && size <= 25;
  return size > 30;
}

export function Gallery() {
  const works = useArtworks();
  const series = useSeries().data;
  const search = useSearch();
  const [selected, setSelected] = useState("");
  const [technique, setTechnique] = useState("");
  const [status, setStatus] = useState("");
  const [preset, setPreset] = useState<CatalogPreset>("");
  const [sort, setSort] = useState<SortMode>("recommended");
  const [filters, setFilters] = useState(false);
  useEffect(() => {
    setSelected(new URLSearchParams(search).get("series") || "");
  }, [search]);
  const techniques = [...new Set(works.data.map(a => a.technique).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ru"));
  const published = useMemo(
    () => (works.data ? expireReservations(filterPublicArtworks(works.data)).items : []),
    [works.data],
  );
  const filtered = useMemo(
    () =>
      sortArtworks(
        published.filter(
          (a) =>
            (!selected || a.series === selected) &&
            (!technique || a.technique === technique) &&
            (!status || a.status === status) &&
            matchesPreset(a, preset),
        ),
        sort,
      ),
    [published, selected, technique, status, preset, sort],
  );
  const isArchivedWork = (a: { status: string }) => a.status === "private" || a.status === "sold";
  const gridList = status ? filtered : filtered.filter((a) => !isArchivedWork(a));
  const archivedList = status ? [] : filtered.filter(isArchivedWork);
  const resetAll = () => {
    setStatus("");
    setTechnique("");
    setSelected("");
    setPreset("");
    setSort("recommended");
  };
  return (
    <>
      <section className="container page-head">
        <span className="eyebrow">Алексей Русин · A Rusin</span>
        <h1>
          Каталог <em>работ</em>
        </h1>
        <p className="page-intro">
          Диалог между строгой графикой и эмоциональной стихией живописи.
        </p>
      </section>
      <section className="container gallery-section">
        <div className="catalog-toolbar">
          <div className="tabs" role="tablist" aria-label="Серия">
            <button
              className={!selected ? "active" : ""}
              onClick={() => setSelected("")}
              role="tab"
              aria-selected={!selected}
            >
              Все работы
            </button>
            {series.map((s) => (
              <button
                role="tab"
                aria-selected={selected === s.slug}
                key={s.slug}
                className={selected === s.slug ? "active" : ""}
                onClick={() => setSelected(s.slug)}
              >
                {s.title}
              </button>
            ))}
          </div>
          <button type="button" className={`availability-toggle${status === "available" ? " active" : ""}`} aria-pressed={status === "available"} onClick={() => setStatus(status === "available" ? "" : "available")}>Только в наличии</button>
          <button
            className="text-link filter-button"
            onClick={() => setFilters(!filters)}
            aria-expanded={filters}
          >
            <SlidersHorizontal size={15} /> Фильтры
          </button>
        </div>
        <div className="catalog-controls" role="group" aria-label="Сортировка и быстрые фильтры">
          <div className="preset-chips" role="group" aria-label="Быстрые фильтры">
            {(Object.keys(presetLabels) as CatalogPreset[]).slice(1).map((key) => (
              <button
                key={key}
                type="button"
                className={`chip${preset === key ? " active" : ""}`}
                aria-pressed={preset === key}
                onClick={() => setPreset(preset === key ? "" : key)}
              >
                {presetLabels[key]}
              </button>
            ))}
          </div>
          <label className="sort-select">
            <span>Сортировка</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as SortMode)}>
              {(Object.keys(sortLabels) as SortMode[]).map((key) => (
                <option key={key} value={key}>{sortLabels[key]}</option>
              ))}
            </select>
          </label>
        </div>
        {filters && (
          <div className="filter-panel">
            <label>
              Техника
              <select value={technique} onChange={(e) => setTechnique(e.target.value)}>
                <option value="">Все техники</option>
                {techniques.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </label>
            <label>
              Статус
              <select value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="">Все статусы</option>
                {Object.entries(statuses).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <button
              className="text-link"
              onClick={resetAll}
            >
              Сбросить <X size={13} />
            </button>
          </div>
        )}
        <p className="catalog-count" aria-live="polite">
          {formatWorksCount(gridList.length)}
        </p>
        {works.isLoading ? (
          <Loading />
        ) : works.error ? (
          <ErrorMessage message="Не удалось загрузить каталог" />
        ) : gridList.length ? (
          <div className="artwork-grid">
            {gridList.map((a, i) => (
              <ArtworkCard key={a.id} item={a} eager={i < 3} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            Работы не найдены.{" "}
            <button
              className="text-link"
              onClick={() => {
                setSelected("");
                setTechnique("");
                setStatus("");
              }}
            >
              Сбросить фильтры
            </button>
          </div>
        )}
        {!works.isLoading && archivedList.length > 0 && (
          <section aria-labelledby="archived-works" style={{ marginTop: 56, opacity: 0.72, filter: "sepia(0.35)" }}>
            <div className="section-heading">
              <div>
                <span className="eyebrow">Архив</span>
                <h2 id="archived-works">В частных коллекциях и <em>продано</em></h2>
              </div>
              <span className="catalog-count">{formatWorksCount(archivedList.length)}</span>
            </div>
            <div className="artwork-grid">
              {archivedList.map((a) => (
                <ArtworkCard key={a.id} item={a} />
              ))}
            </div>
          </section>
        )}
      </section>
      <ArchiveBanner />
    </>
  );
}
export function ArtworkPage() {
  const { id = "" } = useParams<{ id: string }>();
  const work = useArtwork(id);
  const allWorks = useArtworks().data;
  const series = useSeries().data;
  const [modal, setModal] = useState("");
  const [room, setRoom] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const media = useMedia().data;

  useEffect(() => {
    setRoom(false);
    setModal("");
    setLightboxIndex(null);
  }, [id]);

  if (work.isLoading) return <Loading />;
  if (work.error || !work.data) return <NotFound />;

  const a = work.data;
  const s = series.find((item) => item.slug === a.series);
  const isArchived = a.status === "sold" || a.status === "private";
  const related = allWorks
    .filter((item) => item.series === a.series && item.id !== a.id)
    .sort((x, y) => Number(y.status === "available") - Number(x.status === "available") || y.createdAt.localeCompare(x.createdAt) || x.id.localeCompare(y.id))
    .slice(0, 3);

  const quickLinks = requestLinks(a.title, a.dimensions, "");
  const inquiry = isArchived ? "Запросить похожую работу" : "Запросить работу";
  const alt = artworkAlt(a, s?.title ?? a.series);
  const lightboxImages: LightboxImage[] = [
    { url: a.imageUrl, kind: "main", alt },
    ...(a.images ?? []).map((img) => ({ url: img.url, kind: img.kind, alt: img.alt || alt })),
  ];
  const essay = media.find((c) => c.type === "article" && c.slug && c.seriesSlug === a.series);

  function toggleRoom() {
    const next = !room;
    setRoom(next);
    if (next) {
      setTimeout(() => {
        document.getElementById("room-simulator")?.scrollIntoView({ behavior: "smooth" });
      }, 60);
    }
  }

  return (
    <>
      <section className="container artwork-detail">
        <nav className="breadcrumb" aria-label="Хлебные крошки"><Link to="/gallery/">Каталог</Link>{s && <> / <Link to={seriesPath(s.slug)}>{s.title}</Link></>} / <span aria-current="page">{a.title}</span></nav>

        <div className="detail-grid">
          <div className="detail-image">
            <button
              type="button"
              onClick={() => setLightboxIndex(0)}
              aria-label="Открыть изображение крупно"
              style={{ display: "block", width: "100%", padding: 0, border: 0, background: "none", cursor: "zoom-in" }}
            >
              <PublicImage src={a.imageUrl} alt={alt} referrerPolicy="no-referrer" fetchPriority="high" />
            </button>
            {lightboxImages.length > 1 && (
              <div role="list" aria-label="Кадры работы" style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
                {lightboxImages.map((img, i) => (
                  <button
                    key={`${img.url}-${i}`}
                    type="button"
                    role="listitem"
                    onClick={() => setLightboxIndex(i)}
                    aria-label={`Кадр ${i + 1}`}
                    style={{ width: 64, height: 64, padding: 0, border: "1px solid var(--border)", background: "none", cursor: "zoom-in" }}
                  >
                    <PublicImage src={img.url} alt="" loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="detail-copy">
            <span className="eyebrow">
              {s?.title} · {a.year}
            </span>
            <h1>{a.title}</h1>
            <span className={`status inline ${a.status}`}>
              {statuses[a.status as keyof typeof statuses]}
            </span>

            {a.description && <p className="detail-description">{a.description}</p>}

            <dl>
              {[
                ["Техника", a.technique],
                ["Размеры", a.dimensions],
                ["Кат. №", a.catalogNumber],
                ["Оформление", a.framing || "По согласованию"],
                ["Год", String(a.year)],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>

            {artworkPrice(a) && <p className="detail-price tabular-nums">{artworkPrice(a)}</p>}

            <ScaleRuler dimensions={a.dimensions} title={a.title} />

            <div className="detail-actions">
              <button
                type="button"
                className="button filled"
                onClick={() => setModal(inquiry)}
              >
                {inquiry}{" "}
                <ArrowUpRight size={16} />
              </button>

              <SelectionButton artworkId={a.id} disabled={isArchived} />

              <div className="detail-quick-channels">
                <a href={quickLinks.telegram} target="_blank" rel="noreferrer" className="button">
                  <Send size={14} /> Telegram
                </a>
                <a href={quickLinks.whatsapp} target="_blank" rel="noreferrer" className="button">
                  <MessageCircle size={14} /> WhatsApp
                </a>
              </div>

              <button type="button" className="button" onClick={toggleRoom}>
                <Eye size={15} />{" "}
                {room ? "Скрыть примерку в интерьер" : "Примерить в интерьер"}{" "}
                <ArrowUpRight size={16} />
              </button>
            </div>

            {!isArchived && <ul className="detail-assurances" style={{ display: "block", listStyle: "none", paddingLeft: 0 }}>
              {dealTerms.map((term) => <li key={term} style={{ fontSize: 13, lineHeight: 1.8, color: "var(--muted)" }}>{term}</li>)}
              <li style={{ marginTop: 8 }}><Link className="text-link" to="/how-to-buy">Как купить и доставка →</Link></li>
            </ul>}
          </div>
        </div>

        {room && (
          <RoomSimulator artwork={a} onRequest={() => setModal(inquiry)} requestLabel={inquiry} />
        )}

        {essay && (
          <div className="related-section">
            <span className="eyebrow">Эссе о серии</span>
            <h2>{essay.title}</h2>
            {essay.description && <p>{essay.description}</p>}
            <Link to={journalPath(essay.slug!)} className="text-link">Читать эссе о серии <ArrowUpRight size={16} /></Link>
          </div>
        )}

        {related.length > 0 && (
          <div className="related-section">
            <div className="section-heading">
              <div>
                <span className="eyebrow">Из той же серии</span>
                <h2>
                  Другие работы серии <em>«{s?.title}»</em>
                </h2>
              </div>
              <Link to={seriesPath(a.series)} className="text-link">
                Вся серия <ArrowUpRight size={16} />
              </Link>
            </div>
            <div className="artwork-grid">
              {related.map((item) => (
                <ArtworkCard key={item.id} item={item} />
              ))}
            </div>
          </div>
        )}
      </section>

      <ArchiveBanner />
      {modal && <RequestModal artwork={a} action={modal} onClose={() => setModal("")} />}
      {lightboxIndex !== null && (
        <Lightbox images={lightboxImages} initialIndex={lightboxIndex} open onClose={() => setLightboxIndex(null)} />
      )}
    </>
  );
}

export function About() {
  const [modal, setModal] = useState(false);
  const artist = useArtistProfile();
  const media = useMedia().data;
  const pressAndExhibitions = useMemo(
    () => media.filter((c) => c.type === "press" || c.type === "exhibition").slice(0, 6),
    [media],
  );

  return (
    <>
      <section className="container page-head">
        <span className="eyebrow">О художнике</span>
        <h1>
          {artist.name}
          <br />
          <em>{artist.latinName}</em>
        </h1>
      </section>

      <section className="container about-grid">
        <div className="about-photo">
          <img
            src={assetUrl(artist.portraitUrl)}
            alt={artist.name}
            referrerPolicy="no-referrer"
          />
        </div>
        <div className="prose">
          {artist.aboutParagraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          <div className="prose-actions">
            <button type="button" className="button" onClick={() => setModal(true)}>
              Пригласить на просмотр <ArrowUpRight size={16} />
            </button>
            {artist.behanceUrl && (
              <a
                href={artist.behanceUrl}
                target="_blank"
                rel="noreferrer"
                className="text-link"
              >
                Дизайн-портфолио на Behance <ArrowUpRight size={16} />
              </a>
            )}
          </div>
        </div>
      </section>

      {artist.cvMilestones.length > 0 && <section className="container section border-top-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">CV · Выставочный опыт и премии</span>
            <h2>
              Выставки <em>и признание</em>
            </h2>
          </div>
          <Link to="/media" className="text-link">
            Выставки и пресса <ArrowUpRight size={16} />
          </Link>
        </div>
        <div className="cv-timeline">
          {artist.cvMilestones.map((item) => (
            <div key={item.id} className="cv-row">
              <span className="cv-year tabular-nums">{item.year}</span>
              <div>
                <strong>{item.title}</strong>
                <p>{item.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>}

      {pressAndExhibitions.length > 0 && (
        <section className="container section border-top-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Отзывы, СМИ и хроника</span>
              <h2>
                Пресса <em>и отклики</em>
              </h2>
            </div>
            <Link to="/media" className="text-link">
              Все публикации <ArrowUpRight size={16} />
            </Link>
          </div>
          <div className="press-highlights">
            {pressAndExhibitions.map((item) => (
              <article key={item.id} className="press-quote-card">
                <span className="eyebrow">
                  {contentTypes[item.type]}
                  {item.location ? ` · ${item.location.trim()}` : ""}
                  {item.eventDate ? ` · ${item.eventDate}` : ""}
                </span>
                <h3>{item.title}</h3>
                {item.description && (
                  <p>
                    {item.description.length > 220
                      ? item.description.slice(0, 220).trimEnd() + "…"
                      : item.description}
                  </p>
                )}
                {/^https?:\/\//i.test(item.link) && (
                  <a href={item.link} target="_blank" rel="noreferrer" className="text-link">
                    Читать материал <ArrowUpRight size={14} />
                  </a>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {artist.materialHighlights.length > 0 && <section className="container section border-top-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Техника и сохранность</span>
            <h2>
              Материалы <em>и оформление</em>
            </h2>
          </div>
        </div>
        <div className="materials-grid">
          {artist.materialHighlights.map((m, idx) => (
            <article key={m.id} className="material-card">
              <span className="eyebrow">0{idx + 1}</span>
              <h3>{m.label}</h3>
              <p>{m.detail}</p>
            </article>
          ))}
        </div>
      </section>}

      <ArchiveBanner />
      {modal && <RequestModal action="Пригласить на просмотр" onClose={() => setModal(false)} />}
    </>
  );
}

export function Media() {
  const data = useMedia();
  const [tab, setTab] = useState<keyof typeof contentTypes>("interview");
  return (
    <>
      <section className="container page-head">
        <span className="eyebrow">Алексей Русин · A Rusin</span>
        <h1>
          Выставки <em>и пресса</em>
        </h1>
      </section>
      <section className="container media-section">
        <div className="tabs" role="tablist">
          {Object.entries(contentTypes).map(([key, label]) => (
            <button
              role="tab"
              aria-selected={tab === key}
              className={tab === key ? "active" : ""}
              key={key}
              onClick={() => setTab(key as keyof typeof contentTypes)}
            >
              {label}
            </button>
          ))}
        </div>
        {data.isLoading ? (
          <Loading />
        ) : data.error ? (
          <ErrorMessage message="Контент временно недоступен" />
        ) : (
          <div className="media-list">
            {data.data
              ?.filter((c) => c.type === tab)
              .map((c) => (
                <article key={c.id} className="media-card">
                  {c.embedUrl ? <EmbeddedMedia url={c.embedUrl} title={c.title} cover={c.coverUrl} /> : c.coverUrl ? <PublicImage src={c.coverUrl} alt={c.title} loading="lazy" /> : <div className="media-cover-placeholder"><span>ALAIN RUSIN</span><p>{c.title}</p></div>}
                  <div>
                    <span className="eyebrow">
                      {contentTypes[tab]}
                      {c.eventDate && ` · ${c.eventDate}`}
                    </span>
                    <h2>{c.type === "article" && c.slug ? <Link to={journalPath(c.slug)}>{c.title}</Link> : c.title}</h2>
                    {c.description && <p>{c.description}</p>}
                    {c.location && <p className="muted">{c.location}</p>}
                    {c.link && (
                      <a href={c.link} className="text-link" target="_blank" rel="noreferrer">
                        {tab === "interview" ? "Смотреть интервью" : "Открыть публикацию"}
                        <ArrowUpRight size={16} />
                      </a>
                    )}
                  </div>
                </article>
              ))}
            {!data.data?.some((c) => c.type === tab) && (
              <p className="empty-state">В этом разделе пока нет публикаций.</p>
            )}
          </div>
        )}
      </section>
      <ArchiveBanner />
    </>
  );
}
export function B2B() {
  const [action, setAction] = useState("");
  const artist = useArtistProfile();
  const works = useArtworks().data;
  const series = useSeries().data;
  const availableCount = works.filter((w) => w.status === "available").length;

  return (
    <>
      <section className="container page-head">
        <span className="eyebrow">Для профессионалов</span>
        <h1>
          Галереям
          <br />
          <em>и дизайнерам</em>
        </h1>
      </section>

      {artist.curatorialStatement.length > 0 && <section className="container curatorial-block">
        <div>
          <span className="eyebrow">Curatorial Statement</span>
          <h2>
            Концепция <em>экспозиции</em>
          </h2>
        </div>
        <div className="curatorial-copy">
          {artist.curatorialStatement.map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}
        </div>
      </section>}

      <section className="container b2b-section">
        <div className="b2b-list">
          {[
            [
              "Галереям и кураторам",
              "выставочные проекты, выставочное CV и актуальный кураторский каталог.",
              "Обсудить заказ",
            ],
            [
              "Дизайнерам интерьеров",
              "подбор работы в проект, арт-объекты на заказ и примерка в интерьер.",
              "Обсудить заказ",
            ],
            [
              "Коллекционерам",
              "приватные просмотры в мастерской в Санкт-Петербурге.",
              "Пригласить на просмотр",
            ],
          ].map(([title, text, button], i) => (
            <article key={title}>
              <span className="eyebrow">0{i + 1}</span>
              <div>
                <h2>{title}</h2>
                <p>
                  {title} — {text}
                </p>
                <button type="button" className="text-link" onClick={() => setAction(button)}>
                  {button}
                  <ArrowUpRight size={16} />
                </button>
              </div>
            </article>
          ))}
        </div>

        <div className="pdf-panel">
          <span className="eyebrow">A Rusin</span>
          <h2>
            Каталог <em>работ</em>
          </h2>
          <p className="muted pdf-summary tabular-nums">
            В PDF: {availableCount} работ в наличии · {series.length} серий{artist.cvMilestones.length > 0 ? " · CV и контакты" : " · Контакты"}
          </p>
          <img
            src={assetUrl("/images/seeds/aquatika.jpg")}
            alt="Акватика"
            loading="lazy"
            referrerPolicy="no-referrer"
          />
          <PdfButton />
        </div>
      </section>

      <section className="container section">
        <RequestForm action="Обсудить заказ" />
      </section>
      <ArchiveBanner />
      {action && <RequestModal action={action} onClose={() => setAction("")} />}
    </>
  );
}

export function Privacy() {
  const [title, ...lines] = privacyText.split("\n");
  return (
    <section className="container page-head privacy">
      <h1>{title}</h1>
      <div className="privacy-text">
        {lines.filter(Boolean).map((line, i) => /^\d+\. /.test(line) ? <h2 key={i}>{line}</h2> : <p key={i}>{line}</p>)}
      </div>
    </section>
  );
}
export function NotFound() {
  return (
    <section className="container not-found">
      <span className="eyebrow">404 / A Rusin</span>
      <h1>
        Этот зал временно
        <br />
        <em>на реставрации.</em>
      </h1>
      <p>Работа, которую вы ищете, — в другом разделе коллекции.</p>
      <Link to="/gallery" className="button">
        Вернуться в каталог <ArrowUpRight size={16} />
      </Link>
    </section>
  );
}
