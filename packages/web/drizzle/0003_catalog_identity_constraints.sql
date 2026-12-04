CREATE UNIQUE INDEX artworks_slug_unique ON artworks(slug);
--> statement-breakpoint
CREATE UNIQUE INDEX artworks_catalog_number_unique ON artworks(catalog_number);
--> statement-breakpoint
CREATE UNIQUE INDEX series_catalog_prefix_unique ON series(catalog_prefix);
--> statement-breakpoint
CREATE UNIQUE INDEX content_slug_unique ON content(slug);
--> statement-breakpoint
CREATE TRIGGER artwork_identity_required BEFORE INSERT ON artworks WHEN NEW.slug = '' OR NEW.catalog_number = ''
BEGIN SELECT RAISE(ABORT, 'artwork identity is required'); END;
--> statement-breakpoint
CREATE TRIGGER artwork_identity_immutable BEFORE UPDATE OF slug,catalog_number ON artworks WHEN NEW.slug IS NOT OLD.slug OR NEW.catalog_number IS NOT OLD.catalog_number
BEGIN SELECT RAISE(ABORT, 'artwork identity is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER series_identity_required BEFORE INSERT ON series WHEN NEW.slug = '' OR NEW.catalog_prefix = ''
BEGIN SELECT RAISE(ABORT, 'series identity is required'); END;
--> statement-breakpoint
CREATE TRIGGER series_identity_immutable BEFORE UPDATE OF slug,catalog_prefix ON series WHEN NEW.slug IS NOT OLD.slug OR NEW.catalog_prefix IS NOT OLD.catalog_prefix
BEGIN SELECT RAISE(ABORT, 'series identity is immutable'); END;
--> statement-breakpoint
CREATE TRIGGER article_slug_required BEFORE INSERT ON content WHEN NEW.type = 'article' AND coalesce(NEW.slug,'') = ''
BEGIN SELECT RAISE(ABORT, 'article slug is required'); END;
--> statement-breakpoint
CREATE TRIGGER article_slug_immutable BEFORE UPDATE OF type,slug ON content WHEN (OLD.slug IS NOT NULL AND NEW.slug IS NOT OLD.slug) OR (NEW.type = 'article' AND coalesce(NEW.slug,'') = '')
BEGIN SELECT RAISE(ABORT, 'article slug is required and immutable'); END;
