-- A student who does not come uses the lesson.
--
-- The rule changed: an absence costs the student one lesson, because the time was held for them
-- and the teacher was there. That is the founder's policy, so the trigger now charges for it.
--
-- It is recorded as `reason = 'no_show'` rather than `'lesson'` on purpose. The balance is the
-- same -1, but "lessons taught" must not grow: teacher_credit_summary() counts `reason = 'lesson'`,
-- so a lesson nobody taught never shows up as work the teacher delivered. The founder's
-- used_30d counts both, because both spend a credit.
--
-- Nothing is backfilled. Absences recorded before this rule existed stay uncharged: a policy
-- change applies forward, and charging two months of history would move money nobody agreed to.
-- charge_unbilled_lessons() keeps repairing taught lessons only, for the same reason.
--
-- The whole file can be run more than once.

-- The original check was written inline, so its name is whatever Postgres chose.
DO $$
DECLARE con record;
BEGIN
  FOR con IN
    SELECT c.conname
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname = 'lesson_credits'
      AND c.contype = 'c'
      AND pg_get_constraintdef(c.oid) ILIKE '%reason%'
      AND pg_get_constraintdef(c.oid) ILIKE '%purchase%'
  LOOP
    EXECUTE format('ALTER TABLE public.lesson_credits DROP CONSTRAINT %I', con.conname);
  END LOOP;
END $$;

ALTER TABLE public.lesson_credits
  ADD CONSTRAINT lesson_credits_reason_check
  CHECK (reason IN ('purchase', 'lesson', 'no_show', 'refund', 'expiry', 'adjustment'));

-- One charge per session, whatever the outcome: the unique index and the OLD.status guard are
-- unchanged, so flipping a status back and forth still charges once.
DROP TRIGGER IF EXISTS teaching_sessions_charge_on_completion ON public.teaching_sessions;

CREATE OR REPLACE FUNCTION public.charge_lesson_outcome()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  kind TEXT;
BEGIN
  IF NEW.status = OLD.status THEN
    RETURN NEW;
  END IF;

  -- Only the two outcomes where the student had the teacher's time.
  kind := CASE NEW.status
    WHEN 'completed' THEN 'lesson'
    WHEN 'no_show' THEN 'no_show'
    ELSE NULL
  END;
  IF kind IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.student_id IS NULL THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.lesson_credits (student_id, teacher_id, delta, reason, teaching_session_id, created_by)
  VALUES (NEW.student_id, NEW.teacher_id, -1, kind, NEW.teaching_session_id, COALESCE(auth.uid(), NEW.teacher_id))
  ON CONFLICT (teaching_session_id) WHERE teaching_session_id IS NOT NULL DO NOTHING;

  RETURN NEW;
END $$;

CREATE TRIGGER teaching_sessions_charge_on_completion
  AFTER UPDATE OF status ON public.teaching_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.charge_lesson_outcome();

-- The founder's "used" number counts every credit spent on a lesson, taught or missed.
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
              WHERE reason IN ('lesson', 'no_show')
                AND created_at >= NOW() - INTERVAL '30 days'), 0)::INT,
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

-- The old name is gone with the rule it encoded. Anything still calling it should fail loudly
-- rather than quietly charge for the wrong reason.
DROP FUNCTION IF EXISTS public.charge_completed_lesson();
