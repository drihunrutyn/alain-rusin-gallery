import { Fragment, type ReactNode } from "react";
import { Link, useParams } from "wouter";
import { artworkPath, journalPath, seriesPath } from "../../shared/catalog-identity";
import { useArtworks, useMedia, useSeries } from "../public-data";
import { ArtworkCard } from "../components/gallery-ui";
import { PublicImage } from "../components/public-image";
import { NotFound } from "./public-pages";

export function SeriesPage() {
  const { slug } = useParams<{ slug: string }>();
  const series = useSeries().data;
  const index = series.findIndex(s => s.slug === slug);
  const s = series[index];
  const works = useArtworks().data.filter(a => a.series === slug);
  const essay = useMedia().data.find(c => c.type === "article" && c.slug && c.seriesSlug === slug);
  if (!s) return <NotFound />;
  const neighbors = [series[index - 1], series[index + 1]].filter(Boolean);
  return <>
    <section className="container page-head"><Link className="breadcrumb" to="/gallery/">Каталог</Link><p className="eyebrow">Серия · Алексей Русин</p><h1>{s.title}</h1><p className="page-intro">{s.description}</p></section>
    {essay && <section className="container gallery-section"><div className="related-section">
      <span className="eyebrow">Эссе о серии</span>
      <h2>{essay.title}</h2>
      {essay.description && <p>{essay.description}</p>}
      <Link className="text-link" to={journalPath(essay.slug!)}>Читать эссе →</Link>
    </div></section>}
    <section className="container gallery-section"><div className="artwork-grid">{works.map((a, i) => <ArtworkCard key={a.id} item={a} eager={i < 3} />)}</div>{!works.length && <p className="empty-state">Работы серии ещё не опубликованы.</p>}</section>
    <nav className="container section form-actions" aria-label="Соседние серии"><Link className="text-link" to="/gallery/">Весь каталог</Link>{neighbors.map(n => <Link key={n!.id} className="text-link" to={seriesPath(n!.slug)}>{n!.title}</Link>)}</nav>
  </>;
}
const https = (href: string) => {
  try { const u = new URL(href); return u.protocol === "https:" && !u.username && !u.password ? u.href : null; }
  catch { return null; }
};
// Render a deliberately small Markdown subset with React text nodes only. No raw HTML,
// embeds or remote images. Link targets must be HTTPS or known internal artwork paths.
function inline(text: string, internal: ReadonlySet<string>): ReactNode[] {
  const out: ReactNode[] = [];
  const expr = /\[([^\]\n]+)\]\(([^\s)]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`/g;
  let cursor = 0;
  for (const m of text.matchAll(expr)) {
    const i = m.index!;
    out.push(text.slice(cursor, i));
    const dest = m[2] && (internal.has(m[2]) ? m[2] : https(m[2]));
    out.push(m[1] ? dest ? <a key={i} href={dest} rel="noreferrer">{m[1]}</a> : m[1] : m[3] ? <strong key={i}>{m[3]}</strong> : m[4] ? <em key={i}>{m[4]}</em> : <code key={i}>{m[5]}</code>);
    cursor = i + m[0].length;
  }
  out.push(text.slice(cursor));
  return out;
}
export function Markdown({ body, internal }: { body: string; internal: ReadonlySet<string> }) {
  return <>{body.replace(/\r\n/g, "\n").trim().split(/\n\s*\n/).map((block, i) => {
    const lines = block.split("\n");
    if (lines.every(s => /^[-*] /.test(s))) return <ul key={i}>{lines.map((s, j) => <li key={j}>{inline(s.slice(2), internal)}</li>)}</ul>;
    return <Fragment key={i}>{lines.map((s, j) => /^#{1,6} /.test(s) ? <h2 key={j}>{inline(s.replace(/^#+ /, ""), internal)}</h2> : <p key={j}>{inline(s, internal)}</p>)}</Fragment>;
  })}</>;
}
export function Journal() {
  const { slug } = useParams<{ slug?: string }>();
  const articles = useMedia().data.filter(c => c.type === "article" && c.slug);
  const works = useArtworks().data;
  const article = slug ? articles.find(c => c.slug === slug) : undefined;
  if (slug && !article) return <NotFound />;
  if (!article) return <>
    <section className="container page-head"><p className="eyebrow">Алексей Русин</p><h1>Журнал</h1><p className="page-intro">Авторские статьи о живописи, пастели и источниках вдохновения.</p></section>
    <section className="container gallery-section"><div className="artwork-grid">{articles.map(c => <Link to={journalPath(c.slug!)} key={c.id} className="artwork-card"><div className="artwork-image">{(c.coverUrl || c.imageUrl) && <PublicImage src={c.coverUrl || c.imageUrl} alt={c.title} loading="lazy" />}</div><div className="artwork-meta"><h2>{c.title}</h2>{c.description && <p>{c.description}</p>}</div></Link>)}</div>{!articles.length && <p className="empty-state">Публикаций пока нет.</p>}</section>
  </>;
  const external = https(article.link);
  const cover = article.coverUrl || article.imageUrl;
  const written = article.body.trim();
  const tokens = article.title.toLowerCase().match(/\p{L}{5,}/gu) || [];
  const ranked = [...works].sort((a, b) => {
    const rank = (w: typeof a) => tokens.filter(t => `${w.title} ${w.technique} ${w.description}`.toLowerCase().includes(t.slice(0, 5))).length;
    return rank(b) - rank(a) || b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id);
  }).slice(0, 3);
  return <article className="container page-head"><Link className="breadcrumb" to="/journal/">Журнал</Link><h1>{article.title}</h1>
    {article.description && <p className="page-intro">{article.description}</p>}
    {cover && <div className="detail-image"><PublicImage src={cover} alt={article.title} /></div>}
    {written ? <><div className="section"><Markdown body={written} internal={new Set(works.map(w => artworkPath(w.slug)))} /></div>{ranked.length > 0 && <nav aria-label="Работы из каталога"><h2>Работы из каталога</h2><ul>{ranked.map(w => <li key={w.id}><Link className="text-link" to={artworkPath(w.slug)}>{w.title}</Link></li>)}</ul></nav>}</> : external && <p><a className="text-link" href={external} target="_blank" rel="noreferrer">Читать внешнюю публикацию</a></p>}
  </article>;
}
