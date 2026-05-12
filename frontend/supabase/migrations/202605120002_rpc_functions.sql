-- =============================================================================
-- Phase 12: Supabase SQL Functions for Serverless Migration
-- =============================================================================
-- Run these in the Supabase SQL Editor (Dashboard → SQL Editor → New query)
-- These replace complex queries that cannot be expressed with the supabase-js
-- builder: recursive CTEs and multi-table UNION queries.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. get_descendants(member_id uuid)
--    Recursive CTE that returns all descendants of a family member.
--    Used by: GET /api/people/[id]/tree
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION get_descendants(member_id uuid)
RETURNS TABLE (
  id uuid,
  full_name text,
  gender text,
  birth_year int,
  death_year int,
  father_id uuid,
  mother_id uuid,
  user_id uuid,
  created_by uuid,
  created_at timestamptz,
  generation int
)
LANGUAGE sql
STABLE
AS $$
  WITH RECURSIVE descendants AS (
    -- Anchor: the root member
    SELECT
      fm.id, fm.full_name, fm.gender, fm.birth_year, fm.death_year,
      fm.father_id, fm.mother_id, fm.user_id, fm.created_by, fm.created_at,
      1 AS generation
    FROM family_members fm
    WHERE fm.id = member_id

    UNION ALL

    -- Recursive: children of already-found members
    SELECT
      child.id, child.full_name, child.gender, child.birth_year, child.death_year,
      child.father_id, child.mother_id, child.user_id, child.created_by, child.created_at,
      d.generation + 1
    FROM family_members child
    INNER JOIN descendants d ON child.father_id = d.id OR child.mother_id = d.id
  )
  SELECT * FROM descendants ORDER BY generation, birth_year;
$$;


-- -----------------------------------------------------------------------------
-- 2. get_activity_feed(lim int, off int)
--    UNION CTE aggregating activity from 4 tables for the social feed.
--    Used by: GET /api/feed
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION get_activity_feed(lim int DEFAULT 20, off int DEFAULT 0)
RETURNS TABLE (
  id uuid,
  type text,
  created_at timestamptz,
  data jsonb
)
LANGUAGE sql
STABLE
AS $$
  WITH activities AS (
    -- New Family Tree People (Historical)
    SELECT
      fm.id,
      'tree_person'::text AS type,
      fm.created_at,
      jsonb_build_object(
        'person_id',  fm.id,
        'full_name',  fm.full_name,
        'birth_year', fm.birth_year,
        'gender',     fm.gender
      ) AS data
    FROM family_members fm
    WHERE fm.created_at > NOW() - INTERVAL '90 days'

    UNION ALL

    -- New Platform Members (Social Users)
    SELECT
      pm.id,
      'platform_member'::text AS type,
      pm.created_at,
      jsonb_build_object(
        'member_id', pm.id,
        'full_name', pm.full_name,
        'role',      pm.role
      ) AS data
    FROM platform_members pm
    WHERE pm.created_at > NOW() - INTERVAL '90 days'

    UNION ALL

    -- Social Posts
    SELECT
      mp.id,
      'post'::text AS type,
      mp.created_at,
      jsonb_build_object(
        'post_id',     mp.id,
        'member_id',   mp.platform_member_id,
        'member_name', pm.full_name,
        'content',     LEFT(mp.content, 200),
        'post_type',   mp.post_type,
        'media_count', jsonb_array_length(COALESCE(mp.media_urls, '[]'::jsonb))
      ) AS data
    FROM member_posts mp
    JOIN platform_members pm ON mp.platform_member_id = pm.id
    WHERE mp.created_at > NOW() - INTERVAL '90 days'

    UNION ALL

    -- Media Uploads
    SELECT
      p.id,
      'media'::text AS type,
      p.created_at,
      jsonb_build_object(
        'photo_id',    p.id,
        'secure_url',  p.secure_url,
        'caption',     p.caption,
        'album_id',    p.album_id,
        'album_title', pa.title
      ) AS data
    FROM photos p
    LEFT JOIN photo_albums pa ON p.album_id = pa.id
    WHERE p.created_at > NOW() - INTERVAL '90 days'
  )
  SELECT * FROM activities
  ORDER BY created_at DESC
  LIMIT lim OFFSET off;
$$;


-- -----------------------------------------------------------------------------
-- 3. unified_search(query text)
--    Full-text search across family members, platform members, stories, photos.
--    Used by: GET /api/search
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION unified_search(query text)
RETURNS json
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  tree_result    json;
  platform_result json;
  stories_result  json;
  photos_result   json;
BEGIN
  -- Family Tree People
  SELECT json_agg(row_to_json(t)) INTO tree_result FROM (
    SELECT id, full_name, birth_year, death_year
    FROM family_members
    WHERE search_vector @@ plainto_tsquery('simple', query)
    ORDER BY ts_rank_cd(search_vector, plainto_tsquery('simple', query)) DESC
    LIMIT 10
  ) t;

  -- Platform Members (name/email ILIKE)
  SELECT json_agg(row_to_json(t)) INTO platform_result FROM (
    SELECT id, full_name, role
    FROM platform_members
    WHERE full_name ILIKE '%' || query || '%'
       OR email     ILIKE '%' || query || '%'
    LIMIT 10
  ) t;

  -- Stories
  SELECT json_agg(row_to_json(t)) INTO stories_result FROM (
    SELECT id, title, LEFT(content, 200) AS excerpt, language, created_at, updated_at
    FROM stories
    WHERE published = true
      AND search_vector @@ plainto_tsquery('simple', query)
    ORDER BY ts_rank_cd(search_vector, plainto_tsquery('simple', query)) DESC
    LIMIT 10
  ) t;

  -- Photos
  SELECT json_agg(row_to_json(t)) INTO photos_result FROM (
    SELECT id, public_id, secure_url, width, height, caption, created_at
    FROM photos
    WHERE search_vector @@ plainto_tsquery('simple', query)
    ORDER BY ts_rank_cd(search_vector, plainto_tsquery('simple', query)) DESC
    LIMIT 10
  ) t;

  RETURN json_build_object(
    'tree_people',     COALESCE(tree_result,     '[]'::json),
    'social_members',  COALESCE(platform_result, '[]'::json),
    'stories',         COALESCE(stories_result,  '[]'::json),
    'photos',          COALESCE(photos_result,   '[]'::json)
  );
END;
$$;
