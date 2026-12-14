-- Lesson credits: one ledger, three questions.
--
-- A student asks "how many lessons do I have left". A teacher asks "how many lessons did I
-- teach this month". The founder asks "how many lessons have I sold but not yet delivered".
-- All three read this one table; only the question changes.
--
-- 1. public.lesson_credits: an append-only ledger. A purchase adds credits to a student, a
--    delivered lesson takes one away, a refund adds one back, an expiry removes what is left.
--    Rows are never edited: a mistake is corrected by writing the opposite row.
-- 2. public.list_my_lesson_credits(p_limit): the signed-in student's own ledger.
-- 3. public.teacher_credit_summary(): lessons the signed-in teacher delivered.
-- 4. public.founder_credit_summary(): credits sold but not yet delivered, across the school.
--
-- Only a founder writes to the ledger. A teacher never charges a student, and a student never
-- buys a lesson themselves: the money arrives through a payment the founder records.
-- The whole file can be run more than once.

CREATE TABLE IF NOT EXISTS public.lesson_credits (
  credit_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  -- The teacher the credit belongs to: who will deliver the lesson, or who did.
  teacher_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  delta INTEGER NOT NULL CHECK (delta <> 0),
  reason TEXT NOT NULL CHECK (reason IN ('purchase', 'lesson', 'refund', 'expiry', 'adjustment')),
  -- The lesson a charge belongs to, so the same lesson can never be charged twice.
  teaching_session_id UUID,
  note TEXT CHECK (note IS NULL OR char_length(note) <= 500),
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- A lesson is charged once. A purchase has no session, so it is not covered by this rule.
CREATE UNIQUE INDEX IF NOT EXISTS lesson_credits_one_charge_per_session
  ON public.lesson_credits (teaching_session_id)
  WHERE teaching_session_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS lesson_credits_student_idx
  ON public.lesson_credits (student_id, created_at DESC);

CREATE INDEX IF NOT EXISTS lesson_credits_teacher_idx
  ON public.lesson_credits (teacher_id, created_at DESC);

ALTER TABLE public.lesson_credits ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.lesson_credits FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.lesson_credits TO authenticated;

-- A student reads their own ledger. There is no UPDATE or DELETE policy: a row, once written,
-- stays, and a correction is another row.
DROP POLICY IF EXISTS "Students read their own credits" ON public.lesson_credits;
CREATE POLICY "Students read their own credits"
  ON public.lesson_credits FOR SELECT TO authenticated
  USING (student_id = auth.uid());

-- A teacher reads the credits of the students they teach, and only those.
DROP POLICY IF EXISTS "Teachers read credits of their students" ON public.lesson_credits;
CREATE POLICY "Teachers read credits of their students"
  ON public.lesson_credits FOR SELECT TO authenticated
  USING (public.teaches_student(student_id));

DROP POLICY IF EXISTS "Founder full access on lesson credits" ON public.lesson_credits;
CREATE POLICY "Founder full access on lesson credits"
  ON public.lesson_credits FOR ALL TO authenticated
  USING (public.is_founder())
  WITH CHECK (public.is_founder());

-- Only a founder writes a row, and only as themselves.
DROP POLICY IF EXISTS "Founder records credits" ON public.lesson_credits;
CREATE POLICY "Founder records credits"
  ON public.lesson_credits FOR INSERT TO authenticated
  WITH CHECK (public.is_founder() AND (created_by IS NULL OR created_by = auth.uid()));

-- The student's own ledger, newest first. A student sees the movement, not who wrote it.
CREATE OR REPLACE FUNCTION public.list_my_lesson_credits(p_limit INT DEFAULT 50)
RETURNS TABLE (
  credit_id UUID,
  delta INTEGER,
  reason TEXT,
  note TEXT,
  created_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT l.credit_id, l.delta, l.reason, l.note, l.created_at
  FROM public.lesson_credits l
  WHERE l.student_id = auth.uid()
  ORDER BY l.created_at DESC
  LIMIT GREATEST(1, LEAST(COALESCE(p_limit, 50), 200));
$$;

-- A teacher's question is about work already done: lessons charged in the last 30 days, and
-- in total, for the students they teach. A founder gets the whole school.
CREATE OR REPLACE FUNCTION public.teacher_credit_summary()
RETURNS TABLE (
  delivered_30d INTEGER,
  delivered_total INTEGER,
  students INTEGER
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    COALESCE(SUM(CASE WHEN l.created_at >= NOW() - INTERVAL '30 days' THEN -l.delta ELSE 0 END), 0)::INT,
    COALESCE(SUM(-l.delta), 0)::INT,
    COUNT(DISTINCT l.student_id)::INT
  FROM public.lesson_credits l
  WHERE l.reason = 'lesson'
    AND (
      (public.is_founder())
      OR (public.is_teacher() AND public.teaches_student(l.student_id))
    );
$$;

-- The founder's question is about money not yet earned: credits a student paid for and has not
-- spent. A student whose ledger is negative (an over-charge being corrected) counts as zero.
-- Later migrations widen this function's return type, and CREATE OR REPLACE cannot change a
-- row type, so the drop makes the whole chain re-runnable after a partial failure.
DROP FUNCTION IF EXISTS public.founder_credit_summary();

CREATE OR REPLACE FUNCTION public.founder_credit_summary()
RETURNS TABLE (
  outstanding INTEGER,
  used_30d INTEGER,
  purchased_30d INTEGER,
  students_with_credits INTEGER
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
    COALESCE((SELECT COUNT(*) FROM per_student WHERE balance > 0), 0)::INT
  WHERE public.is_founder();
$$;

REVOKE ALL ON FUNCTION public.list_my_lesson_credits(INT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.teacher_credit_summary() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.founder_credit_summary() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.list_my_lesson_credits(INT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.teacher_credit_summary() TO authenticated;
GRANT EXECUTE ON FUNCTION public.founder_credit_summary() TO authenticated;
