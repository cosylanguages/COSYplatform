-- Private teacher notes on a lesson session.
--
-- public.teaching_sessions.notes could be read by the student: the student read policy returns whole
-- rows, so a student's own account could select the teacher's private notes (for example
-- "parent called"). Notes now live in public.teaching_session_notes, which only the teacher of the
-- session and the founder can read or change. A student has no policy on it at all.
--
-- What this file does, in order:
--   1. creates public.teaching_session_notes with row-level security,
--   2. copies any existing teaching_sessions.notes into it,
--   3. drops the student-readable column.
--
-- If public.teaching_sessions does not exist yet (its migration has not been applied), this file
-- does nothing and says so. Run it again after that migration. It can be run more than once.
DO $migration$
BEGIN
  IF to_regclass('public.teaching_sessions') IS NULL THEN
    RAISE NOTICE 'public.teaching_sessions does not exist yet, so there is nothing to protect. Run this file again after the teaching sessions migration.';
    RETURN;
  END IF;

  CREATE TABLE IF NOT EXISTS public.teaching_session_notes (
    teaching_session_id UUID PRIMARY KEY
      REFERENCES public.teaching_sessions(teaching_session_id) ON DELETE CASCADE,
    author_id UUID DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE SET NULL,
    notes TEXT NOT NULL CHECK (char_length(btrim(notes)) BETWEEN 1 AND 20000),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  ALTER TABLE public.teaching_session_notes ENABLE ROW LEVEL SECURITY;

  -- Supabase grants every privilege on a new table to the signed-in role, so take them all back
  -- first. Row-level security below decides who may do what.
  REVOKE ALL ON public.teaching_session_notes FROM PUBLIC, anon, authenticated;
  GRANT SELECT, INSERT, UPDATE, DELETE ON public.teaching_session_notes TO authenticated;

  DROP POLICY IF EXISTS "Teachers manage notes on their own sessions" ON public.teaching_session_notes;
  CREATE POLICY "Teachers manage notes on their own sessions"
    ON public.teaching_session_notes FOR ALL TO authenticated
    USING (EXISTS (
      SELECT 1 FROM public.teaching_sessions s
      WHERE s.teaching_session_id = teaching_session_notes.teaching_session_id
        AND s.teacher_id = auth.uid()
    ))
    WITH CHECK (EXISTS (
      SELECT 1 FROM public.teaching_sessions s
      WHERE s.teaching_session_id = teaching_session_notes.teaching_session_id
        AND s.teacher_id = auth.uid()
    ));

  DROP POLICY IF EXISTS "Founder full access on session notes" ON public.teaching_session_notes;
  CREATE POLICY "Founder full access on session notes"
    ON public.teaching_session_notes FOR ALL TO authenticated
    USING (public.is_founder())
    WITH CHECK (public.is_founder());

  CREATE OR REPLACE FUNCTION public.touch_teaching_session_note()
  RETURNS TRIGGER LANGUAGE plpgsql AS $touch$
  BEGIN
    NEW.updated_at := NOW();
    RETURN NEW;
  END;
  $touch$;

  DROP TRIGGER IF EXISTS teaching_session_notes_touch ON public.teaching_session_notes;
  CREATE TRIGGER teaching_session_notes_touch
    BEFORE UPDATE ON public.teaching_session_notes
    FOR EACH ROW EXECUTE FUNCTION public.touch_teaching_session_note();

  -- Move what is already there, then remove the readable column.
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'teaching_sessions' AND column_name = 'notes'
  ) THEN
    INSERT INTO public.teaching_session_notes (teaching_session_id, author_id, notes)
    SELECT ts.teaching_session_id, ts.teacher_id, btrim(ts.notes)
    FROM public.teaching_sessions ts
    WHERE ts.notes IS NOT NULL AND btrim(ts.notes) <> ''
    ON CONFLICT (teaching_session_id) DO NOTHING;

    ALTER TABLE public.teaching_sessions DROP COLUMN notes;
  END IF;
END
$migration$;
