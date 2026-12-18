-- A teacher grades the work in "Work to review", which writes to lesson_submissions.
-- The student's homework row lives in homework_assignments and stayed 'submitted'
-- forever, and the feedback the teacher wrote never reached the page the student
-- reads it on. The database closes that gap, so every writer gets it, not just the
-- current review screen.

ALTER TABLE public.homework_assignments
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;

-- One grading answers every section of the same lesson that is still open, which is
-- how the teacher thinks of it: the work is done, not one row of it.
CREATE OR REPLACE FUNCTION public.sync_homework_review_from_submission()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'reviewed' AND OLD.status IS DISTINCT FROM 'reviewed' THEN
    UPDATE public.homework_assignments
       SET status = 'reviewed',
           feedback = COALESCE(NEW.feedback, homework_assignments.feedback),
           reviewed_at = COALESCE(NEW.reviewed_at, NOW()),
           updated_at = NOW()
     WHERE student_id = NEW.student_id
       AND lesson_id = NEW.lesson_id
       AND status = 'submitted';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS lesson_submissions_sync_homework ON public.lesson_submissions;
CREATE TRIGGER lesson_submissions_sync_homework
  AFTER UPDATE OF status ON public.lesson_submissions
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_homework_review_from_submission();

-- Work already graded before this migration gets the same treatment, once.
UPDATE public.homework_assignments h
   SET status = 'reviewed',
       feedback = COALESCE(h.feedback, s.feedback),
       reviewed_at = s.reviewed_at,
       updated_at = NOW()
  FROM public.lesson_submissions s
 WHERE h.student_id = s.student_id
   AND h.lesson_id = s.lesson_id
   AND h.status = 'submitted'
   AND s.status = 'reviewed'
   AND s.reviewed_at IS NOT NULL;

-- The return type changes, so the function is replaced rather than overwritten.
DROP FUNCTION IF EXISTS public.list_my_homework(TEXT);

CREATE FUNCTION public.list_my_homework(p_status TEXT DEFAULT NULL)
RETURNS TABLE (
  homework_id UUID,
  title TEXT,
  instructions TEXT,
  skill TEXT,
  due_at TIMESTAMPTZ,
  status TEXT,
  student_note TEXT,
  feedback TEXT,
  completed_at TIMESTAMPTZ,
  course_id TEXT,
  course_title TEXT,
  lesson_id TEXT,
  teacher_name TEXT,
  created_at TIMESTAMPTZ,
  reviewed_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    h.homework_id,
    h.title,
    h.instructions,
    h.skill,
    h.due_at,
    h.status,
    h.student_note,
    h.feedback,
    h.completed_at,
    h.course_id,
    COALESCE(c.title, h.course_id) AS course_title,
    h.lesson_id,
    p.display_name AS teacher_name,
    h.created_at,
    h.reviewed_at
  FROM public.homework_assignments h
  LEFT JOIN public.courses c ON c.id = h.course_id
  LEFT JOIN public.profiles p ON p.id = h.teacher_id
  WHERE h.student_id = auth.uid()
    AND (p_status IS NULL OR h.status = p_status)
  ORDER BY
    CASE h.status WHEN 'done' THEN 1 ELSE 0 END,
    h.due_at NULLS LAST,
    h.created_at DESC
  LIMIT 200;
$$;

REVOKE ALL ON FUNCTION public.list_my_homework(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_my_homework(TEXT) TO authenticated;
