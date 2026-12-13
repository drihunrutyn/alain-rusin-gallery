import { Route, Switch } from "wouter";
import Home from "./pages/home";
import { Gallery, ArtworkPage, About, Media, B2B, Privacy, NotFound } from "./pages/public-pages";
import { Journal, SeriesPage } from "./pages/editorial";
import { HowToBuy } from "./pages/how-to-buy";
import { Layout } from "./components/gallery-ui";
import { PageMetadata } from "./components/page-metadata";
import { SelectionTray } from "./components/selection-tray";
import { useArtworks, useProfile } from "./queries/gallery";

export function PublicApp() {
  const works = useArtworks().data ?? [];
  const profile = useProfile().data;

  return (
    <>
      <PageMetadata />
      <Layout>
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/gallery" component={Gallery} />
          <Route path="/artwork/:id" component={ArtworkPage} />
          <Route path="/series/:slug" component={SeriesPage} />
          <Route path="/journal/:slug" component={Journal} />
          <Route path="/journal" component={Journal} />
          <Route path="/how-to-buy" component={HowToBuy} />
          <Route path="/about" component={About} />
          <Route path="/media" component={Media} />
          <Route path="/b2b" component={B2B} />
          <Route path="/privacy" component={Privacy} />
          <Route component={NotFound} />
        </Switch>
      </Layout>
      <SelectionTray artworks={works} email={profile?.email} />
    </>
  );
}
