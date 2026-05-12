-- =============================================================================
-- Public Read RLS Policies for We Bhuiyans
-- =============================================================================
-- Purpose:
--   Keep public archive reads working for gallery and stories while preserving
--   admin-only write access through server-side API routes.
--
-- Notes:
--   - Server-side routes use SUPABASE_SERVICE_ROLE_KEY and bypass RLS.
--   - These policies are still useful for direct public anon SELECT access and
--     for documenting the intended data visibility model.
-- =============================================================================

ALTER TABLE photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE photo_albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE stories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read access for photos" ON photos;
CREATE POLICY "Public read access for photos"
ON photos
FOR SELECT
TO public
USING (true);

DROP POLICY IF EXISTS "Public read access for photo_albums" ON photo_albums;
CREATE POLICY "Public read access for photo_albums"
ON photo_albums
FOR SELECT
TO public
USING (true);

DROP POLICY IF EXISTS "Public read access for published stories" ON stories;
CREATE POLICY "Public read access for published stories"
ON stories
FOR SELECT
TO public
USING (published = true);
