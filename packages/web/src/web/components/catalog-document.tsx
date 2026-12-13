import { defaultArtistProfile, type ArtistProfile } from "../../shared/artist-profile";
import { Document, Page, Text, View, Image, StyleSheet, Font, pdf } from "@react-pdf/renderer";
import QRCode from "qrcode";
import { catalogEmail } from "../../shared/site";
import { award, contacts, formatDimensions, artworkPrice } from "../../shared/gallery";
import { catalogOrder, visibleSeries, type SeriesData } from "../../shared/series";
import { canShowPrice, filterPublicArtworks, isInStockStatus, sortArtworks, statusLabel } from "../../shared/sort";
import { formatWorksCount } from "../../shared/plural";
import type { Artwork } from "./gallery-ui";
import { assetUrl, publicSiteUrl } from "../lib/site";

const origin = () => window.location.origin;

Font.register({ family: "Cormorant", src: origin() + assetUrl("/fonts/CormorantGaramond-Regular.ttf") });
Font.register({ family: "Manrope", src: origin() + assetUrl("/fonts/Manrope-Regular.ttf") });

const style = StyleSheet.create({
  page: {
    backgroundColor: "#F7F5F0",
    color: "#2C2C2C",
    padding: 45,
    fontFamily: "Manrope",
    fontSize: 10,
  },
  logo: { width: 220, alignSelf: "center", marginTop: 65 },
  title: {
    fontFamily: "Cormorant",
    fontSize: 55,
    textAlign: "center",
    marginTop: 85,
    marginBottom: 18,
  },
  small: { fontSize: 9, color: "#77736C", lineHeight: 1.7, letterSpacing: 0 },
  contact: { textAlign: "center", marginBottom: 12, letterSpacing: 0 },
  line: { borderBottomWidth: 0.5, borderBottomColor: "#B8996F", marginVertical: 20 },
  series: { fontSize: 11, letterSpacing: 0, color: "#8E744F", marginBottom: 15 },
  image: { width: "100%", height: 400, objectFit: "contain", marginBottom: 25 },
  artworkTitle: { fontFamily: "Cormorant", fontSize: 31, marginBottom: 15 },
  row: { flexDirection: "row", marginBottom: 6 },
  label: { width: 100, color: "#77736C", letterSpacing: 0 },
  value: { flex: 1, lineHeight: 1.5, letterSpacing: 0 },
  price: { fontSize: 15, marginTop: 15, letterSpacing: 0 },
  footer: {
    position: "absolute",
    bottom: 25,
    left: 45,
    right: 45,
    color: "#77736C",
    fontSize: 8,
    letterSpacing: 0,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  archiveRow: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: "#D6D1C7",
    paddingVertical: 6,
    fontSize: 9,
    color: "#6B6760",
    letterSpacing: 0,
  },
});

function normalizeStatementLine(text: string): string {
  return text.replace(/нет скупого/giu, "нет иллюстративности");
}

function normalizeCvDetail(detail: string): string {
  if (/2025/.test(detail) && /Золотой Трезини/i.test(detail)) {
    return "серебро/золото, Эрмитаж";
  }
  return detail;
}

export async function createCatalog(
  works: Artwork[],
  profile: { city: string },
  rows: SeriesData[],
  artist: ArtistProfile = defaultArtistProfile,
) {
  const series = visibleSeries(rows);
  const qr = await QRCode.toDataURL(publicSiteUrl, {
    type: "image/jpeg",
    margin: 1,
    width: 250,
    color: { dark: "#2C2C2C", light: "#F7F5F0" },
  });

  const publicWorks = sortArtworks(filterPublicArtworks(works), "recommended");
  const availableOrdered = catalogOrder(
    publicWorks.filter((w) => isInStockStatus(w.status)),
    series,
  );
  const collectionsWorks = publicWorks.filter((w) => !isInStockStatus(w.status));

  const doc = (
    <Document title="Каталог работ — A Rusin" author={artist.name}>
      <Page size="A4" style={style.page}>
        <Image src={origin() + assetUrl("/images/logo.jpg")} style={style.logo} />
        <Text style={style.title}>Каталог работ</Text>
        <Text style={{ textAlign: "center", fontSize: 15 }}>{new Date().getFullYear()}</Text>
        <View style={style.line} />
        <Text style={{ ...style.small, textAlign: "center", marginTop: 15 }}>{award}</Text>
        <Text style={{ ...style.small, textAlign: "center", marginTop: 12 }}>
          Лауреат архитектурной премии «Золотой Трезини» 2025 (серебро/золото, Эрмитаж).
        </Text>
        <Text style={{ ...style.small, textAlign: "center", marginTop: 12 }}>
          В наличии и брони: {formatWorksCount(availableOrdered.length)}
        </Text>
        <Text style={{ ...style.small, textAlign: "center", marginTop: 20 }}>{profile.city}</Text>
      </Page>

      {(artist.curatorialStatement.length > 0 || artist.cvMilestones.length > 0) && (
        <Page size="A4" style={style.page}>
          {artist.curatorialStatement.length > 0 && (
            <>
              <Text style={style.artworkTitle} minPresenceAhead={30}>
                Кураторская концепция
              </Text>
              {artist.curatorialStatement.map((text, i) => (
                <Text key={i} style={{ marginVertical: 7, lineHeight: 1.4 }}>
                  {normalizeStatementLine(text)}
                </Text>
              ))}
            </>
          )}
          {artist.cvMilestones.length > 0 && (
            <>
              <Text style={style.artworkTitle} minPresenceAhead={32}>
                Выставочное CV
              </Text>
              {artist.cvMilestones.map((row) => (
                <View key={row.id} wrap={false} style={{ marginVertical: 7 }}>
                  <Text>
                    {row.year} · {row.title}
                  </Text>
                  {row.detail && (
                    <Text style={style.small}>
                      {Number(row.year) === 2025 ? normalizeCvDetail(row.detail) : row.detail}
                    </Text>
                  )}
                </View>
              ))}
            </>
          )}
        </Page>
      )}

      {availableOrdered.map((a) => (
        <Page key={a.id} size="A4" style={style.page}>
          <Text style={style.series}>{series.find((s) => s.slug === a.series)?.title}</Text>
          <Image src={origin() + assetUrl(a.imageUrl)} style={style.image} />
          <Text style={style.artworkTitle}>{a.title}</Text>
          {[
            ["Кат. №", a.catalogNumber],
            ["Статус", statusLabel(a.status, (a as { reservedUntil?: string | null }).reservedUntil)],
            ["Год", String(a.year)],
            ["Техника", a.technique],
            ["Размеры", formatDimensions(a.dimensions)],
            ["Оформление", a.framing],
          ]
            .filter(([, value]) => Boolean(value))
            .map(([key, value]) => (
              <View key={key} style={style.row}>
                <Text style={style.label}>{key}</Text>
                <Text style={style.value}>{value}</Text>
              </View>
            ))}
          {canShowPrice(a) && (
            <Text style={style.price}>{artworkPrice(a)}</Text>
          )}
          <View style={style.footer} fixed>
            <Text>A Rusin — галерея</Text>
            <Text>{catalogEmail}</Text>
            <Text>{publicSiteUrl}</Text>
          </View>
        </Page>
      ))}

      {collectionsWorks.length > 0 && (
        <Page size="A4" style={style.page}>
          <Text style={style.artworkTitle}>В частных коллекциях и продано</Text>
          <Text style={{ ...style.small, marginBottom: 16 }}>
            {formatWorksCount(collectionsWorks.length)} · без указания стоимости
          </Text>
          {collectionsWorks.map((a) => (
            <View key={a.id} style={style.archiveRow} wrap={false}>
              <Text style={{ width: "36%" }}>{a.title}</Text>
              <Text style={{ width: "24%" }}>{series.find((s) => s.slug === a.series)?.title}</Text>
              <Text style={{ width: "10%" }}>{a.year}</Text>
              <Text style={{ width: "15%" }}>{formatDimensions(a.dimensions)}</Text>
              <Text style={{ width: "15%", textAlign: "right" }}>{a.catalogNumber}</Text>
            </View>
          ))}
          <View style={style.footer} fixed>
            <Text>A Rusin — галерея</Text>
            <Text>{catalogEmail}</Text>
            <Text>{publicSiteUrl}</Text>
          </View>
        </Page>
      )}

      <Page size="A4" style={style.page}>
        <Text style={style.artworkTitle}>Контакты</Text>
        <View style={style.line} />
        <Text style={style.contact}>{catalogEmail}</Text>
        <Text style={style.contact}>{publicSiteUrl}</Text>
        {contacts.map((c) => (
          <Text key={c.label} style={style.contact}>
            {c.label}: {c.detail}
          </Text>
        ))}
        <Image src={qr} style={{ width: 140, height: 140, alignSelf: "center", marginTop: 24 }} />
      </Page>
    </Document>
  );

  return pdf(doc).toBlob();
}
