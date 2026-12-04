ALTER TABLE artworks ADD COLUMN slug TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE artworks ADD COLUMN catalog_number TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE artworks ADD COLUMN price_on_request INTEGER NOT NULL DEFAULT 0 CHECK (price_on_request IN (0,1));
--> statement-breakpoint
ALTER TABLE artworks ADD COLUMN updated_at TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE series ADD COLUMN catalog_prefix TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE series ADD COLUMN updated_at TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE content ADD COLUMN slug TEXT;
--> statement-breakpoint
ALTER TABLE content ADD COLUMN body TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE content ADD COLUMN updated_at TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
CREATE TABLE catalog_counters (prefix TEXT NOT NULL, year INTEGER NOT NULL, sequence INTEGER NOT NULL CHECK (sequence > 0), PRIMARY KEY (prefix, year));
--> statement-breakpoint
CREATE TABLE series_prefixes (prefix TEXT NOT NULL PRIMARY KEY);
