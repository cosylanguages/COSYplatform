-- Daily challenge completions are a student-owned practice record.
--
-- They are separate from lesson_progress because a daily challenge is not a
-- course lesson and does not carry an enrollment. A teacher linked to the
-- student can read the rows; the student can create, update and delete their
-- own rows.

CREATE TABLE IF NOT EXISTS public.daily_challenge_completions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  challenge_date DATE NOT NULL DEFAULT CURRENT_DATE,
  selection_key TEXT NOT NULL,
  slot SMALLINT NOT NULL CHECK (slot >= 0 AND slot < 10),
  card_id TEXT NOT NULL,
  language TEXT NOT NULL,
  course TEXT NOT NULL,
  level TEXT,
  title TEXT,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT daily_challenge_completions_slot_unique
    UNIQUE (student_id, challenge_date, selection_key, slot)
);

CREATE INDEX IF NOT EXISTS daily_challenge_completions_student_date_idx
  ON public.daily_challenge_completions (student_id, challenge_date DESC);
CREATE INDEX IF NOT EXISTS daily_challenge_completions_date_idx
  ON public.daily_challenge_completions (challenge_date);

ALTER TABLE public.daily_challenge_completions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students read own daily challenge completions" ON public.daily_challenge_completions;
CREATE POLICY "Students read own daily challenge completions"
  ON public.daily_challenge_completions FOR SELECT TO authenticated
  USING (student_id = auth.uid());

DROP POLICY IF EXISTS "Students insert own daily challenge completions" ON public.daily_challenge_completions;
CREATE POLICY "Students insert own daily challenge completions"
  ON public.daily_challenge_completions FOR INSERT TO authenticated
  WITH CHECK (student_id = auth.uid());

DROP POLICY IF EXISTS "Students update own daily challenge completions" ON public.daily_challenge_completions;
CREATE POLICY "Students update own daily challenge completions"
  ON public.daily_challenge_completions FOR UPDATE TO authenticated
  USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid());

DROP POLICY IF EXISTS "Students delete own daily challenge completions" ON public.daily_challenge_completions;
CREATE POLICY "Students delete own daily challenge completions"
  ON public.daily_challenge_completions FOR DELETE TO authenticated
  USING (student_id = auth.uid());

DROP POLICY IF EXISTS "Teachers read linked student daily challenge completions" ON public.daily_challenge_completions;
CREATE POLICY "Teachers read linked student daily challenge completions"
  ON public.daily_challenge_completions FOR SELECT TO authenticated
  USING (public.teaches_student(student_id));

DROP POLICY IF EXISTS "Founder full access on daily challenge completions" ON public.daily_challenge_completions;
CREATE POLICY "Founder full access on daily challenge completions"
  ON public.daily_challenge_completions FOR ALL TO authenticated
  USING (public.is_founder())
  WITH CHECK (public.is_founder());

REVOKE ALL ON public.daily_challenge_completions FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.daily_challenge_completions TO authenticated;
