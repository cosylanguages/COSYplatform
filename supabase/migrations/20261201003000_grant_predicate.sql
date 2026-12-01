-- One definition of an active course grant.
--
-- The predicate was duplicated in six policies and two Studio RPCs. Keep the
-- date window in one SECURITY DEFINER function so a future change cannot make
-- the catalog, the lesson body and the Studio list disagree.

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
      AND ag.valid_from <= CURRENT_DATE
      AND (ag.valid_until IS NULL OR ag.valid_until >= CURRENT_DATE)
      AND (ag.expires_at IS NULL OR ag.expires_at > NOW())
  );
$$;

REVOKE ALL ON FUNCTION public.has_active_course_grant(TEXT, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_active_course_grant(TEXT, UUID) TO anon, authenticated;

-- The grant row records who created it, not who the browser claims created it.
CREATE OR REPLACE FUNCTION public.set_access_grant_granted_by()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.granted_by := auth.uid();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS access_grants_set_granted_by ON public.access_grants;
CREATE TRIGGER access_grants_set_granted_by
BEFORE INSERT ON public.access_grants
FOR EACH ROW
EXECUTE FUNCTION public.set_access_grant_granted_by();

-- Course metadata and placement are RLS-protected too. A grant has to open
-- both, or the canonical lesson policy joins nothing.
DROP POLICY IF EXISTS "Student read granted courses" ON public.courses;
CREATE POLICY "Student read granted courses"
ON public.courses FOR SELECT
USING (
  public.is_student() AND public.has_active_course_grant(courses.id)
);

DROP POLICY IF EXISTS "Student read granted course lessons" ON public.course_lessons;
CREATE POLICY "Student read granted course lessons"
ON public.course_lessons FOR SELECT
USING (
  public.is_student() AND public.has_active_course_grant(course_lessons.course_id)
);

DROP POLICY IF EXISTS "Student read lessons metadata for granted courses and levels" ON public.lessons;
CREATE POLICY "Student read lessons metadata for granted courses and levels"
ON public.lessons FOR SELECT
USING (
  public.is_student() AND EXISTS (
    SELECT 1
    FROM public.course_lessons cl
    JOIN public.courses c ON c.id = cl.course_id
    WHERE cl.lesson_id = lessons.id
      AND c.language = lessons.language
      AND c.cefr = lessons.cefr
      AND public.has_active_course_grant(c.id)
  )
);

DROP POLICY IF EXISTS "Student read student content for granted courses and level isolation" ON public.lesson_student_content;
CREATE POLICY "Student read student content for granted courses and level isolation"
ON public.lesson_student_content FOR SELECT
USING (
  public.is_student() AND EXISTS (
    SELECT 1
    FROM public.course_lessons cl
    JOIN public.courses c ON c.id = cl.course_id
    JOIN public.lessons l ON l.id = lesson_student_content.lesson_id
    WHERE cl.lesson_id = lesson_student_content.lesson_id
      AND c.language = l.language
      AND c.cefr = l.cefr
      AND l.kind IN ('lesson', 'workbook')
      AND public.has_active_course_grant(c.id)
  )
);

CREATE OR REPLACE FUNCTION public.can_read_published_studio_lesson(p_lesson_id TEXT)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.course_lessons cl
    JOIN public.courses c ON c.id = cl.course_id
    WHERE cl.lesson_id = p_lesson_id
      AND cl.status = 'published'
      AND (
        public.is_founder()
        OR (public.is_teacher() AND EXISTS (
          SELECT 1 FROM public.teacher_languages tl
          WHERE (tl.user_id = auth.uid() OR tl.teacher_id = auth.uid())
            AND lower(tl.language) = lower(CASE lower(c.language)
          WHEN 'english' THEN 'en' WHEN 'french' THEN 'fr'
          WHEN 'italian' THEN 'it' WHEN 'russian' THEN 'ru'
          WHEN 'greek' THEN 'el' WHEN 'spanish' THEN 'es'
          ELSE c.language END)
        ))
        OR (public.is_student() AND public.has_active_course_grant(c.id))
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.list_published_studio_lessons(p_course_id TEXT)
RETURNS TABLE (lesson_id TEXT, title TEXT, lesson_number INTEGER, unit TEXT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT l.id, l.title, cl.lesson_number, cl.unit
  FROM public.course_lessons cl
  JOIN public.lessons l ON l.id = cl.lesson_id
  JOIN public.courses c ON c.id = cl.course_id
  WHERE cl.course_id = p_course_id
    AND cl.status = 'published'
    AND cl.lesson_id LIKE 'studio:%'
    AND (
      public.is_founder()
      OR (public.is_teacher() AND EXISTS (
        SELECT 1 FROM public.teacher_languages tl
        WHERE (tl.user_id = auth.uid() OR tl.teacher_id = auth.uid())
          AND lower(tl.language) = lower(CASE lower(c.language)
          WHEN 'english' THEN 'en' WHEN 'french' THEN 'fr'
          WHEN 'italian' THEN 'it' WHEN 'russian' THEN 'ru'
          WHEN 'greek' THEN 'el' WHEN 'spanish' THEN 'es'
          ELSE c.language END)
      ))
      OR (public.is_student() AND public.has_active_course_grant(c.id))
    )
  ORDER BY cl.lesson_number;
$$;

-- The browser used to repeat the date-window logic. Let the database return
-- the caller's active course ids instead, so the UI cache cannot disagree with
-- RLS about expiry.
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
    AND ag.valid_from <= CURRENT_DATE
    AND (ag.valid_until IS NULL OR ag.valid_until >= CURRENT_DATE)
    AND (ag.expires_at IS NULL OR ag.expires_at > NOW())
    AND COALESCE(ag.course_id, ag.course) IS NOT NULL;
$$;

REVOKE ALL ON FUNCTION public.list_my_active_course_grants() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_my_active_course_grants() TO authenticated;
