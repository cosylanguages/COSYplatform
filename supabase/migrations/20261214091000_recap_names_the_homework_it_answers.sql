-- The recap answers the lesson's homework, but nothing recorded that, so the student
-- could not tell which of their pieces of work a recap was about. homework_assignments
-- already had recap_id; this fills it in for every writer, and hands it to the student.

CREATE OR REPLACE FUNCTION public.sync_homework_recap_link()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.homework_assignments
     SET recap_id = NEW.recap_id,
         updated_at = NOW()
   WHERE student_id = NEW.student_id
     AND lesson_id = NEW.lesson_id
     AND recap_id IS DISTINCT FROM NEW.recap_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS lesson_recaps_link_homework ON public.lesson_recaps;
CREATE TRIGGER lesson_recaps_link_homework
  AFTER INSERT OR UPDATE OF lesson_id ON public.lesson_recaps
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_homework_recap_link();

-- Recaps written before this migration point at their homework too, newest recap wins.
WITH newest AS (
  SELECT DISTINCT ON (student_id, lesson_id) recap_id, student_id, lesson_id
    FROM public.lesson_recaps
   ORDER BY student_id, lesson_id, created_at DESC
)
UPDATE public.homework_assignments h
   SET recap_id = n.recap_id,
       updated_at = NOW()
  FROM newest n
 WHERE h.student_id = n.student_id
   AND h.lesson_id = n.lesson_id
   AND h.recap_id IS DISTINCT FROM n.recap_id;

-- The student needs the link on the homework row to offer it.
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
  reviewed_at TIMESTAMPTZ,
  recap_id UUID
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
    h.reviewed_at,
    h.recap_id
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
