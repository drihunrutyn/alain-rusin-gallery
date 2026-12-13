import { useEffect, useRef, useState, type FormEvent, type PointerEvent as ReactPointerEvent, type Ref } from "react";
import { Link, Redirect, useLocation, useSearch } from "wouter";
import {
  LayoutDashboard,
  Image,
  Inbox,
  FileText,
  Settings,
  LogOut,
  Plus,
  Pencil,
  Trash2,
  Check,
  ArrowUpRight,
  Eye,
  LockKeyhole,
  GripVertical,
  Archive,
  RotateCcw,
  Star,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { client } from "../lib/api";
import {
  useMe,
  useAdminWorks,
  useAdminSeries,
  useAdminContent,
  useAdminRequests,
  useAdminStats,
  useAdminSettings,
  useRooms,
  useSubscribers,
} from "../queries/gallery";
import {
  statuses,
  contentTypes,
  artworkSaveInput,
  contentInput,
  artworkPrice,
} from "../../shared/gallery";
import { isReservationExpired, statusLabel } from "../../shared/sort"; // adapted-by: runable
import { Loading, ErrorMessage, type Artwork } from "../components/gallery-ui";
import { ImageUpload } from "../components/upload";
import { EmbeddedMedia } from "../components/embedded-media";
import { ArtistAdmin } from "./artist-admin";
import { SeriesAdmin } from "./series-admin";
import { PdfButton } from "../components/pdf-catalog";
import { assetUrl } from "../lib/site";

type MediaItem = Awaited<ReturnType<typeof client.management.content>>[number];
type Request = Awaited<ReturnType<typeof client.management.requests>>[number];
const formObject = (form: HTMLFormElement) => Object.fromEntries(new FormData(form));
const errorText = (e: unknown) =>
  e instanceof Error ? e.message : "Не удалось сохранить изменения";
export function AdminLogin() {
  const me = useMe();
  const qc = useQueryClient();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [, navigate] = useLocation();
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError("");
    const data = formObject(e.currentTarget);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login: data.login, password: data.password }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      await qc.invalidateQueries();
      navigate("/admin");
    } catch (err) {
      setError(errorText(err));
    } finally {
      setPending(false);
    }
  }
  if (me.isLoading) return <Loading />;
  if (me.data) return <Redirect to="/admin" />;
  return (
    <main className="login-screen">
      <Link to="/" className="brand">
        <img src="/images/logo.png" alt="Alain Rusin" />
      </Link>
      <div className="login-panel">
        <LockKeyhole size={23} />
        <span className="eyebrow">Alain Rusin</span>
        <h1>Личный кабинет</h1>
        <form onSubmit={submit}>
          <label>
            Логин
            <input aria-label="Логин" name="login" autoComplete="username" required />
          </label>
          <label>
            Пароль
            <input
              aria-label="Пароль"
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>
          {error && <ErrorMessage message={error} />}
          <button className="button filled" disabled={pending}>
            {pending ? "Вход…" : "Войти"}
            <ArrowUpRight size={16} />
          </button>
        </form>
      </div>
      <Link to="/" className="text-link">
        Вернуться на сайт
      </Link>
    </main>
  );
}
export function Admin() {
  const me = useMe();
  const [path] = useLocation();
  const qc = useQueryClient();
  const section = path.split("/")[2] || "dashboard";
  const search = useSearch();
  const contentType = (new URLSearchParams(search).get("type") ||
    "interview") as keyof typeof contentTypes;
  const nav = [
    ["/admin", "Дашборд", LayoutDashboard],
    ["/admin/artworks", "Работы", Image],
    ["/admin/series", "Серии", Image],
    ["/admin/requests", "Заявки", Inbox],
    ...Object.entries(contentTypes).map(([type, title]) => [
      "/admin/content?type=" + type,
      title,
      FileText,
    ]),
    ["/admin/artist", "О художнике и CV", FileText],
    ["/admin/settings", "Настройки", Settings],
  ] as const;
  if (me.isLoading) return <Loading />;
  if (!me.data) return <Redirect to="/admin/login" />;
  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link to="/" className="brand">
          <img src="/images/logo.png" alt="Alain Rusin" />
        </Link>
        <p className="eyebrow">Личный кабинет</p>
        <nav aria-label="Управление сайтом">
          {nav.map(([href, title, Icon]) => (
            <Link
              key={String(href)}
              to={String(href)}
              className={
                href === (section === "content" ? "/admin/content?type=" + contentType : path)
                  ? "active"
                  : ""
              }
            >
              <Icon size={17} />
              {String(title)}
            </Link>
          ))}
        </nav>
        <div className="admin-sidebar-bottom">
          <Link to="/" className="text-link">
            Открыть сайт
            <ArrowUpRight size={15} />
          </Link>
          <button
            className="text-link"
            onClick={async () => {
              await fetch("/api/auth/logout", { method: "POST" });
              qc.clear();
              window.location.href = "/admin/login";
            }}
          >
            <LogOut size={16} /> Выйти
          </button>
        </div>
      </aside>
      <main className="admin-main">
        <div className="admin-topbar">
          <span>Алексей Русин · Alain Rusin</span>
          <span className="admin-secure">
            <LockKeyhole size={13} /> {me.data.login}
          </span>
        </div>
        {["artworks", "series", "content", "artist", "settings"].includes(section) && <p className="muted small">Изменения сохраняются сразу. Витрина и PDF обновляются в 10:00, 13:00, 16:00 и 19:00 по Москве. Срочное обновление: GitHub Actions → Deploy static storefront → Run workflow.</p>}
        {section === "dashboard" ? (
          <Dashboard />
        ) : section === "artworks" ? (
          <ArtworksAdmin />
        ) : section === "series" ? (
          <SeriesAdmin />
        ) : section === "requests" ? (
          <RequestsAdmin />
        ) : section === "content" ? (
          <ContentAdmin type={contentType in contentTypes ? contentType : "interview"} />
        ) : section === "artist" ? (
          <ArtistAdmin />
        ) : section === "settings" ? (
          <SettingsAdmin />
        ) : (
          <Redirect to="/admin" />
        )}
      </main>
    </div>
  );
}
function Chart({ data, title }: { data: { label: string; count: number }[]; title: string }) {
  const max = Math.max(...data.map((d) => d.count), 1);
  return (
    <div className="chart-card">
      <h3>{title}</h3>
      <svg viewBox="0 0 520 170" aria-label={title}>
        <title>{title}</title>
        {data.map((d, i) => (
          <g key={d.label}>
            <rect
              x={(i * 500) / data.length + 10}
              y={140 - (d.count / max) * 110}
              width={Math.max(4, 500 / data.length - 8)}
              height={Math.max(1, (d.count / max) * 110)}
              fill="#B8996F"
            >
              <title>
                {d.label}: {d.count}
              </title>
            </rect>
            {data.length < 10 && (
              <>
                <text x={(i * 500) / data.length + 12} y={158} fill="#A6A29B" fontSize="10">
                  {d.label.slice(5)}
                </text>
                <text
                  x={(i * 500) / data.length + 12}
                  y={130 - (d.count / max) * 110}
                  fill="#EDEAE4"
                  fontSize="10"
                >
                  {d.count}
                </text>
              </>
            )}
          </g>
        ))}
        <line x1="0" y1="141" x2="520" y2="141" stroke="#2A2A2A" />
      </svg>
    </div>
  );
}
function Dashboard() {
  const stats = useAdminStats(true);
  const qc = useQueryClient();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  async function process(id: string) {
    setBusy(id);
    try {
      await client.management.processRequest({ id, status: "processed" });
      await qc.invalidateQueries();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy("");
    }
  }
  if (stats.isLoading) return <Loading />;
  if (stats.error || !stats.data) return <ErrorMessage message="Не удалось загрузить метрики" />;
  const s = stats.data;
  return (
    <>
      <div className="admin-page-heading">
        <div>
          <span className="eyebrow">Личный кабинет</span>
          <h1>Дашборд</h1>
        </div>
        <PdfButton />
      </div>
      <div className="stats-grid">
        {([
          ["Работ в наличии", s.available, Image],
          ["Новые заявки", s.newRequests, Inbox],
          ["Просмотры за 30 дней", s.views30, Eye],
        ] as const).map(([label, value, Icon]) => (
          <div className="stat-card" key={String(label)}>
            <div>
              <span>{String(label)}</span>
              <Icon size={19} />
            </div>
            <strong>{String(value)}</strong>
          </div>
        ))}
      </div>
      <div className="charts-grid">
        <Chart data={s.months} title="Заявки по месяцам" />
        <Chart data={s.days} title="Просмотры по дням" />
      </div>
      <div className="dashboard-lists">
        <section className="admin-card">
          <h3>Топ-5 работ по просмотрам</h3>
          {s.top.map((a) => (
            <Link className="top-artwork" key={a.id} to={`/artwork/${a.id}`}>
              <span>{a.title}</span>
              <span>{a.views}</span>
            </Link>
          ))}
        </section>
        <section className="admin-card">
          <h3>Последние заявки</h3>
          {!s.recent.length && <p className="muted">Заявок пока нет</p>}
          {s.recent.map((r) => (
            <div className="request-row" key={r.id}>
              <div>
                <strong>{r.clientName}</strong>
                <p>{r.artworkTitle || r.message.split("\n")[0]}</p>
              </div>
              {r.status === "new" ? (
                <button
                  className="small-button"
                  disabled={busy === r.id}
                  onClick={() => void process(r.id)}
                >
                  Обработана
                </button>
              ) : (
                <Check size={16} />
              )}
            </div>
          ))}
        </section>
      </div>
      {error && <ErrorMessage message={error} />}
    </>
  );
}
// adapted-by: runable — admin features (reorder, archive, status, multiphoto) written from scratch for main.
type ImageKind = "main" | "detail" | "frame" | "scale";
type ImageItem = { id: string; url: string; kind: ImageKind; alt: string };
const imageKinds: Record<ImageKind, string> = { main: "Основное", detail: "Деталь", frame: "В раме", scale: "Масштаб" };
const MAX_IMAGES = 5;
const UNDO_MS = 6000;

function movedList<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item!);
  return next;
}
const sameOrder = (a: { id: string }[], b: { id: string }[]) => a.length === b.length && a.every((x, i) => x.id === b[i]!.id);

// Pointer drag by handle + keyboard shift (alt+arrows). Positions are tracked synchronously so fast
// pointer events never read a stale order.
function useSortable<T extends { id: string }>(
  items: T[],
  onPreview: (next: T[]) => void,
  onCommit: (next: T[], previous: T[]) => void,
) {
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const cbs = useRef({ onPreview, onCommit });
  cbs.current = { onPreview, onCommit };
  const els = useRef(new Map<string, HTMLElement>());
  const latest = useRef<T[]>(items);
  const session = useRef<{ previous: T[]; working: T[] } | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  if (!session.current) latest.current = items;

  const place = (next: T[]) => {
    latest.current = next;
    if (session.current) session.current.working = next;
    cbs.current.onPreview(next);
  };
  const shift = (id: string, delta: number) => {
    const list = latest.current;
    const from = list.findIndex((x) => x.id === id);
    const to = from + delta;
    if (from < 0 || to < 0 || to >= list.length) return;
    const next = movedList(list, from, to);
    latest.current = next;
    cbs.current.onPreview(next);
    cbs.current.onCommit(next, list);
  };
  const startDrag = (id: string, e: ReactPointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const previous = latest.current;
    session.current = { previous, working: previous };
    setDraggingId(id);
    const move = (ev: PointerEvent) => {
      const s = session.current;
      if (!s) return;
      const list = s.working;
      const from = list.findIndex((x) => x.id === id);
      let to = list.length - 1;
      for (let i = 0; i < list.length; i++) {
        const el = els.current.get(list[i]!.id);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (ev.clientY < r.top + r.height / 2) { to = i; break; }
      }
      if (from >= 0 && to !== from) place(movedList(list, from, to));
    };
    const end = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      const s = session.current;
      session.current = null;
      setDraggingId(null);
      if (s && !sameOrder(s.working, s.previous)) cbs.current.onCommit(s.working, s.previous);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };
  const register = (id: string) => (el: HTMLElement | null) => {
    if (el) els.current.set(id, el);
    else els.current.delete(id);
  };
  return { startDrag, shift, register, draggingId };
}

const sortByOrder = (list: Artwork[]) =>
  [...list].sort((a, b) => (a.manualOrder ?? Number.POSITIVE_INFINITY) - (b.manualOrder ?? Number.POSITIVE_INFINITY));
const effectiveArtwork = (a: Artwork) => (isReservationExpired(a) ? { ...a, status: "available", reservedUntil: null } : a);

function ArtworksAdmin() {
  const data = useAdminWorks(true);
  const series = useAdminSeries().data || [];
  const qc = useQueryClient();
  const [edit, setEdit] = useState<Artwork | "new" | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [rows, setRows] = useState<Artwork[]>([]);
  const [undo, setUndo] = useState<{ message: string; previous: Artwork[] } | null>(null);

  useEffect(() => {
    if (data.data) setRows(sortByOrder(data.data));
  }, [data.data]);
  useEffect(() => {
    if (!undo) return;
    const timer = window.setTimeout(() => setUndo(null), UNDO_MS);
    return () => window.clearTimeout(timer);
  }, [undo]);

  async function persistOrder(next: Artwork[], previous: Artwork[], message: string, undoable = true) {
    setRows(next);
    setError("");
    setUndo(undoable ? { message, previous } : null);
    try {
      await client.management.saveOrder({ ids: next.map((a) => a.id) });
      await qc.invalidateQueries();
    } catch (e) {
      setRows(previous);
      setUndo(null);
      setError(errorText(e));
    }
  }
  const sortable = useSortable(
    rows,
    setRows,
    (next, previous) => void persistOrder(next as Artwork[], previous as Artwork[], "Порядок изменён"),
  );

  async function remove(id: string) {
    if (!window.confirm("Удалить работу из каталога?")) return;
    setBusy(id);
    try {
      await client.management.deleteArtwork({ id });
      await qc.invalidateQueries();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy("");
    }
  }
  async function archive(a: Artwork) {
    const archiving = !a.archived;
    const question = archiving
      ? `Архивировать «${a.title}»? Работа исчезнет с сайта (страница ответит 404). Вернуть можно в любой момент.`
      : `Вернуть «${a.title}» в каталог?`;
    if (!window.confirm(question)) return;
    setBusy(a.id);
    try {
      await client.management.setArchived({ id: a.id, archived: archiving });
      await qc.invalidateQueries();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy("");
    }
  }
  async function featured(a: Artwork) {
    setBusy(a.id);
    const key = data.data;
    qc.setQueryData(
      data.queryKey,
      data.data?.map((w) => (w.id === a.id ? { ...w, isFeatured: !w.isFeatured } : w)),
    );
    try {
      await client.management.saveArtwork(artworkSaveInput.parse({ ...a, isFeatured: !a.isFeatured }));
      await qc.invalidateQueries();
    } catch (e) {
      qc.setQueryData(data.queryKey, key);
      setError(errorText(e));
    } finally {
      setBusy("");
    }
  }
  function undoLast() {
    if (!undo) return;
    const current = rows;
    void persistOrder(undo.previous, current, "", false);
  }
  return (
    <>
      <div className="admin-page-heading">
        <h1>Работы</h1>
        <button className="button" onClick={() => setEdit("new")}>
          <Plus size={16} />
          Добавить работу
        </button>
      </div>
      {error && <ErrorMessage message={error} />}{" "}
      {edit ? (
        <ArtworkEditor
          artwork={edit === "new" ? undefined : edit}
          onClose={() => setEdit(null)}
          onSaved={async () => {
            setEdit(null);
            await qc.invalidateQueries();
          }}
        />
      ) : data.isLoading ? (
        <Loading />
      ) : data.error ? (
        <ErrorMessage message="Не удалось загрузить работы" />
      ) : (
        <>
          <p className="muted small">
            Перетаскивайте строку за маркер ⋮⋮ или выберите маркер и нажмите Alt + стрелку вверх/вниз.
            Порядок влияет на сортировку «Рекомендуемый».
          </p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th aria-label="Порядок" />
                  <th>Работа</th>
                  <th>Серия</th>
                  <th>Цена</th>
                  <th>Статус</th>
                  <th>На главной</th>
                  <th>Действия</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((raw, index) => {
                  const a = effectiveArtwork(raw);
                  return (
                    <tr
                      key={a.id}
                      ref={sortable.register(a.id) as unknown as Ref<HTMLTableRowElement>}
                      className={[sortable.draggingId === a.id ? "dragging" : "", a.archived ? "archived" : ""].join(" ").trim()}
                    >
                      <td>
                        <button
                          type="button"
                          className="drag-handle"
                          aria-label={`Переместить ${a.title}. Alt + стрелки для перемещения`}
                          onPointerDown={(e) => sortable.startDrag(a.id, e)}
                          onKeyDown={(e) => {
                            if (!e.altKey) return;
                            if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                              e.preventDefault();
                              sortable.shift(a.id, e.key === "ArrowUp" ? -1 : 1);
                            }
                          }}
                        >
                          <GripVertical size={16} />
                        </button>
                      </td>
                      <td>
                        <div className="table-art">
                          <img src={assetUrl(a.imageUrl)} alt={a.title} />
                          <span>
                            {a.title}
                            <small>
                              {a.year} · {a.dimensions}
                              {a.archived && " · в архиве"}
                            </small>
                          </span>
                        </div>
                      </td>
                      <td>{series.find((s) => s.slug === a.series)?.title}</td>
                      <td>{artworkPrice(a) || "—"}</td>
                      <td>{statusLabel(a.status, a.reservedUntil)}</td>
                      <td>
                        <input
                          type="checkbox"
                          checked={a.isFeatured}
                          onChange={() => void featured(raw)}
                          disabled={busy === a.id}
                          aria-label={`${a.title} — на главной`}
                        />
                      </td>
                      <td>
                        <div className="table-actions">
                          <button aria-label={`Редактировать ${a.title}`} onClick={() => setEdit(raw)}>
                            <Pencil size={16} />
                          </button>
                          <button
                            aria-label={`${a.archived ? "Вернуть" : "Архивировать"} ${a.title}`}
                            disabled={busy === a.id}
                            onClick={() => void archive(raw)}
                          >
                            {a.archived ? <RotateCcw size={16} /> : <Archive size={16} />}
                          </button>
                          <button
                            aria-label={`Удалить ${a.title}`}
                            disabled={busy === a.id}
                            onClick={() => void remove(a.id)}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
      {undo && (
        <div className="undo-toast" role="status">
          <span>{undo.message}</span>
          <button type="button" className="small-button" onClick={undoLast}>
            Отменить
          </button>
        </div>
      )}
    </>
  );
}
function imageSetFrom(artwork?: Artwork): ImageItem[] {
  const source = artwork?.images?.length
    ? artwork.images
    : artwork?.imageUrl
      ? [{ url: artwork.imageUrl, kind: "main" as const, alt: "" }]
      : [];
  return source.map((img, i) => ({ id: `${i}-${img.url}`, url: img.url, kind: img.kind, alt: img.alt ?? "" }));
}
function ImageSetEditor({ images, onChange }: { images: ImageItem[]; onChange: (next: ImageItem[]) => void }) {
  const [adding, setAdding] = useState(0);
  const [imageError, setImageError] = useState("");
  const sortable = useSortable(images, onChange, () => undefined);
  const ensureMain = (list: ImageItem[]) => {
    if (!list.length) return list;
    const mainIndex = list.findIndex((img) => img.kind === "main");
    if (mainIndex === -1) return list.map((img, i) => (i === 0 ? { ...img, kind: "main" as const } : img));
    return list.map((img, i) => (i !== mainIndex && img.kind === "main" ? { ...img, kind: "detail" as const } : img));
  };
  function add(url: string) {
    if (!url) return;
    if (images.length >= MAX_IMAGES) return setImageError(`Не больше ${MAX_IMAGES} фотографий`);
    setImageError("");
    onChange(ensureMain([...images, { id: crypto.randomUUID(), url, kind: images.length ? "detail" : "main", alt: "" }]));
    setAdding((n) => n + 1);
  }
  function makeMain(id: string) {
    const target = images.find((img) => img.id === id);
    if (!target) return;
    const rest = images.filter((img) => img.id !== id).map((img) => (img.kind === "main" ? { ...img, kind: "detail" as const } : img));
    onChange([{ ...target, kind: "main" }, ...rest]);
  }
  function remove(id: string) {
    onChange(ensureMain(images.filter((img) => img.id !== id)));
  }
  function setKind(id: string, kind: ImageKind) {
    onChange(ensureMain(images.map((img) => (img.id === id ? { ...img, kind } : img.kind === "main" && kind === "main" ? { ...img, kind: "detail" as const } : img))));
  }
  return (
    <div className="image-set">
      <h3>Фотографии ({images.length}/{MAX_IMAGES})</h3>
      {images.length > 1 && (
        <ol className="image-thumbs" aria-label="Порядок фотографий">
          {images.map((img, index) => (
            <li
              key={img.id}
              ref={sortable.register(img.id) as unknown as Ref<HTMLLIElement>}
              className={sortable.draggingId === img.id ? "dragging" : ""}
            >
              <button
                type="button"
                className="drag-handle"
                aria-label={`Переместить фото ${index + 1}. Alt + стрелки для перемещения`}
                onPointerDown={(e) => sortable.startDrag(img.id, e)}
                onKeyDown={(e) => {
                  if (!e.altKey) return;
                  if (e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "ArrowRight" || e.key === "ArrowDown") {
                    e.preventDefault();
                    const delta = e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 1;
                    sortable.shift(img.id, delta);
                  }
                }}
              >
                <GripVertical size={14} />
              </button>
              <img src={assetUrl(img.url)} alt={img.alt || `Фото ${index + 1}`} />
              <select aria-label={`Тип фото ${index + 1}`} value={img.kind} onChange={(e) => setKind(img.id, e.target.value as ImageKind)}>
                {Object.entries(imageKinds).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
              <div className="table-actions">
                <button type="button" aria-label={`Сделать основным фото ${index + 1}`} disabled={img.kind === "main"} onClick={() => makeMain(img.id)}>
                  <Star size={14} />
                </button>
                <button type="button" aria-label={`Удалить фото ${index + 1}`} onClick={() => remove(img.id)}>
                  <Trash2 size={14} />
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}
      {images.length === 1 && (
        <div className="image-single">
          <img src={assetUrl(images[0]!.url)} alt={images[0]!.alt || "Основное фото"} />
          <button type="button" className="small-button" onClick={() => remove(images[0]!.id)}>Удалить фото</button>
        </div>
      )}
      {images.length < MAX_IMAGES && (
        <ImageUpload key={adding} value="" onChange={add} />
      )}
      {imageError && <ErrorMessage message={imageError} />}
    </div>
  );
}
function ArtworkEditor({
  artwork,
  onClose,
  onSaved,
}: {
  artwork?: Artwork;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [images, setImages] = useState<ImageItem[]>(() => imageSetFrom(artwork));
  const seriesQuery = useAdminSeries();
  const series = (seriesQuery.data || []).filter(s => !s.archived || s.slug === artwork?.series);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [onRequest, setOnRequest] = useState(artwork?.priceOnRequest ?? false);
  const initialStatus = artwork && isReservationExpired(artwork) ? "available" : artwork?.status ?? "available";
  const [status, setStatus] = useState(initialStatus);
  const [reservedUntil, setReservedUntil] = useState(artwork && !isReservationExpired(artwork) ? artwork.reservedUntil ?? "" : "");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = formObject(e.currentTarget);
    setError("");
    const main = images.find((img) => img.kind === "main") ?? images[0];
    if (!main) return setError("Добавьте хотя бы одну фотографию");
    const parsed = artworkSaveInput.safeParse({
          ...d,
          id: artwork?.id,
          price: d.priceOnRequest === "on" || !String(d.price ?? "").trim() ? undefined : Number(d.price),
          priceOnRequest: d.priceOnRequest === "on",
          year: Number(d.year),
          isFeatured: d.isFeatured === "on",
          status,
          reservedUntil: status === "reserved" && reservedUntil ? reservedUntil : null,
          archived: artwork?.archived ?? false,
          manualOrder: artwork?.manualOrder ?? undefined,
          imageUrl: main.url,
          images: images.map(({ url, kind, alt }) => ({ url, kind, alt })),
    });
    if (!parsed.success) {
      setFieldErrors(Object.fromEntries(parsed.error.issues.map(issue => [String(issue.path[0]), issue.message])));
      if (parsed.error.issues.some(issue => !["dimensions", "price"].includes(String(issue.path[0])))) setError(parsed.error.issues[0]?.message || "Проверьте поля");
      return;
    }
    if (status === "reserved" && !reservedUntil) return setError("Укажите срок брони");
    setFieldErrors({});
    setPending(true);
    try {
      await client.management.saveArtwork(parsed.data);
      await onSaved();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setPending(false);
    }
  }
  return (
    <form className="admin-editor" onSubmit={submit}>
      <h2>{artwork ? "Редактировать работу" : "Добавить работу"}</h2>
      <div className="editor-grid">
        <div className="editor-fields">
          <label>
            Название
            <input aria-label="Название" name="title" defaultValue={artwork?.title} required />
          </label>
          <div className="two-cols">
            <label>
              Серия
              <select aria-label="Серия" name="series" defaultValue={artwork?.series}>
                {series.map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {s.title}{s.archived ? " (архив)" : ""}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Год
              <input
                    aria-label="Год"
                name="year"
                type="number"
                min="1900"
                max="2100"
                defaultValue={artwork?.year ?? 2026}
                required
              />
            </label>
          </div>
          <label>
            Техника
            <input aria-label="Техника" name="technique" defaultValue={artwork?.technique} />
          </label>
          <div className="two-cols">
            <label>
              Размеры
              <input aria-label="Размеры" name="dimensions" defaultValue={artwork?.dimensions} placeholder="21×30 см" aria-invalid={!!fieldErrors.dimensions} aria-describedby={fieldErrors.dimensions ? "dimensions-error" : undefined} />
              {fieldErrors.dimensions && <small id="dimensions-error" role="alert">{fieldErrors.dimensions}</small>}
            </label>
            <label>
              Цена, ₽
              <input
                aria-label="Цена, ₽"
                name="price"
                inputMode="numeric"
                disabled={onRequest}
                aria-invalid={!!fieldErrors.price}
                aria-describedby={fieldErrors.price ? "price-error" : undefined}
                defaultValue={artwork && !artwork.priceOnRequest ? artwork.price : ""}
              />
              {fieldErrors.price && !onRequest && <small id="price-error" role="alert">{fieldErrors.price}</small>}
            </label>
          </div>
          <label className="consent"><input type="checkbox" name="priceOnRequest" checked={onRequest} onChange={e => setOnRequest(e.target.checked)} />Стоимость по запросу</label>
          {artwork && <small className="muted">Кат. № {artwork.catalogNumber} · /artwork/{artwork.slug}/</small>}
          <label>
            Оформление
            <input aria-label="Оформление" name="framing" defaultValue={artwork?.framing} />
          </label>
          <div className="two-cols">
            <label>
              Статус
              <select aria-label="Статус" name="status" value={status} onChange={(e) => setStatus(e.target.value)}>
                {Object.entries(statuses).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            {status === "reserved" && (
              <label>
                Бронь до
                <input aria-label="Бронь до" name="reservedUntil" type="date" value={reservedUntil} onChange={(e) => setReservedUntil(e.target.value)} required />
                <small className="muted">После этой даты работа снова станет «В наличии».</small>
              </label>
            )}
          </div>
          <label>
            Описание
            <textarea
              aria-label="Описание"
              name="description"
              rows={4}
              defaultValue={artwork?.description}
            />
          </label>
          <label className="consent">
            <input
              aria-label="Показывать на главной"
              name="isFeatured"
              type="checkbox"
              defaultChecked={artwork?.isFeatured}
            />
            <span>Показывать на главной</span>
          </label>
        </div>
        <ImageSetEditor images={images} onChange={setImages} />
      </div>
      {error && <ErrorMessage message={error} />}
      <div className="form-actions">
        <button className="button filled" disabled={pending || !images.length || seriesQuery.isLoading || !series.length}>
          {pending ? "Сохранение…" : "Сохранить"}
        </button>
        <button type="button" className="button" onClick={onClose}>
          Отмена
        </button>
      </div>
    </form>
  );
}
function contactHref(contact: string) {
  if (contact.startsWith("@")) return "https://t.me/" + contact.slice(1);
  if (contact.includes("@")) return "mailto:" + contact;
  if (contact.startsWith("https://t.me/")) return contact;
  return "tel:" + contact.replace(/[^+\d]/g, "");
}
function RequestsAdmin() {
  const data = useAdminRequests(true);
  const subscriptions = useSubscribers(true);
  const [filter, setFilter] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const qc = useQueryClient();
  async function process(r: Request) {
    setBusy(r.id);
    try {
      await client.management.processRequest({
        id: r.id,
        status: r.status === "new" ? "processed" : "new",
      });
      await qc.invalidateQueries();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy("");
    }
  }
  return (
    <>
      <div className="admin-page-heading">
        <h1>Заявки</h1>
      </div>
      <div className="tabs">
        {[
          ["", "Все заявки"],
          ["new", "Новые"],
          ["processed", "Обработанные"],
        ].map(([key, title]) => (
          <button
            key={key}
            className={filter === key ? "active" : ""}
            onClick={() => setFilter(key)}
          >
            {title}
          </button>
        ))}
      </div>
      {error && <ErrorMessage message={error} />}{" "}
      {data.isLoading ? (
        <Loading />
      ) : data.error ? (
        <ErrorMessage message="Не удалось загрузить заявки" />
      ) : (
        <div className="requests-list">
          {data.data
            ?.filter((r) => !filter || r.status === filter)
            .map((r) => (
              <article className="request-card" key={r.id}>
                <div>
                  <span className="eyebrow">
                    {new Date(r.createdAt).toLocaleDateString("ru-RU")} ·{" "}
                    {r.status === "new" ? "Новая" : "Обработана"}
                  </span>
                  <h3>{r.clientName}</h3>
                  <a className="text-link" href={contactHref(r.clientContact)}>
                    {r.clientContact}
                    <ArrowUpRight size={14} />
                  </a>
                  {r.artworkTitle && <p>{r.artworkTitle}</p>}
                  <p className="muted">{r.message}</p>
                </div>
                <button className="button" disabled={busy === r.id} onClick={() => void process(r)}>
                  {r.status === "new" ? "Обработана" : "Вернуть в новые"}
                </button>
              </article>
            ))}
          {!data.data?.filter((r) => !filter || r.status === filter).length && (
            <p className="empty-state">Заявок пока нет</p>
          )}
        </div>
      )}
      <section className="admin-card">
        <h3>Подписчики на новые работы</h3>
        {subscriptions.isLoading ? (
          <Loading />
        ) : subscriptions.data?.length ? (
          subscriptions.data.map((s) => (
            <p key={s.id}>
              <a href={`mailto:${s.email}`}>{s.email}</a>
              <span className="muted small">
                {" "}
                · {new Date(s.createdAt).toLocaleDateString("ru-RU")}
              </span>
            </p>
          ))
        ) : (
          <p className="muted">Подписчиков пока нет</p>
        )}
      </section>
    </>
  );
}
function ContentAdmin({ type }: { type: keyof typeof contentTypes }) {
  const data = useAdminContent(true);
  const qc = useQueryClient();
  const [edit, setEdit] = useState<MediaItem | "new" | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  async function remove(id: string) {
    if (!window.confirm("Удалить публикацию?")) return;
    setBusy(id);
    try {
      await client.management.deleteContent({ id });
      await qc.invalidateQueries();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy("");
    }
  }
  return (
    <>
      <div className="admin-page-heading">
        <h1>{contentTypes[type]}</h1>
        <button className="button" onClick={() => setEdit("new")}>
          <Plus size={16} />
          Добавить
        </button>
      </div>
      {error && <ErrorMessage message={error} />}{" "}
      {edit ? (
        <ContentEditor
          item={edit === "new" ? undefined : edit}
          type={type}
          onClose={() => setEdit(null)}
          onSaved={async () => {
            setEdit(null);
            await qc.invalidateQueries();
          }}
        />
      ) : data.isLoading ? (
        <Loading />
      ) : data.error ? (
        <ErrorMessage message="Не удалось загрузить контент" />
      ) : (
        <div className="admin-card">
          {data.data
            ?.filter((c) => c.type === type)
            .map((c) => (
              <div className="content-admin-row" key={c.id}>
                <div>
                  <h3>{c.title}</h3>
                  <p className="muted small">{c.eventDate || c.link}</p>
                </div>
                <div className="table-actions">
                  <button aria-label="Редактировать публикацию" onClick={() => setEdit(c)}>
                    <Pencil size={17} />
                  </button>
                  <button
                    aria-label="Удалить публикацию"
                    disabled={busy === c.id}
                    onClick={() => void remove(c.id)}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
            ))}
          {!data.data?.some((c) => c.type === type) && <p className="muted">Публикаций пока нет</p>}
        </div>
      )}
    </>
  );
}
function ContentEditor({
  item,
  type,
  onClose,
  onSaved,
}: {
  item?: MediaItem;
  type: keyof typeof contentTypes;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [editorType, setEditorType] = useState(item?.type ?? type);
  const [imageUrl, setImageUrl] = useState(item?.imageUrl || "");
  const [coverUrl, setCoverUrl] = useState(item?.coverUrl || "");
  const [videoUrl, setVideoUrl] = useState(item?.embedUrl || "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = formObject(e.currentTarget);
    setPending(true);
    try {
      await client.management.saveContent(contentInput.parse({ ...d, id: item?.id, imageUrl, coverUrl }));
      await onSaved();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setPending(false);
    }
  }
  return (
    <form className="admin-editor" onSubmit={submit}>
      <div className="editor-grid">
        <div className="editor-fields">
          <label>
            Тип
            <select aria-label="Тип" name="type" value={editorType} onChange={e => setEditorType(e.target.value as keyof typeof contentTypes)}>
              {Object.entries(contentTypes).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            Заголовок
            <input aria-label="Заголовок" name="title" defaultValue={item?.title} required />
          </label>
          <label>
            Описание
            <textarea
              aria-label="Описание"
              name="description"
              rows={4}
              defaultValue={item?.description}
            />
          </label>
          {editorType === "article" && <label>Текст для журнала (Markdown, необязательно)<textarea aria-label="Текст для журнала" name="body" rows={9} maxLength={50000} defaultValue={item?.body} /></label>}
          <label>
            Ссылка
            <input aria-label="Ссылка" name="link" type="url" defaultValue={item?.link} />
          </label>
          <label>
            Ссылка на видео
            <input aria-label="Ссылка на видео" name="embedUrl" type="url" value={videoUrl} onChange={e => setVideoUrl(e.target.value)} />
            <small className="muted">
              Вставьте исходную ссылку на любую платформу или видеофайл. В базе сохраняется исходный URL.
            </small>
          </label>
          {videoUrl && <EmbeddedMedia url={videoUrl} title={item?.title || "Превью видео"} cover={coverUrl} />}
          <div className="two-cols">
            <label>
              Локация
              <input aria-label="Локация" name="location" defaultValue={item?.location} />
            </label>
            <label>
              Дата
              <input
                aria-label="Дата"
                name="eventDate"
                type="date"
                defaultValue={item?.eventDate}
              />
            </label>
          </div>
        </div>
        <ImageUpload type="content" value={imageUrl} onChange={setImageUrl} />
        <p className="muted">Обложка видео / публикации</p>
        <ImageUpload type="content" value={coverUrl} onChange={setCoverUrl} />
      </div>
      {error && <ErrorMessage message={error} />}
      <div className="form-actions">
        <button className="button filled" disabled={pending}>
          {pending ? "Сохранение…" : "Сохранить"}
        </button>
        <button type="button" className="button" onClick={onClose}>
          Отмена
        </button>
      </div>
    </form>
  );
}
function SettingsAdmin() {
  const data = useAdminSettings(true);
  const rooms = useRooms();
  const qc = useQueryClient();
  const [roomUrl, setRoomUrl] = useState("");
  const [state, setState] = useState("");
  const [pending, setPending] = useState(false);
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = formObject(e.currentTarget);
    setPending(true);
    try {
      await client.management.saveSettings({ email: String(d.email), city: String(d.city) });
      await qc.invalidateQueries();
      setState("Настройки сохранены");
    } catch (err) {
      setState(errorText(err));
    } finally {
      setPending(false);
    }
  }
  async function password(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = formObject(e.currentTarget);
    setPending(true);
    try {
      await client.management.password({
        currentPassword: String(d.currentPassword),
        newPassword: String(d.newPassword),
      });
      await fetch("/api/auth/logout", { method: "POST" });
      window.location.href = "/admin/login";
    } catch (err) {
      setState(errorText(err));
    } finally {
      setPending(false);
    }
  }
  if (data.isLoading) return <Loading />;
  if (data.error || !data.data) return <ErrorMessage message="Не удалось загрузить настройки" />;
  return (
    <>
      <div className="admin-page-heading">
        <h1>Настройки</h1>
      </div>
      {state && <output className="form-status">{state}</output>}
      <div className="settings-grid">
        <form className="admin-card editor-fields" onSubmit={save}>
          <h3>Реквизиты для PDF</h3>
          <label>
            Email
            <input aria-label="Email" name="email" type="email" defaultValue={data.data.email} />
          </label>
          <label>
            Город
            <input aria-label="Город" name="city" defaultValue={data.data.city} required />
          </label>
          <button className="button" disabled={pending}>
            Сохранить
          </button>
          <p className="muted small">
            Telegram-уведомления:{" "}
            {data.data.telegramConfigured
              ? "подключены"
              : "не подключены — задайте TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID в окружении сервера"}
          </p>
          <PdfButton />
        </form>
        <form className="admin-card editor-fields" onSubmit={password}>
          <h3>Смена пароля</h3>
          <label>
            Текущий пароль
            <input
              aria-label="Текущий пароль"
              name="currentPassword"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>
          <label>
            Новый пароль
            <input
              aria-label="Новый пароль"
              name="newPassword"
              type="password"
              minLength={12}
              autoComplete="new-password"
              required
            />
          </label>
          <p className="muted small">
            Не менее 12 символов. После смены все сессии будут завершены.
          </p>
          <button className="button" disabled={pending}>
            Сменить пароль
          </button>
        </form>
      </div>
      <section className="admin-card">
        <h3>Фоны интерьеров</h3>
        <ImageUpload type="rooms" value={roomUrl} onChange={setRoomUrl} />
        <button
          className="button"
          disabled={!roomUrl || pending}
          onClick={async () => {
            setPending(true);
            try {
              await client.management.saveRoom({ imageUrl: roomUrl });
              setRoomUrl("");
              await qc.invalidateQueries();
            } catch (err) {
              setState(errorText(err));
            } finally {
              setPending(false);
            }
          }}
        >
          Добавить интерьер
        </button>
        <div className="rooms-admin">
          {rooms.data?.map((r) => (
            <div key={r.id}>
              <img src={assetUrl(r.imageUrl)} alt="Интерьер" />
              <button
                className="small-button"
                onClick={async () => {
                  if (window.confirm("Удалить фон интерьера?")) {
                    try {
                      await client.management.deleteRoom({ id: r.id });
                      await qc.invalidateQueries();
                    } catch (err) {
                      setState(errorText(err));
                    }
                  }
                }}
              >
                Удалить
              </button>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
