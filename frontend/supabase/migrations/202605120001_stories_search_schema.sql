-- =============================================================================
-- Stories + Full-Text Search Schema
-- =============================================================================
-- Run before phase12-rpc-functions.sql and seed-data.sql.
-- This migration is idempotent and fills the schema gaps used by:
--   - /api/stories
--   - /api/search
--   - /api/feed
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS stories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content text,
  language text,
  published boolean NOT NULL DEFAULT true,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS story_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  story_id uuid NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
  public_id text NOT NULL,
  secure_url text NOT NULL,
  width int NOT NULL,
  height int NOT NULL,
  caption text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE family_members
ADD COLUMN IF NOT EXISTS search_vector tsvector
GENERATED ALWAYS AS (
  to_tsvector('simple', coalesce(full_name, '') || ' ' || coalesce(birth_year::text, ''))
) STORED;

ALTER TABLE photos
ADD COLUMN IF NOT EXISTS search_vector tsvector
GENERATED ALWAYS AS (
  to_tsvector('simple', coalesce(caption, ''))
) STORED;

ALTER TABLE stories
ADD COLUMN IF NOT EXISTS search_vector tsvector
GENERATED ALWAYS AS (
  to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(content, ''))
) STORED;

CREATE INDEX IF NOT EXISTS idx_family_members_search_vector
ON family_members USING gin(search_vector);

CREATE INDEX IF NOT EXISTS idx_photos_search_vector
ON photos USING gin(search_vector);

CREATE INDEX IF NOT EXISTS idx_stories_search_vector
ON stories USING gin(search_vector);

CREATE INDEX IF NOT EXISTS idx_stories_published_created_at
ON stories (published, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_story_images_story_id
ON story_images (story_id);
