-- Students open only the lessons they have been taught.
--
-- 1. public.taught_lessons: a teacher marks a lesson as taught to one of their students.
-- 2. public.list_my_taught_lessons(): the lessons the signed-in student has been taught.
--
-- A lesson counts as taught when the student:
--   1. was in a live classroom session where the teacher set that lesson,
--   2. received a recap the teacher shared for that lesson,
--   3. had a teaching session confirmed as completed for that lesson, or
--   4. had the lesson marked as taught by their teacher (public.taught_lessons).
--
-- A student cannot create any of these themselves: only a teacher or founder can start a
-- classroom session, recaps are written by teachers, only the teacher sets a session status,
-- and only a teacher of that student can add a row to taught_lessons.
-- The whole file can be run more than once.

CREATE TABLE IF NOT EXISTS public.taught_lessons (
  taught_lesson_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  teacher_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id TEXT CHECK (course_id IS NULL OR char_length(course_id) <= 200),
  lesson_id TEXT NOT NULL CHECK (char_length(btrim(lesson_id)) BETWEEN 1 AND 500),
  taught_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT taught_lessons_one_per_student_lesson UNIQUE (student_id, lesson_id)
);

CREATE INDEX IF NOT EXISTS taught_lessons_teacher_course_idx
  ON public.taught_lessons (teacher_id, course_id);

ALTER TABLE public.taught_lessons ENABLE ROW LEVEL SECURITY;

-- Supabase grants every privilege on a new table to the signed-in role by default, so take
-- them all back first and then grant only what is needed. No UPDATE: a mark is added or undone.
REVOKE ALL ON public.taught_lessons FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.taught_lessons TO authenticated;

-- A teacher sees the marks they made. Students have no direct access: they only learn the
-- result through list_my_taught_lessons().
DROP POLICY IF EXISTS "Teachers read lessons they marked as taught" ON public.taught_lessons;
CREATE POLICY "Teachers read lessons they marked as taught"
  ON public.taught_lessons FOR SELECT TO authenticated
  USING (teacher_id = auth.uid());

-- A teacher can mark a lesson only for one of their own active students, and only as themselves.
DROP POLICY IF EXISTS "Teachers mark lessons as taught for their students" ON public.taught_lessons;
CREATE POLICY "Teachers mark lessons as taught for their students"
  ON public.taught_lessons FOR INSERT TO authenticated
  WITH CHECK (
    teacher_id = auth.uid()
    AND public.teaches_student(student_id)
  );

-- A teacher can undo a mark they made (a mistake, or the wrong student).
DROP POLICY IF EXISTS "Teachers undo lessons they marked as taught" ON public.taught_lessons;
CREATE POLICY "Teachers undo lessons they marked as taught"
  ON public.taught_lessons FOR DELETE TO authenticated
  USING (teacher_id = auth.uid());

DROP POLICY IF EXISTS "Founder full access on taught lessons" ON public.taught_lessons;
CREATE POLICY "Founder full access on taught lessons"
  ON public.taught_lessons FOR ALL TO authenticated
  USING (public.is_founder())
  WITH CHECK (public.is_founder());

CREATE OR REPLACE FUNCTION public.list_my_taught_lessons()
RETURNS TABLE (
  lesson_id TEXT,
  course_id TEXT,
  taught_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    t.lesson_id,
    t.course_id,
    MAX(t.taught_at) AS taught_at
  FROM (
    SELECT cs.lesson_id, cs.course_id, cs.started_at AS taught_at
    FROM public.classroom_presence cp
    JOIN public.classroom_sessions cs ON cs.session_id = cp.session_id
    WHERE cp.user_id = auth.uid()
      AND cp.role = 'student'
      AND NULLIF(btrim(cs.lesson_id), '') IS NOT NULL

    UNION ALL

    SELECT lr.lesson_id, lr.course_id, COALESCE(lr.shared_at, lr.created_at) AS taught_at
    FROM public.lesson_recaps lr
    WHERE lr.student_id = auth.uid()
      AND lr.shared_at IS NOT NULL
      AND NULLIF(btrim(lr.lesson_id), '') IS NOT NULL

    UNION ALL

    SELECT ts.lesson_id, ts.course_id, ts.starts_at AS taught_at
    FROM public.teaching_sessions ts
    WHERE ts.student_id = auth.uid()
      AND ts.status = 'completed'
      AND NULLIF(btrim(ts.lesson_id), '') IS NOT NULL

    UNION ALL

    SELECT tl.lesson_id, tl.course_id, tl.taught_at
    FROM public.taught_lessons tl
    WHERE tl.student_id = auth.uid()
  ) t
  WHERE auth.uid() IS NOT NULL
  GROUP BY t.lesson_id, t.course_id
  ORDER BY MAX(t.taught_at) DESC;
$$;

REVOKE ALL ON FUNCTION public.list_my_taught_lessons() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_my_taught_lessons() TO authenticated;
