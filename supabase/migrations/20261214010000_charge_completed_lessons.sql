-- Charging a lesson when it is taught, not when someone remembers.
--
-- Until now the ledger only moved when a founder pressed a button, so the numbers drifted from
-- reality as soon as a busy week arrived. The lesson already has a row in teaching_sessions and
-- the teacher already marks it completed; that transition is the moment the lesson becomes real.
--
-- 1. public.charge_completed_lesson(): an AFTER trigger that writes the -1 row, once per session.
-- 2. public.charge_unbilled_lessons(p_limit): a founder-only repair for lessons that were
--    completed before the trigger existed.
-- 3. public.founder_credit_summary() gains `unbilled`, so the gap is visible instead of silent.
--
-- What is deliberately NOT charged: a cancelled lesson, a no-show (the founder decides whether a
-- no-show costs a lesson), and a session with no student. Nothing is backfilled here: charging
-- history in bulk would rewrite balances without warning, so it stays a founder's explicit choice.
-- The whole file can be run more than once.

CREATE OR REPLACE FUNCTION public.charge_completed_lesson()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status <> 'completed' THEN
    RETURN NEW;
  END IF;
  -- A completed row that stays completed is not a second lesson.
  IF TG_OP = 'UPDATE' AND OLD.status = 'completed' THEN
    RETURN NEW;
  END IF;
  IF NEW.student_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- The teacher's account writes this row, and the teacher is not allowed to write credits, so
  -- the function runs as its owner. It only ever inserts values taken from the session row.
  INSERT INTO public.lesson_credits (
    student_id, teacher_id, delta, reason, teaching_session_id, note, created_by
  )
  VALUES (NEW.student_id, NEW.teacher_id, -1, 'lesson', NEW.teaching_session_id, NULL, NULL)
  ON CONFLICT (teaching_session_id) WHERE teaching_session_id IS NOT NULL DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS teaching_sessions_charge_on_completion ON public.teaching_sessions;
CREATE TRIGGER teaching_sessions_charge_on_completion
  AFTER INSERT OR UPDATE OF status ON public.teaching_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.charge_completed_lesson();

-- Lessons completed before the trigger existed are not charged automatically. A founder can
-- close the gap in one move, in batches, and each call reports what it did.
CREATE OR REPLACE FUNCTION public.charge_unbilled_lessons(p_limit INT DEFAULT 50)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  charged INTEGER;
BEGIN
  IF NOT public.is_founder() THEN
    RAISE EXCEPTION 'Only a founder can charge lessons.';
  END IF;

  WITH candidates AS (
    SELECT s.teaching_session_id, s.student_id, s.teacher_id
    FROM public.teaching_sessions s
    WHERE s.status = 'completed'
      AND s.student_id IS NOT NULL
      AND NOT EXISTS (
        SELECT 1 FROM public.lesson_credits l
        WHERE l.teaching_session_id = s.teaching_session_id
      )
    ORDER BY s.starts_at
    LIMIT GREATEST(1, LEAST(COALESCE(p_limit, 50), 200))
  ), inserted AS (
    INSERT INTO public.lesson_credits (
      student_id, teacher_id, delta, reason, teaching_session_id, note, created_by
    )
    SELECT c.student_id, c.teacher_id, -1, 'lesson', c.teaching_session_id, NULL, auth.uid()
    FROM candidates c
    ON CONFLICT (teaching_session_id) WHERE teaching_session_id IS NOT NULL DO NOTHING
    RETURNING 1
  )
  SELECT COUNT(*)::INT INTO charged FROM inserted;

  RETURN charged;
END;
$$;

-- Permissive policies are OR'ed together, so the `FOR ALL` policy that only checked
-- is_founder() let a founder write a row attributed to anybody, which defeats the audit trail.
-- Every policy that can INSERT now carries the same rule: the row is written as the founder.
DROP POLICY IF EXISTS "Founder full access on lesson credits" ON public.lesson_credits;
CREATE POLICY "Founder full access on lesson credits"
  ON public.lesson_credits FOR ALL TO authenticated
  USING (public.is_founder())
  WITH CHECK (public.is_founder() AND created_by = auth.uid());

DROP POLICY IF EXISTS "Founder records credits" ON public.lesson_credits;
CREATE POLICY "Founder records credits"
  ON public.lesson_credits FOR INSERT TO authenticated
  WITH CHECK (public.is_founder() AND created_by = auth.uid());

-- Adding an OUT column changes the row type, so the function is dropped and recreated.
DROP FUNCTION IF EXISTS public.founder_credit_summary();

CREATE OR REPLACE FUNCTION public.founder_credit_summary()
RETURNS TABLE (
  outstanding INTEGER,
  used_30d INTEGER,
  purchased_30d INTEGER,
  students_with_credits INTEGER,
  unbilled INTEGER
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
                )), 0)::INT
  WHERE public.is_founder();
$$;

REVOKE ALL ON FUNCTION public.founder_credit_summary() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.charge_unbilled_lessons(INT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.founder_credit_summary() TO authenticated;
GRANT EXECUTE ON FUNCTION public.charge_unbilled_lessons(INT) TO authenticated;
