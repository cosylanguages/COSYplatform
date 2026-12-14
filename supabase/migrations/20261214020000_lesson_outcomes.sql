-- Four outcomes, one of which costs the student a lesson.
--
-- A lesson that has been and gone needs a truthful answer, and "cancelled" is not one of them:
-- a student who does not come and a teacher who does not come are different failures with
-- different consequences. So teaching_sessions learns two more outcomes:
--
--   completed       the lesson took place                      -> one credit is used
--   no_show         the student did not come                   -> no credit is used here
--   teacher_absent  we could not teach                         -> no credit is used, we owe a time
--   rescheduled     it moved, and will be taught later         -> no credit is used yet
--   cancelled       it will not happen                         -> no credit is used
--
-- Only `completed` charges, because that is the only outcome where the student received
-- something. A student's absence is a business decision, not a database one: the founder sees it
-- counted below and can charge the lesson from People, which is reversible by a refund. Charging
-- automatically would be the one move nobody could undo from the app.
--
-- The whole file can be run more than once.

-- The original status check was written inline, so its name is whatever Postgres chose. Drop any
-- check constraint on this table whose definition names the status column, then install a named one.
DO $$
DECLARE con record;
BEGIN
  FOR con IN
    SELECT c.conname
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname = 'teaching_sessions'
      AND c.contype = 'c'
      AND pg_get_constraintdef(c.oid) ILIKE '%status%'
      AND pg_get_constraintdef(c.oid) ILIKE '%completed%'
  LOOP
    EXECUTE format('ALTER TABLE public.teaching_sessions DROP CONSTRAINT %I', con.conname);
  END LOOP;
END $$;

ALTER TABLE public.teaching_sessions
  ADD CONSTRAINT teaching_sessions_status_check
  CHECK (status IN ('scheduled', 'completed', 'no_show', 'teacher_absent', 'rescheduled', 'cancelled'));

-- The founder's question gains the two gaps that are not about money: lessons the student missed,
-- and lessons we failed to teach. Both are counted over the same 30 days as the rest.
DROP FUNCTION IF EXISTS public.founder_credit_summary();

CREATE OR REPLACE FUNCTION public.founder_credit_summary()
RETURNS TABLE (
  outstanding INTEGER,
  used_30d INTEGER,
  purchased_30d INTEGER,
  students_with_credits INTEGER,
  unbilled INTEGER,
  student_absences_30d INTEGER,
  teacher_absences_30d INTEGER
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH per_student AS (
    SELECT student_id, SUM(delta)::INT AS balance
    FROM public.lesson_credits
    GROUP BY student_id
  )
  SELECT
    COALESCE((SELECT SUM(GREATEST(balance, 0)) FROM per_student), 0)::INT,
    COALESCE((SELECT SUM(-delta) FROM public.lesson_credits
              WHERE reason = 'lesson' AND created_at >= NOW() - INTERVAL '30 days'), 0)::INT,
    COALESCE((SELECT SUM(delta) FROM public.lesson_credits
              WHERE reason = 'purchase' AND created_at >= NOW() - INTERVAL '30 days'), 0)::INT,
    COALESCE((SELECT COUNT(*) FROM per_student WHERE balance > 0), 0)::INT,
    COALESCE((SELECT COUNT(*)
              FROM public.teaching_sessions s
              WHERE s.status = 'completed'
                AND s.student_id IS NOT NULL
                AND NOT EXISTS (
                  SELECT 1 FROM public.lesson_credits l
                  WHERE l.teaching_session_id = s.teaching_session_id
                )), 0)::INT,
    COALESCE((SELECT COUNT(*) FROM public.teaching_sessions s
              WHERE s.status = 'no_show'
                AND s.starts_at >= NOW() - INTERVAL '30 days'), 0)::INT,
    COALESCE((SELECT COUNT(*) FROM public.teaching_sessions s
              WHERE s.status = 'teacher_absent'
                AND s.starts_at >= NOW() - INTERVAL '30 days'), 0)::INT
  WHERE public.is_founder();
$$;

REVOKE ALL ON FUNCTION public.founder_credit_summary() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.founder_credit_summary() TO authenticated;
