-- =============================================================================
-- RLS Policies for Events, Recipes, Member Documents, Achievements
-- =============================================================================
-- Privacy model:
--   - 'public' items: visible to everyone (anon + authenticated)
--   - 'family' items: visible to authenticated users only
--   - 'admin' items:   visible to admins only
--   - All writes go through server-side API routes using service-role key
--     (which bypasses RLS). These policies primarily document intent and
--     protect against direct client misuse.
-- =============================================================================

-- Helper: check if current user is admin
-- platform_members links to auth.users via `auth_user_id` (see
-- social-rls-policies.sql / admin-status-compatibility.sql). Accepts both the
-- boolean `is_admin` flag and the `admin` role, and both the current 'active'
-- status and the legacy 'approved' status.

CREATE OR REPLACE FUNCTION public.is_current_user_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
    SELECT COALESCE(bool_or(pm.role = 'admin' OR pm.is_admin = true), false)
    FROM public.platform_members pm
    WHERE pm.auth_user_id = auth.uid()
      AND pm.status IN ('active', 'approved');
$$;

REVOKE ALL ON FUNCTION public.is_current_user_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_current_user_admin() TO anon, authenticated;

-- -----------------------------------------------------------------------------
-- EVENTS
-- -----------------------------------------------------------------------------

ALTER TABLE events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view public events" ON events;
CREATE POLICY "Public can view public events"
ON events FOR SELECT
TO public
USING (privacy = 'public');

DROP POLICY IF EXISTS "Authenticated can view family events" ON events;
CREATE POLICY "Authenticated can view family events"
ON events FOR SELECT
TO authenticated
USING (privacy IN ('public', 'family'));

DROP POLICY IF EXISTS "Admins can view all events" ON events;
CREATE POLICY "Admins can view all events"
ON events FOR SELECT
TO authenticated
USING (is_current_user_admin());

-- -----------------------------------------------------------------------------
-- RECIPES
-- -----------------------------------------------------------------------------

ALTER TABLE recipes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view public recipes" ON recipes;
CREATE POLICY "Public can view public recipes"
ON recipes FOR SELECT
TO public
USING (privacy = 'public');

DROP POLICY IF EXISTS "Authenticated can view family recipes" ON recipes;
CREATE POLICY "Authenticated can view family recipes"
ON recipes FOR SELECT
TO authenticated
USING (privacy IN ('public', 'family'));

DROP POLICY IF EXISTS "Admins can view all recipes" ON recipes;
CREATE POLICY "Admins can view all recipes"
ON recipes FOR SELECT
TO authenticated
USING (is_current_user_admin());

-- -----------------------------------------------------------------------------
-- MEMBER DOCUMENTS
-- -----------------------------------------------------------------------------

ALTER TABLE member_documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view public documents" ON member_documents;
CREATE POLICY "Public can view public documents"
ON member_documents FOR SELECT
TO public
USING (privacy = 'public');

DROP POLICY IF EXISTS "Authenticated can view family documents" ON member_documents;
CREATE POLICY "Authenticated can view family documents"
ON member_documents FOR SELECT
TO authenticated
USING (privacy IN ('public', 'family'));

DROP POLICY IF EXISTS "Admins can view all documents" ON member_documents;
CREATE POLICY "Admins can view all documents"
ON member_documents FOR SELECT
TO authenticated
USING (is_current_user_admin());

-- -----------------------------------------------------------------------------
-- ACHIEVEMENTS
-- -----------------------------------------------------------------------------

ALTER TABLE achievements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view public achievements" ON achievements;
CREATE POLICY "Public can view public achievements"
ON achievements FOR SELECT
TO public
USING (privacy = 'public');

DROP POLICY IF EXISTS "Authenticated can view family achievements" ON achievements;
CREATE POLICY "Authenticated can view family achievements"
ON achievements FOR SELECT
TO authenticated
USING (privacy IN ('public', 'family'));

DROP POLICY IF EXISTS "Admins can view all achievements" ON achievements;
CREATE POLICY "Admins can view all achievements"
ON achievements FOR SELECT
TO authenticated
USING (is_current_user_admin());

-- -----------------------------------------------------------------------------
-- family_members: extend existing public read to allow extended fields
-- -----------------------------------------------------------------------------
-- Note: If RLS is already enabled on family_members via your existing
-- social-rls-policies.sql, the SELECT policy already covers these new columns.
-- If family_members is NOT under RLS, no action needed (the public-read via
-- the static familyTree.json export is the primary path). This block only
-- re-creates a permissive read for the new columns if a restrictive policy
-- exists that omits them.

DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename = 'family_members'
          AND cmd = 'SELECT'
    ) THEN
        -- A policy already exists; the new columns are covered by SELECT *.
        -- No additional policy needed.
        NULL;
    END IF;
END $$;

-- =============================================================================
-- END OF RLS POLICIES
-- =============================================================================
