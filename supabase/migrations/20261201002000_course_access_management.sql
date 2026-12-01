-- Founder-managed course access.
--
-- access_grants is the authoritative student entitlement table, but the founder
-- portal had no write path for it. Add the audit column, the lookup index and
-- the table privileges the authenticated founder needs to create and revoke a
-- grant. RLS still restricts every write to public.is_founder().

ALTER TABLE public.access_grants
  ADD COLUMN IF NOT EXISTS granted_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS access_grants_student_course_idx
  ON public.access_grants (COALESCE(student_id, user_id), course_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.access_grants TO authenticated;

-- The canonical lesson policies join courses and course_lessons, and those
-- tables have their own RLS. Without these two read policies a grant can
-- unlock a lesson row while its course metadata and placement remain
-- invisible, so the join yields nothing. The grant is the source of truth for
-- both reads.

DROP POLICY IF EXISTS "Student read granted courses" ON public.courses;
CREATE POLICY "Student read granted courses"
ON public.courses FOR SELECT
USING (
  public.is_student() AND EXISTS (
    SELECT 1
    FROM public.access_grants ag
    WHERE (ag.user_id = auth.uid() OR ag.student_id = auth.uid())
      AND (ag.course_id = courses.id OR ag.course = courses.id)
      AND ag.valid_from <= CURRENT_DATE
      AND (ag.valid_until IS NULL OR ag.valid_until >= CURRENT_DATE)
      AND (ag.expires_at IS NULL OR ag.expires_at > NOW())
  )
);

DROP POLICY IF EXISTS "Student read granted course lessons" ON public.course_lessons;
CREATE POLICY "Student read granted course lessons"
ON public.course_lessons FOR SELECT
USING (
  public.is_student() AND EXISTS (
    SELECT 1
    FROM public.access_grants ag
    WHERE (ag.user_id = auth.uid() OR ag.student_id = auth.uid())
      AND (ag.course_id = course_lessons.course_id OR ag.course = course_lessons.course_id)
      AND ag.valid_from <= CURRENT_DATE
      AND (ag.valid_until IS NULL OR ag.valid_until >= CURRENT_DATE)
      AND (ag.expires_at IS NULL OR ag.expires_at > NOW())
  )
);
