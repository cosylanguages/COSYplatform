-- Learning enrollments are the product boundary.
--
-- A student can hold several products at once: French A1 General, French A1
-- Spoken, Italian A2 General. access_grants says "this student may open this
-- course"; enrollments says "this is one learning product the student is
-- actually working in". Progress, submissions and teacher links will point at
-- the enrollment rather than only at the student, so two products never mix.
--
-- This migration is additive. The grant predicates stay authoritative until
-- the learning tables and their RLS are moved over in a later migration.

CREATE TABLE IF NOT EXISTS public.enrollments (
  enrollment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'paused', 'completed', 'revoked')),
  valid_from DATE NOT NULL DEFAULT CURRENT_DATE,
  valid_until DATE,
  expires_at TIMESTAMPTZ,
  source_grant_id UUID REFERENCES public.access_grants(grant_id) ON DELETE SET NULL,
  preferred_teacher_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, course_id)
);

ALTER TABLE public.enrollments ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active';
ALTER TABLE public.enrollments ADD COLUMN IF NOT EXISTS valid_from DATE DEFAULT CURRENT_DATE;
ALTER TABLE public.enrollments ADD COLUMN IF NOT EXISTS valid_until DATE;
ALTER TABLE public.enrollments ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;
ALTER TABLE public.enrollments ADD COLUMN IF NOT EXISTS source_grant_id UUID;
ALTER TABLE public.enrollments ADD COLUMN IF NOT EXISTS preferred_teacher_id UUID;
ALTER TABLE public.enrollments ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.enrollments ADD COLUMN IF NOT EXISTS ended_at TIMESTAMPTZ;
ALTER TABLE public.enrollments ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.enrollments ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS enrollments_student_status_idx
  ON public.enrollments (student_id, status);
CREATE INDEX IF NOT EXISTS enrollments_course_status_idx
  ON public.enrollments (course_id, status);
CREATE INDEX IF NOT EXISTS enrollments_preferred_teacher_idx
  ON public.enrollments (preferred_teacher_id)
  WHERE preferred_teacher_id IS NOT NULL;

-- One enrollment per student/course. The newest grant wins; revoked grants
-- still leave a row so history and reactivation keep the same enrollment id.
WITH ranked AS (
  SELECT
    COALESCE(ag.student_id, ag.user_id) AS student_id,
    COALESCE(ag.course_id, ag.course) AS course_id,
    ag.grant_id,
    ag.valid_from,
    ag.valid_until,
    ag.expires_at,
    ag.revoked_at,
    ag.created_at,
    ROW_NUMBER() OVER (
      PARTITION BY COALESCE(ag.student_id, ag.user_id), COALESCE(ag.course_id, ag.course)
      ORDER BY (ag.revoked_at IS NULL) DESC, ag.created_at DESC, ag.grant_id DESC
    ) AS row_number
  FROM public.access_grants ag
  JOIN public.courses c ON c.id = COALESCE(ag.course_id, ag.course)
  WHERE COALESCE(ag.student_id, ag.user_id) IS NOT NULL
    AND COALESCE(ag.course_id, ag.course) IS NOT NULL
)
INSERT INTO public.enrollments (
  student_id,
  course_id,
  status,
  valid_from,
  valid_until,
  expires_at,
  source_grant_id,
  started_at,
  ended_at
)
SELECT
  student_id,
  course_id,
  CASE WHEN revoked_at IS NULL THEN 'active' ELSE 'revoked' END,
  COALESCE(valid_from, CURRENT_DATE),
  valid_until,
  expires_at,
  grant_id,
  COALESCE(created_at, NOW()),
  CASE WHEN revoked_at IS NULL THEN NULL ELSE NOW() END
FROM ranked
WHERE row_number = 1
ON CONFLICT (student_id, course_id) DO UPDATE
SET status = EXCLUDED.status,
    valid_from = EXCLUDED.valid_from,
    valid_until = EXCLUDED.valid_until,
    expires_at = EXCLUDED.expires_at,
    source_grant_id = EXCLUDED.source_grant_id,
    ended_at = EXCLUDED.ended_at,
    updated_at = NOW();

-- The browser asks this predicate instead of comparing dates itself. It is
-- the enrollment-side twin of public.has_active_course_grant().
CREATE OR REPLACE FUNCTION public.has_active_enrollment(
  p_course_id TEXT,
  p_student_id UUID DEFAULT auth.uid()
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.enrollments e
    WHERE e.student_id = p_student_id
      AND e.course_id = p_course_id
      AND e.status = 'active'
      AND e.valid_from <= CURRENT_DATE
      AND (e.valid_until IS NULL OR e.valid_until >= CURRENT_DATE)
      AND (e.expires_at IS NULL OR e.expires_at > NOW())
  );
$$;

REVOKE ALL ON FUNCTION public.has_active_enrollment(TEXT, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_active_enrollment(TEXT, UUID) TO anon, authenticated;

-- The student workspace needs the enrollment id plus enough course metadata
-- to build one product card without joining RLS-protected tables by hand.
CREATE OR REPLACE FUNCTION public.list_my_active_enrollments()
RETURNS TABLE (
  enrollment_id UUID,
  course_id TEXT,
  language TEXT,
  cefr TEXT,
  course_type TEXT,
  title TEXT,
  preferred_teacher_id UUID,
  valid_until DATE
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    e.enrollment_id,
    e.course_id,
    c.language,
    c.cefr,
    c.course_type,
    c.title,
    e.preferred_teacher_id,
    e.valid_until
  FROM public.enrollments e
  JOIN public.courses c ON c.id = e.course_id
  WHERE e.student_id = auth.uid()
    AND e.status = 'active'
    AND e.valid_from <= CURRENT_DATE
    AND (e.valid_until IS NULL OR e.valid_until >= CURRENT_DATE)
    AND (e.expires_at IS NULL OR e.expires_at > NOW())
  ORDER BY c.language, c.cefr, c.course_type, c.title;
$$;

REVOKE ALL ON FUNCTION public.list_my_active_enrollments() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_my_active_enrollments() TO authenticated;

-- A grant insert/reactivation creates the enrollment; revoking the grant
-- closes it. The founder portal still writes access_grants, so this keeps the
-- two views in step without asking the browser to do a second write.
CREATE OR REPLACE FUNCTION public.sync_enrollment_from_grant()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_student UUID;
  v_course TEXT;
BEGIN
  v_student := COALESCE(NEW.student_id, NEW.user_id);
  v_course := COALESCE(NEW.course_id, NEW.course);
  IF v_student IS NULL OR v_course IS NULL THEN
    RETURN NEW;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.courses WHERE id = v_course) THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.enrollments (
    student_id,
    course_id,
    status,
    valid_from,
    valid_until,
    expires_at,
    source_grant_id,
    started_at,
    ended_at
  )
  VALUES (
    v_student,
    v_course,
    CASE WHEN NEW.revoked_at IS NULL THEN 'active' ELSE 'revoked' END,
    COALESCE(NEW.valid_from, CURRENT_DATE),
    NEW.valid_until,
    NEW.expires_at,
    NEW.grant_id,
    COALESCE(NEW.created_at, NOW()),
    CASE WHEN NEW.revoked_at IS NULL THEN NULL ELSE NOW() END
  )
  ON CONFLICT (student_id, course_id) DO UPDATE
  SET status = EXCLUDED.status,
      valid_from = EXCLUDED.valid_from,
      valid_until = EXCLUDED.valid_until,
      expires_at = EXCLUDED.expires_at,
      source_grant_id = EXCLUDED.source_grant_id,
      ended_at = CASE
        WHEN EXCLUDED.status = 'revoked' THEN COALESCE(public.enrollments.ended_at, NOW())
        ELSE NULL
      END,
      updated_at = NOW();

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS access_grants_sync_enrollment ON public.access_grants;
CREATE TRIGGER access_grants_sync_enrollment
AFTER INSERT OR UPDATE ON public.access_grants
FOR EACH ROW
EXECUTE FUNCTION public.sync_enrollment_from_grant();

ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students read own enrollments" ON public.enrollments;
CREATE POLICY "Students read own enrollments"
  ON public.enrollments FOR SELECT TO authenticated
  USING (student_id = auth.uid());

DROP POLICY IF EXISTS "Founder full access on enrollments" ON public.enrollments;
CREATE POLICY "Founder full access on enrollments"
  ON public.enrollments FOR ALL TO authenticated
  USING (public.is_founder())
  WITH CHECK (public.is_founder());

REVOKE ALL ON public.enrollments FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.enrollments TO authenticated;
