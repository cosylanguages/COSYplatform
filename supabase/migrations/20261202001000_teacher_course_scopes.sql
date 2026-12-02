-- Teacher access is scoped to the courses a teacher actually teaches.
--
-- teacher_languages still answers "which language can this teacher open?".
-- A teacher may also teach only some levels or course types in that language,
-- and student-data access must be narrower than content access: a French
-- teacher linked to a student must not see that student's Italian progress.
--
-- This migration adds the scoped tables and predicates. The old
-- teacher_students policies stay in place until the progress and submission
-- policies are moved over, so this is additive and reversible.

CREATE OR REPLACE FUNCTION public.normalize_language_code(p_language TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE lower(trim(COALESCE(p_language, '')))
    WHEN 'english' THEN 'en'
    WHEN 'french' THEN 'fr'
    WHEN 'italian' THEN 'it'
    WHEN 'russian' THEN 'ru'
    WHEN 'greek' THEN 'el'
    WHEN 'spanish' THEN 'es'
    WHEN 'portuguese' THEN 'pt'
    WHEN 'german' THEN 'de'
    WHEN 'armenian' THEN 'hy'
    WHEN 'georgian' THEN 'ka'
    WHEN 'tatar' THEN 'tt'
    WHEN 'bashkir' THEN 'ba'
    WHEN 'breton' THEN 'br'
    ELSE lower(trim(COALESCE(p_language, '')))
  END;
$$;

CREATE TABLE IF NOT EXISTS public.teacher_course_scopes (
  scope_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  language TEXT NOT NULL,
  level_min TEXT,
  level_max TEXT,
  course_type TEXT,
  course_id TEXT REFERENCES public.courses(id) ON DELETE CASCADE,
  can_author BOOLEAN NOT NULL DEFAULT TRUE,
  can_view_students BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.teacher_course_scopes ADD COLUMN IF NOT EXISTS level_min TEXT;
ALTER TABLE public.teacher_course_scopes ADD COLUMN IF NOT EXISTS level_max TEXT;
ALTER TABLE public.teacher_course_scopes ADD COLUMN IF NOT EXISTS course_type TEXT;
ALTER TABLE public.teacher_course_scopes ADD COLUMN IF NOT EXISTS course_id TEXT;
ALTER TABLE public.teacher_course_scopes ADD COLUMN IF NOT EXISTS can_author BOOLEAN DEFAULT TRUE;
ALTER TABLE public.teacher_course_scopes ADD COLUMN IF NOT EXISTS can_view_students BOOLEAN DEFAULT TRUE;
ALTER TABLE public.teacher_course_scopes ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.teacher_course_scopes ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE UNIQUE INDEX IF NOT EXISTS teacher_course_scopes_unique_idx
  ON public.teacher_course_scopes (
    teacher_id,
    language,
    COALESCE(level_min, ''),
    COALESCE(level_max, ''),
    COALESCE(course_type, ''),
    COALESCE(course_id, '')
  );

CREATE INDEX IF NOT EXISTS teacher_course_scopes_teacher_idx
  ON public.teacher_course_scopes (teacher_id, language);

-- Existing language assignments become language-wide scopes. The founder can
-- later replace one with a narrower level/track/course row.
INSERT INTO public.teacher_course_scopes (teacher_id, language)
SELECT DISTINCT
  COALESCE(tl.teacher_id, tl.user_id),
  public.normalize_language_code(tl.language)
FROM public.teacher_languages tl
WHERE COALESCE(tl.teacher_id, tl.user_id) IS NOT NULL
  AND tl.language IS NOT NULL
ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION public.teacher_can_access_course(
  p_course_id TEXT,
  p_teacher_id UUID DEFAULT auth.uid()
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.courses c
    WHERE c.id = p_course_id
      AND (
        public.is_founder(p_teacher_id)
        OR EXISTS (
          SELECT 1
          FROM public.teacher_course_scopes s
          WHERE s.teacher_id = p_teacher_id
            AND public.normalize_language_code(s.language) = public.normalize_language_code(c.language)
            AND (s.course_id IS NULL OR s.course_id = c.id)
            AND (s.course_type IS NULL OR lower(s.course_type) = lower(c.course_type))
            AND (s.level_min IS NULL OR lower(c.cefr) >= lower(s.level_min))
            AND (s.level_max IS NULL OR lower(c.cefr) <= lower(s.level_max))
        )
        OR EXISTS (
          SELECT 1
          FROM public.teacher_languages tl
          WHERE COALESCE(tl.teacher_id, tl.user_id) = p_teacher_id
            AND public.normalize_language_code(tl.language) = public.normalize_language_code(c.language)
        )
      )
  );
$$;

REVOKE ALL ON FUNCTION public.teacher_can_access_course(TEXT, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.teacher_can_access_course(TEXT, UUID) TO authenticated;

-- A teacher's roster entry is an enrollment, not a person. The same student
-- can appear once for French A1 and once for Italian A2 without merging.
CREATE TABLE IF NOT EXISTS public.teacher_student_enrollments (
  teacher_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  enrollment_id UUID NOT NULL REFERENCES public.enrollments(enrollment_id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'lead'
    CHECK (role IN ('lead', 'assistant', 'reviewer')),
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'paused', 'ended')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (teacher_id, enrollment_id)
);

ALTER TABLE public.teacher_student_enrollments ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'lead';
ALTER TABLE public.teacher_student_enrollments ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active';
ALTER TABLE public.teacher_student_enrollments ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.teacher_student_enrollments ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS teacher_student_enrollments_enrollment_idx
  ON public.teacher_student_enrollments (enrollment_id, status);
CREATE INDEX IF NOT EXISTS teacher_student_enrollments_teacher_idx
  ON public.teacher_student_enrollments (teacher_id, status);

-- Backfill existing teacher-student links only for enrollments the teacher is
-- allowed to teach. A global teacher_students row does not become a grant to
-- every product the student owns.
INSERT INTO public.teacher_student_enrollments (teacher_id, enrollment_id)
SELECT DISTINCT ts.teacher_id, e.enrollment_id
FROM public.teacher_students ts
JOIN public.enrollments e
  ON e.student_id = ts.student_id
 AND e.status = 'active'
WHERE ts.status = 'active'
  AND public.teacher_can_access_course(e.course_id, ts.teacher_id)
ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION public.teacher_can_view_enrollment(
  p_enrollment_id UUID,
  p_teacher_id UUID DEFAULT auth.uid()
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_founder(p_teacher_id)
    OR EXISTS (
      SELECT 1
      FROM public.teacher_student_enrollments tse
      JOIN public.enrollments e ON e.enrollment_id = tse.enrollment_id
      WHERE tse.teacher_id = p_teacher_id
        AND tse.enrollment_id = p_enrollment_id
        AND tse.status = 'active'
        AND e.status = 'active'
        AND public.teacher_can_access_course(e.course_id, p_teacher_id)
    );
$$;

REVOKE ALL ON FUNCTION public.teacher_can_view_enrollment(UUID, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.teacher_can_view_enrollment(UUID, UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.list_my_teaching_products()
RETURNS TABLE (
  enrollment_id UUID,
  course_id TEXT,
  language TEXT,
  cefr TEXT,
  course_type TEXT,
  title TEXT,
  student_id UUID,
  student_name TEXT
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
    e.student_id,
    p.display_name
  FROM public.teacher_student_enrollments tse
  JOIN public.enrollments e ON e.enrollment_id = tse.enrollment_id
  JOIN public.courses c ON c.id = e.course_id
  JOIN public.profiles p ON p.id = e.student_id
  WHERE tse.teacher_id = auth.uid()
    AND tse.status = 'active'
    AND e.status = 'active'
    AND public.teacher_can_access_course(e.course_id, auth.uid())
  ORDER BY c.language, c.cefr, c.course_type, p.display_name, c.title;
$$;

REVOKE ALL ON FUNCTION public.list_my_teaching_products() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_my_teaching_products() TO authenticated;

ALTER TABLE public.teacher_course_scopes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Teachers read own course scopes" ON public.teacher_course_scopes;
CREATE POLICY "Teachers read own course scopes"
  ON public.teacher_course_scopes FOR SELECT TO authenticated
  USING (teacher_id = auth.uid());

DROP POLICY IF EXISTS "Founder full access on teacher course scopes" ON public.teacher_course_scopes;
CREATE POLICY "Founder full access on teacher course scopes"
  ON public.teacher_course_scopes FOR ALL TO authenticated
  USING (public.is_founder())
  WITH CHECK (public.is_founder());

ALTER TABLE public.teacher_student_enrollments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Teachers read own enrollment links" ON public.teacher_student_enrollments;
CREATE POLICY "Teachers read own enrollment links"
  ON public.teacher_student_enrollments FOR SELECT TO authenticated
  USING (teacher_id = auth.uid());

DROP POLICY IF EXISTS "Students read teacher links for own enrollments" ON public.teacher_student_enrollments;
CREATE POLICY "Students read teacher links for own enrollments"
  ON public.teacher_student_enrollments FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.enrollments e
      WHERE e.enrollment_id = teacher_student_enrollments.enrollment_id
        AND e.student_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Founder full access on teacher student enrollments" ON public.teacher_student_enrollments;
CREATE POLICY "Founder full access on teacher student enrollments"
  ON public.teacher_student_enrollments FOR ALL TO authenticated
  USING (public.is_founder())
  WITH CHECK (public.is_founder());

REVOKE ALL ON public.teacher_course_scopes FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.teacher_student_enrollments FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.teacher_course_scopes TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.teacher_student_enrollments TO authenticated;
