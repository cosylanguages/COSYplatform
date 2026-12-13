-- Course grants keep their history.
--
-- Revoking used to DELETE the access_grants row, which erased who had access,
-- when it ended, and who ended it. A revoked grant is now closed in place:
-- the active predicate ignores it, the founder portal can show it, and a new
-- grant reactivates the same row.

ALTER TABLE public.access_grants
  ADD COLUMN IF NOT EXISTS revoked_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS revoked_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS revoke_reason TEXT;

COMMENT ON COLUMN public.access_grants.revoked_at IS
  'When a founder closed the grant. NULL means the grant has not been revoked.';
COMMENT ON COLUMN public.access_grants.revoked_by IS
  'Founder who revoked the grant; stamped from auth.uid().';
COMMENT ON COLUMN public.access_grants.revoke_reason IS
  'Optional short reason recorded by the founder.';

CREATE INDEX IF NOT EXISTS access_grants_active_student_course_idx
  ON public.access_grants (COALESCE(student_id, user_id), COALESCE(course_id, course))
  WHERE revoked_at IS NULL;

-- The browser may send a revocation timestamp, but the database records the
-- real actor. Clearing revoked_at is the deliberate reactivation path.
CREATE OR REPLACE FUNCTION public.stamp_access_grant_revocation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.revoked_at IS NOT NULL AND OLD.revoked_at IS NULL THEN
    NEW.revoked_at := NOW();
    NEW.revoked_by := auth.uid();
  ELSIF NEW.revoked_at IS NULL AND OLD.revoked_at IS NOT NULL THEN
    NEW.revoked_by := NULL;
    NEW.revoke_reason := NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS access_grants_stamp_revocation ON public.access_grants;
CREATE TRIGGER access_grants_stamp_revocation
BEFORE UPDATE ON public.access_grants
FOR EACH ROW
EXECUTE FUNCTION public.stamp_access_grant_revocation();

-- Revocation is an update, not a delete. Keep hard deletes for the service
-- role only so an accidental founder click cannot erase the audit trail.
REVOKE DELETE ON public.access_grants FROM authenticated;

CREATE OR REPLACE FUNCTION public.has_active_course_grant(
  p_course_id TEXT,
  p_user_id UUID DEFAULT auth.uid()
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.access_grants ag
    WHERE p_user_id = auth.uid()
      AND (ag.user_id = p_user_id OR ag.student_id = p_user_id)
      AND (ag.course_id = p_course_id OR ag.course = p_course_id)
      AND ag.revoked_at IS NULL
      AND ag.valid_from <= CURRENT_DATE
      AND (ag.valid_until IS NULL OR ag.valid_until >= CURRENT_DATE)
      AND (ag.expires_at IS NULL OR ag.expires_at > NOW())
  );
$$;

REVOKE ALL ON FUNCTION public.has_active_course_grant(TEXT, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_active_course_grant(TEXT, UUID) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.list_my_active_course_grants()
RETURNS TABLE (course_id TEXT)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT DISTINCT COALESCE(ag.course_id, ag.course)
  FROM public.access_grants ag
  WHERE (ag.user_id = auth.uid() OR ag.student_id = auth.uid())
    AND ag.revoked_at IS NULL
    AND ag.valid_from <= CURRENT_DATE
    AND (ag.valid_until IS NULL OR ag.valid_until >= CURRENT_DATE)
    AND (ag.expires_at IS NULL OR ag.expires_at > NOW())
    AND COALESCE(ag.course_id, ag.course) IS NOT NULL;
$$;

REVOKE ALL ON FUNCTION public.list_my_active_course_grants() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_my_active_course_grants() TO authenticated;
