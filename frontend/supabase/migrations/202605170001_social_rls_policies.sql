-- =============================================================================
-- Social + Story Image Row Level Security
-- =============================================================================
-- Enables RLS for member/profile/post interaction tables that should not be
-- globally readable or writable through the public Supabase anon key.
--
-- The Next.js API uses the service role for server-side operations, so these
-- policies are a defense layer for direct Supabase client access.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.current_platform_member_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT pm.id
  FROM public.platform_members pm
  WHERE pm.auth_user_id = auth.uid()
    AND pm.status = 'active'
  LIMIT 1
$$;

CREATE OR REPLACE FUNCTION public.current_platform_member_is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(bool_or(pm.role = 'admin' OR pm.is_admin = true), false)
  FROM public.platform_members pm
  WHERE pm.auth_user_id = auth.uid()
    AND pm.status = 'active'
$$;

REVOKE ALL ON FUNCTION public.current_platform_member_id() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.current_platform_member_is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_platform_member_id() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.current_platform_member_is_admin() TO anon, authenticated;

ALTER TABLE public.platform_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.member_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.member_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.story_images ENABLE ROW LEVEL SECURITY;

-- Platform members contain emails and roles. Direct client access is limited
-- to the signed-in member's own row, plus admins.
DROP POLICY IF EXISTS "Authenticated users can read own platform member" ON public.platform_members;
CREATE POLICY "Authenticated users can read own platform member"
ON public.platform_members
FOR SELECT
TO authenticated
USING (
  auth_user_id = auth.uid()
  OR public.current_platform_member_is_admin()
);

DROP POLICY IF EXISTS "Admins can manage platform members" ON public.platform_members;
CREATE POLICY "Admins can manage platform members"
ON public.platform_members
FOR ALL
TO authenticated
USING (public.current_platform_member_is_admin())
WITH CHECK (public.current_platform_member_is_admin());

-- Public profiles are public. Family profiles are visible only to authenticated
-- users, matching the API behavior in /api/profile/[memberId].
DROP POLICY IF EXISTS "Visible member profiles can be read" ON public.member_profiles;
CREATE POLICY "Visible member profiles can be read"
ON public.member_profiles
FOR SELECT
TO anon, authenticated
USING (
  visibility = 'public'
  OR auth.uid() IS NOT NULL
  OR public.current_platform_member_is_admin()
);

DROP POLICY IF EXISTS "Admins can manage member profiles" ON public.member_profiles;
CREATE POLICY "Admins can manage member profiles"
ON public.member_profiles
FOR ALL
TO authenticated
USING (public.current_platform_member_is_admin())
WITH CHECK (public.current_platform_member_is_admin());

-- Timeline posts inherit visibility from their member profile. Missing profiles
-- are treated as family-only and are not exposed to anonymous clients.
DROP POLICY IF EXISTS "Visible member posts can be read" ON public.member_posts;
CREATE POLICY "Visible member posts can be read"
ON public.member_posts
FOR SELECT
TO anon, authenticated
USING (
  public.current_platform_member_is_admin()
  OR EXISTS (
    SELECT 1
    FROM public.member_profiles mp
    WHERE mp.platform_member_id = member_posts.platform_member_id
      AND (mp.visibility = 'public' OR auth.uid() IS NOT NULL)
  )
);

DROP POLICY IF EXISTS "Admins can manage member posts" ON public.member_posts;
CREATE POLICY "Admins can manage member posts"
ON public.member_posts
FOR ALL
TO authenticated
USING (public.current_platform_member_is_admin())
WITH CHECK (public.current_platform_member_is_admin());

-- Comments are visible/writeable only when the parent post is visible.
DROP POLICY IF EXISTS "Visible post comments can be read" ON public.post_comments;
CREATE POLICY "Visible post comments can be read"
ON public.post_comments
FOR SELECT
TO anon, authenticated
USING (
  public.current_platform_member_is_admin()
  OR EXISTS (
    SELECT 1
    FROM public.member_posts p
    JOIN public.member_profiles mp ON mp.platform_member_id = p.platform_member_id
    WHERE p.id = post_comments.post_id
      AND (mp.visibility = 'public' OR auth.uid() IS NOT NULL)
  )
);

DROP POLICY IF EXISTS "Visible post comments can be created" ON public.post_comments;
CREATE POLICY "Visible post comments can be created"
ON public.post_comments
FOR INSERT
TO anon, authenticated
WITH CHECK (
  char_length(btrim(author_name)) > 0
  AND char_length(btrim(content)) BETWEEN 1 AND 500
  AND (
    public.current_platform_member_is_admin()
    OR EXISTS (
      SELECT 1
      FROM public.member_posts p
      JOIN public.member_profiles mp ON mp.platform_member_id = p.platform_member_id
      WHERE p.id = post_comments.post_id
        AND (mp.visibility = 'public' OR auth.uid() IS NOT NULL)
    )
  )
);

DROP POLICY IF EXISTS "Admins can delete post comments" ON public.post_comments;
CREATE POLICY "Admins can delete post comments"
ON public.post_comments
FOR DELETE
TO authenticated
USING (public.current_platform_member_is_admin());

-- Reactions are anonymous-friendly for visible posts but cannot be updated.
DROP POLICY IF EXISTS "Visible post reactions can be read" ON public.post_reactions;
CREATE POLICY "Visible post reactions can be read"
ON public.post_reactions
FOR SELECT
TO anon, authenticated
USING (
  public.current_platform_member_is_admin()
  OR EXISTS (
    SELECT 1
    FROM public.member_posts p
    JOIN public.member_profiles mp ON mp.platform_member_id = p.platform_member_id
    WHERE p.id = post_reactions.post_id
      AND (mp.visibility = 'public' OR auth.uid() IS NOT NULL)
  )
);

DROP POLICY IF EXISTS "Visible post reactions can be created" ON public.post_reactions;
CREATE POLICY "Visible post reactions can be created"
ON public.post_reactions
FOR INSERT
TO anon, authenticated
WITH CHECK (
  type IN ('like', 'respect')
  AND (
    public.current_platform_member_is_admin()
    OR EXISTS (
      SELECT 1
      FROM public.member_posts p
      JOIN public.member_profiles mp ON mp.platform_member_id = p.platform_member_id
      WHERE p.id = post_reactions.post_id
        AND (mp.visibility = 'public' OR auth.uid() IS NOT NULL)
    )
  )
);

DROP POLICY IF EXISTS "Admins can delete post reactions" ON public.post_reactions;
CREATE POLICY "Admins can delete post reactions"
ON public.post_reactions
FOR DELETE
TO authenticated
USING (public.current_platform_member_is_admin());

-- Story images are public only when attached to a published story.
DROP POLICY IF EXISTS "Published story images can be read" ON public.story_images;
CREATE POLICY "Published story images can be read"
ON public.story_images
FOR SELECT
TO anon, authenticated
USING (
  public.current_platform_member_is_admin()
  OR EXISTS (
    SELECT 1
    FROM public.stories s
    WHERE s.id = story_images.story_id
      AND s.published = true
  )
);

DROP POLICY IF EXISTS "Admins can manage story images" ON public.story_images;
CREATE POLICY "Admins can manage story images"
ON public.story_images
FOR ALL
TO authenticated
USING (public.current_platform_member_is_admin())
WITH CHECK (public.current_platform_member_is_admin());
