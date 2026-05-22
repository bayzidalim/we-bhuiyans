-- =============================================================================
-- Admin Status Compatibility
-- =============================================================================
-- Older admin screens used status='approved'. Current auth/admin screens use
-- status='active'. Keep both accepted by the RLS helper so existing approved
-- admins do not lose direct-client admin privileges.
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
    AND pm.status IN ('active', 'approved')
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
    AND pm.status IN ('active', 'approved')
$$;

REVOKE ALL ON FUNCTION public.current_platform_member_id() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.current_platform_member_is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_platform_member_id() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.current_platform_member_is_admin() TO anon, authenticated;
