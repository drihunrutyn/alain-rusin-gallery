import { seriesPath } from "../../shared/catalog-identity";
import { PublicImage } from "../components/public-image";
import { assetUrl } from "../lib/site";
import { Link } from "wouter";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useArtworks, useSeries, useArtistProfile } from "../public-data";
import {
  ArtworkCard,
  AwardLine,
  ArchiveBanner,
  Loading,
  ErrorMessage,
} from "../components/gallery-ui";

export default function Home() {
  const artist = useArtistProfile();
  const works = useArtworks();
  const series = useSeries().data;
  return (
    <>
      <section className="hero container">
        <div className="hero-copy">
          <div className="hero-label">
            <span className="line" /> {artist.name} · {artist.latinName}
          </div>
          <h1>
            АБСТРАКТНЫЙ
            <br />
            <span>РЕАЛИЗМ.</span>
          </h1>
          <h2>
            Диалог между строгой графикой
            <br className="desktop-break" /> и эмоциональной стихией живописи.
          </h2>
          <p>Где предмет узнаваем, но передан через призму света и внутреннего чувства формы.</p>
          <div className="hero-actions">
            <Link to="/gallery" className="button filled">
              Смотреть коллекцию <ArrowUpRight size={16} />
            </Link>
            <Link to="/b2b" className="text-link">
              Галереям и дизайнерам <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>
        <div className="hero-art">
          <img
            src={assetUrl("/images/hero-art.jpg")}
            alt="Тихая жизнь, Северная Пальмира, Цветы Ириды — триптих Алексея Русина"
            fetchPriority="high"
          />
          <div className="hero-art-caption">
            <span>Тихая жизнь</span>
            <span>Северная Пальмира</span>
            <span>Цветы Ириды</span>
          </div>
          <span className="hero-side-label">{artist.latinName.toUpperCase()} — {artist.city.toUpperCase()}</span>
        </div>
        <a className="scroll-cue" href="#series">
          <span>Коллекция</span>
          <ArrowRight size={14} />
        </a>
      </section>
      <AwardLine />
      <section id="series" className="container section series-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Коллекция / 01</span>
            <h2>
              Коллекция <em>работ</em>
            </h2>
          </div>
          <Link to="/gallery" className="text-link">
            Каталог <ArrowUpRight size={16} />
          </Link>
        </div>
        <div className="series-grid">
          {series.map((s, i) => (
            <Link to={seriesPath(s.slug)} key={s.slug} className="series-card">
              <div className={`series-image ${s.slug}`}>
                {(s.coverUrl || works.data?.find(a => a.series === s.slug)?.imageUrl) && <PublicImage src={s.coverUrl || works.data?.find(a => a.series === s.slug)?.imageUrl || ""} alt={s.title} loading="lazy" />}
                <span className="series-number">{String(i + 1).padStart(2, "0")}</span>
              </div>
              <div className="series-title">
                <h3>{s.title}</h3>
                <ArrowUpRight size={19} />
              </div>
              <p>{s.description}</p>
              <span className="series-view">
                Смотреть серию <ArrowRight size={13} />
              </span>
            </Link>
          ))}
        </div>
      </section>
      <section className="container section featured-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Каталог / 02</span>
            <h2>
              Работы <em>в наличии</em>
            </h2>
          </div>
          <Link to="/gallery" className="text-link">
            Смотреть коллекцию <ArrowUpRight size={16} />
          </Link>
        </div>
        {works.isLoading ? (
          <Loading />
        ) : works.error ? (
          <ErrorMessage message="Каталог временно недоступен" />
        ) : (
          <div className="artwork-grid">
            {works.data
              ?.filter((a) => a.isFeatured && a.status === "available")
              .slice(0, 4)
              .map((a) => (
                <ArtworkCard item={a} key={a.id} />
              ))}
          </div>
        )}
      </section>
      <section className="container artist-section section">
        <div className="artist-image">
          <PublicImage src={artist.portraitUrl} alt={artist.name} loading="lazy" />
        </div>
        <div className="artist-copy">
          <span className="eyebrow">О художнике / 03</span>
          <h2>
            {artist.name}
            <br />
            <em>{artist.latinName}</em>
          </h2>
          {artist.homeLead && <p>{artist.homeLead}</p>}
          <Link to="/about" className="text-link">
            О художнике <ArrowUpRight size={16} />
          </Link>
        </div>
      </section>
      <ArchiveBanner />
    </>
  );
}
