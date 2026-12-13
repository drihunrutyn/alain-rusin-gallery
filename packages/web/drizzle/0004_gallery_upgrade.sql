-- packages/web/drizzle/0004_gallery_upgrade.sql
-- Additive transactional migration for drihunrutyn/alain-rusin-gallery (Turso / SQLite via Drizzle ORM).
-- Existing migrations 0001_series.sql, 0002_content_cover.sql, 0003_catalog_identity*.sql MUST NOT be touched.
-- Do NOT execute without taking a backup dump of Turso first.

BEGIN TRANSACTION;

-- 1. Extend artworks table (column `status` already exists in schema.ts)
ALTER TABLE artworks ADD COLUMN archived INTEGER NOT NULL DEFAULT 0;
ALTER TABLE artworks ADD COLUMN manual_order INTEGER; -- global order, step 10
ALTER TABLE artworks ADD COLUMN reserved_until TEXT; -- ISO YYYY-MM-DD
ALTER TABLE artworks ADD COLUMN images TEXT NOT NULL DEFAULT '[]'; -- JSON [{url, kind:'main'|'detail'|'frame'|'scale', alt}]

-- 2. Extend content table for series essay binding
ALTER TABLE content ADD COLUMN series_slug TEXT;

-- 3. Normalize existing status values without altering titles/prices/dimensions/catalog_number
UPDATE artworks
SET status = CASE
  WHEN LOWER(COALESCE(status, '')) = 'private' THEN 'private'
  WHEN LOWER(COALESCE(status, '')) = 'sold' THEN 'sold'
  WHEN LOWER(COALESCE(status, '')) = 'reserved' THEN 'reserved'
  ELSE 'available'
END;

-- 4. Backfill images JSON from current image_url
UPDATE artworks
SET images = CASE
  WHEN image_url IS NOT NULL AND TRIM(image_url) <> '' THEN
    json_array(
      json_object(
        'url', image_url,
        'kind', 'main',
        'alt', COALESCE(title, '') || ' — основной вид, ' || COALESCE(technique, '') || ', ' || COALESCE(dimensions, '') || ', серия ' || COALESCE(series, '') || ', A Rusin'
      )
    )
  ELSE '[]'
END
WHERE images = '[]' OR images IS NULL;

-- 5. Backfill manual_order globally with step 10 (year DESC, created_at DESC)
WITH ordered AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY year DESC, created_at DESC, id ASC) * 10 AS ord
  FROM artworks
)
UPDATE artworks
SET manual_order = (SELECT ord FROM ordered WHERE ordered.id = artworks.id)
WHERE manual_order IS NULL;

-- 6. Ensure archived = 0 for all legacy records
UPDATE artworks SET archived = 0 WHERE archived IS NULL;

-- 7. Indexes for public snapshot sorting & series essay lookup
CREATE INDEX IF NOT EXISTS idx_artworks_public_sort
  ON artworks (archived, status, manual_order, year DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_content_series_slug
  ON content (series_slug);

COMMIT;
