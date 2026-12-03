import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { artistInput, type ArtistProfile } from "../../shared/artist-profile";
import { client, orpc } from "../lib/api";
import { ErrorMessage, Loading } from "../components/gallery-ui";
import { ImageUpload } from "../components/upload";

export function ArtistAdmin() {
  const query = useQuery(orpc.management.artistProfile.queryOptions());
  if (query.isLoading) return <Loading />;
  if (!query.data) return <ErrorMessage message="Не удалось загрузить профиль художника" />;
  return <ArtistEditor initial={query.data} />;
}

function ArtistEditor({ initial }: { initial: ArtistProfile }) {
  const [draft, setDraft] = useState(initial);
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);
  const qc = useQueryClient();
  function change<K extends keyof ArtistProfile>(key: K, value: ArtistProfile[K]) {
    setNotice("");
    setDraft(current => ({ ...current, [key]: value }));
  }
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = artistInput.safeParse(draft);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setNotice(`Проверьте поля: ${issue?.message || "некорректные данные"}`);
      return;
    }
    setPending(true);
    setNotice("");
    try {
      const saved = await client.management.saveArtistProfile(parsed.data);
      setDraft(saved);
      qc.setQueryData(orpc.management.artistProfile.queryOptions().queryKey, saved);
      await qc.invalidateQueries({ queryKey: orpc.gallery.profile.queryOptions().queryKey });
      setNotice("Сохранено. Витрина и её PDF обновятся при ближайшей публикации.");
    } catch (error) {
      setNotice(`Не сохранено: ${error instanceof Error ? error.message : "ошибка сервера"}`);
    } finally { setPending(false); }
  }
  return <>
    <div className="admin-page-heading"><h1>О художнике и CV</h1></div>
    <form onSubmit={save}>
      <fieldset className="editor-fields artist-fields" disabled={pending}>
        <section className="admin-card editor-fields">
          <h3>Профиль и главная страница</h3>
          <div className="settings-grid">
            {([
              ["name", "Имя на русском", 100], ["latinName", "Имя латиницей", 100],
              ["city", "Город в профиле", 100], ["behanceUrl", "Ссылка на Behance (HTTPS)", 500],
            ] as const).map(([key, label, max]) => <label key={key}>{label}<input required={key !== "behanceUrl"} maxLength={max} type={key === "behanceUrl" ? "url" : "text"} value={draft[key]} onChange={e => change(key, e.target.value)} /></label>)}
          </div>
          <label>Строка наград на главной и в PDF<textarea maxLength={600} value={draft.awardLine} onChange={e => change("awardLine", e.target.value)} /></label>
          <label>Цитата на главной<textarea maxLength={1000} value={draft.homeLead} onChange={e => change("homeLead", e.target.value)} /></label>
          <p>Портрет художника</p>
          <ImageUpload value={draft.portraitUrl} onChange={value => change("portraitUrl", value)} fileOnly />
        </section>
        <TextRows title="Биография" max={20} maxLength={2000} rows={draft.aboutParagraphs} setRows={rows => change("aboutParagraphs", rows)} />
        <section className="admin-card editor-fields">
          <h3>Выставочное CV</h3>
          {draft.cvMilestones.map((row, i) => <div key={row.id} className="editor-fields artist-row">
            <label>Год или период<input required maxLength={40} value={row.year} onChange={e => change("cvMilestones", replace(draft.cvMilestones, i, { ...row, year: e.target.value }))} /></label>
            <label>Событие<input required maxLength={250} value={row.title} onChange={e => change("cvMilestones", replace(draft.cvMilestones, i, { ...row, title: e.target.value }))} /></label>
            <label>Площадка или подробности<textarea maxLength={450} value={row.detail} onChange={e => change("cvMilestones", replace(draft.cvMilestones, i, { ...row, detail: e.target.value }))} /></label>
            <RowActions rows={draft.cvMilestones} index={i} setRows={rows => change("cvMilestones", rows)} />
          </div>)}
          <button type="button" className="small-button" disabled={draft.cvMilestones.length >= 40} onClick={() => change("cvMilestones", [...draft.cvMilestones, { id: crypto.randomUUID(), year: "", title: "", detail: "" }])}>Добавить событие</button>
        </section>
        <section className="admin-card editor-fields">
          <h3>Материалы и оформление</h3>
          {draft.materialHighlights.map((row, i) => <div key={row.id} className="editor-fields artist-row">
            <label>Заголовок<input required maxLength={120} value={row.label} onChange={e => change("materialHighlights", replace(draft.materialHighlights, i, { ...row, label: e.target.value }))} /></label>
            <label>Описание<textarea required maxLength={900} value={row.detail} onChange={e => change("materialHighlights", replace(draft.materialHighlights, i, { ...row, detail: e.target.value }))} /></label>
            <RowActions rows={draft.materialHighlights} index={i} setRows={rows => change("materialHighlights", rows)} />
          </div>)}
          <button type="button" className="small-button" disabled={draft.materialHighlights.length >= 15} onClick={() => change("materialHighlights", [...draft.materialHighlights, { id: crypto.randomUUID(), label: "", detail: "" }])}>Добавить карточку</button>
        </section>
        <TextRows title="Кураторская концепция" max={15} maxLength={1800} rows={draft.curatorialStatement} setRows={rows => change("curatorialStatement", rows)} />
        <button className="button filled" type="submit">{pending ? "Сохраняем…" : "Сохранить профиль"}</button>
      </fieldset>
      {notice && <p className="form-status" role="status">{notice}</p>}
    </form>
  </>;
}

function replace<T,>(rows: T[], index: number, value: T) {
  return rows.map((r, i) => i === index ? value : r);
}
function RowActions<T>({ rows, index, setRows }: { rows: T[]; index: number; setRows: (rows: T[]) => void }) {
  function move(to: number) {
    const next = rows.slice();
    [next[index], next[to]] = [next[to]!, next[index]!];
    setRows(next);
  }
  return <div className="form-actions">
    <button type="button" className="small-button" disabled={!index} onClick={() => move(index - 1)}>Выше</button>
    <button type="button" className="small-button" disabled={index === rows.length - 1} onClick={() => move(index + 1)}>Ниже</button>
    <button type="button" className="small-button" onClick={() => setRows(rows.filter((_, i) => i !== index))}>Удалить</button>
  </div>;
}
function TextRows({ title, max, maxLength, rows, setRows }: { title: string; max: number; maxLength: number; rows: string[]; setRows: (rows: string[]) => void }) {
  return <section className="admin-card editor-fields">
    <h3>{title}</h3>
    {rows.map((text, i) => <div className="editor-fields artist-row" key={i}>
      <label>Абзац {i + 1}<textarea required rows={3} maxLength={maxLength} value={text} onChange={e => setRows(replace(rows, i, e.target.value))} /></label>
      <RowActions rows={rows} index={i} setRows={setRows} />
    </div>)}
    <button type="button" className="small-button" disabled={rows.length >= max} onClick={() => setRows([...rows, ""])}>Добавить абзац</button>
  </section>;
}
