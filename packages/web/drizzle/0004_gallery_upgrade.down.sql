-- packages/web/drizzle/0004_gallery_upgrade.down.sql
-- Rollback migration for 0004_gallery_upgrade.sql (Turso / SQLite).
-- Requires SQLite 3.35+ (supported by Turso/libSQL) for DROP COLUMN.
-- Run ONLY if rolling back v3 changes after restoring backup branch.

BEGIN TRANSACTION;

DROP INDEX IF EXISTS idx_artworks_public_sort;
DROP INDEX IF EXISTS idx_content_series_slug;

-- Reset any reserved statuses back to available if rolling back before code revert
UPDATE artworks SET status = 'available' WHERE status = 'reserved';

ALTER TABLE artworks DROP COLUMN archived;
ALTER TABLE artworks DROP COLUMN manual_order;
ALTER TABLE artworks DROP COLUMN reserved_until;
ALTER TABLE artworks DROP COLUMN images;

ALTER TABLE content DROP COLUMN series_slug;

COMMIT;
