-- Which lessons has the signed-in student actually been taught?
--
-- The student pages use this to open only lessons already taught (the roadmap, the lesson
-- route and the course list). A lesson counts as taught when the student:
--   1. was in a live classroom session where the teacher set that lesson,
--   2. received a recap the teacher shared for that lesson, or
--   3. had a teaching session confirmed as completed for that lesson.
--
-- A student cannot create any of these themselves: only a teacher or founder can start a
-- classroom session, recaps are written by teachers, and only the teacher updates a session
-- status. The function only ever reports on the caller (auth.uid()).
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
  ) t
  WHERE auth.uid() IS NOT NULL
  GROUP BY t.lesson_id, t.course_id
  ORDER BY MAX(t.taught_at) DESC;
$$;

REVOKE ALL ON FUNCTION public.list_my_taught_lessons() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_my_taught_lessons() TO authenticated;
