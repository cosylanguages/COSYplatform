-- Durable classroom lesson records and asynchronous homework.
--
-- A live room is ephemeral: the broadcast channel disappears when the last tab
-- closes. This migration stores the teacher's saved words and the slides marked
-- <slide homework="true"> so the student dashboard can replay the lesson later.
-- The browser never writes classroom_sessions directly; save_classroom_lesson()
-- is the single teacher/founder entry point and derives ownership from auth.uid().

ALTER TABLE public.classroom_sessions
  ADD COLUMN IF NOT EXISTS id UUID DEFAULT gen_random_uuid();
ALTER TABLE public.classroom_sessions
  ADD COLUMN IF NOT EXISTS teacher_id UUID;
ALTER TABLE public.classroom_sessions
  ADD COLUMN IF NOT EXISTS student_id UUID;
ALTER TABLE public.classroom_sessions
  ADD COLUMN IF NOT EXISTS saved_words JSONB DEFAULT '[]'::jsonb;

UPDATE public.classroom_sessions
SET id = gen_random_uuid()
WHERE id IS NULL;

UPDATE public.classroom_sessions
SET teacher_id = host_id
WHERE teacher_id IS NULL;

UPDATE public.classroom_sessions
SET saved_words = '[]'::jsonb
WHERE saved_words IS NULL;

ALTER TABLE public.classroom_sessions ALTER COLUMN id SET NOT NULL;
ALTER TABLE public.classroom_sessions ALTER COLUMN saved_words SET DEFAULT '[]'::jsonb;
ALTER TABLE public.classroom_sessions ALTER COLUMN saved_words SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS classroom_sessions_id_uidx
  ON public.classroom_sessions (id);
CREATE INDEX IF NOT EXISTS classroom_sessions_student_ended_idx
  ON public.classroom_sessions (student_id, ended_at DESC);
CREATE INDEX IF NOT EXISTS classroom_sessions_teacher_ended_idx
  ON public.classroom_sessions (teacher_id, ended_at DESC);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'classroom_sessions_saved_words_array'
  ) THEN
    ALTER TABLE public.classroom_sessions
      ADD CONSTRAINT classroom_sessions_saved_words_array
      CHECK (jsonb_typeof(saved_words) = 'array');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.classroom_homework (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.classroom_sessions(session_id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  lesson_id TEXT NOT NULL,
  slide_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  responses JSONB NOT NULL DEFAULT '{}'::jsonb,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT classroom_homework_slide_ids_array CHECK (jsonb_typeof(slide_ids) = 'array'),
  CONSTRAINT classroom_homework_responses_object CHECK (jsonb_typeof(responses) = 'object'),
  CONSTRAINT classroom_homework_session_student_unique UNIQUE (session_id, student_id)
);

ALTER TABLE public.classroom_homework
  ADD COLUMN IF NOT EXISTS slide_ids JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.classroom_homework
  ADD COLUMN IF NOT EXISTS responses JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.classroom_homework
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;
ALTER TABLE public.classroom_homework
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.classroom_homework
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS classroom_homework_student_pending_idx
  ON public.classroom_homework (student_id, completed_at, created_at DESC);

-- Add the foreign keys that 001_classroom_tables.sql deliberately omitted while
-- it ran before the profile/course baseline.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'classroom_sessions_host_id_fkey'
  ) THEN
    ALTER TABLE public.classroom_sessions
      ADD CONSTRAINT classroom_sessions_host_id_fkey
      FOREIGN KEY (host_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'classroom_sessions_teacher_id_fkey'
  ) THEN
    ALTER TABLE public.classroom_sessions
      ADD CONSTRAINT classroom_sessions_teacher_id_fkey
      FOREIGN KEY (teacher_id) REFERENCES public.profiles(id) ON DELETE SET NULL;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'classroom_sessions_student_id_fkey'
  ) THEN
    ALTER TABLE public.classroom_sessions
      ADD CONSTRAINT classroom_sessions_student_id_fkey
      FOREIGN KEY (student_id) REFERENCES public.profiles(id) ON DELETE SET NULL;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'classroom_sessions_course_id_fkey'
  ) THEN
    ALTER TABLE public.classroom_sessions
      ADD CONSTRAINT classroom_sessions_course_id_fkey
      FOREIGN KEY (course_id) REFERENCES public.courses(id) ON DELETE SET NULL;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'classroom_homework_student_id_fkey'
  ) THEN
    ALTER TABLE public.classroom_homework
      ADD CONSTRAINT classroom_homework_student_id_fkey
      FOREIGN KEY (student_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.touch_classroom_homework()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS touch_classroom_homework ON public.classroom_homework;
CREATE TRIGGER touch_classroom_homework
  BEFORE UPDATE ON public.classroom_homework
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_classroom_homework();

-- A student may keep their answers and finish the assignment, but may not move
-- it to another lesson, session or learner. The browser sends only responses
-- and completed_at; the trigger is the backstop if a stale tab sends more.
CREATE OR REPLACE FUNCTION public.protect_classroom_homework_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.is_founder() THEN
    NEW.updated_at := NOW();
    RETURN NEW;
  END IF;

  IF OLD.student_id = auth.uid() THEN
    IF NEW.session_id IS DISTINCT FROM OLD.session_id
       OR NEW.student_id IS DISTINCT FROM OLD.student_id
       OR NEW.lesson_id IS DISTINCT FROM OLD.lesson_id
       OR NEW.slide_ids IS DISTINCT FROM OLD.slide_ids
       OR NEW.created_at IS DISTINCT FROM OLD.created_at
    THEN
      RAISE EXCEPTION 'Students may only change their answers and completion'
        USING ERRCODE = '42501';
    END IF;
    NEW.updated_at := NOW();
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'Not allowed to update this homework' USING ERRCODE = '42501';
END;
$$;

DROP TRIGGER IF EXISTS protect_classroom_homework_update ON public.classroom_homework;
CREATE TRIGGER protect_classroom_homework_update
  BEFORE UPDATE ON public.classroom_homework
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_classroom_homework_update();

-- One teacher action: save the session, store the words and create the pending
-- homework row for the linked student. Returns the session and homework ids.
CREATE OR REPLACE FUNCTION public.save_classroom_lesson(
  p_room_id TEXT,
  p_lesson_id TEXT DEFAULT NULL,
  p_lesson_title TEXT DEFAULT NULL,
  p_student_id UUID DEFAULT NULL,
  p_saved_words JSONB DEFAULT '[]'::jsonb,
  p_homework_slide_ids JSONB DEFAULT '[]'::jsonb
)
RETURNS TABLE (session_id UUID, homework_id UUID)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_session UUID;
  v_homework UUID;
  v_host UUID;
  v_saved_words JSONB := COALESCE(p_saved_words, '[]'::jsonb);
  v_slide_ids JSONB := COALESCE(p_homework_slide_ids, '[]'::jsonb);
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;
  IF NOT (public.is_teacher() OR public.is_founder()) THEN
    RAISE EXCEPTION 'Only a teacher or founder may finish a classroom'
      USING ERRCODE = '42501';
  END IF;
  IF p_room_id IS NULL OR btrim(p_room_id) = '' THEN
    RAISE EXCEPTION 'room_id is required' USING ERRCODE = '22023';
  END IF;
  IF jsonb_typeof(v_saved_words) <> 'array' OR jsonb_typeof(v_slide_ids) <> 'array' THEN
    RAISE EXCEPTION 'saved_words and slide_ids must be JSON arrays'
      USING ERRCODE = '22023';
  END IF;

  IF p_student_id IS NOT NULL
     AND NOT public.is_founder()
     AND NOT public.teaches_student(p_student_id)
     AND NOT EXISTS (
       SELECT 1
       FROM public.classroom_presence cp
       JOIN public.classroom_sessions cs ON cs.session_id = cp.session_id
       WHERE cp.user_id = p_student_id
         AND cp.status = 'active'
         AND cs.room_id = p_room_id
         AND cs.status = 'live'
     )
  THEN
    RAISE EXCEPTION 'That student is not in this classroom'
      USING ERRCODE = '42501';
  END IF;

  SELECT cs.session_id, cs.host_id
    INTO v_session, v_host
  FROM public.classroom_sessions cs
  WHERE cs.room_id = p_room_id
    AND cs.status = 'live'
  ORDER BY cs.started_at DESC
  LIMIT 1;

  IF v_session IS NULL THEN
    INSERT INTO public.classroom_sessions (
      room_id, host_id, teacher_id, student_id, lesson_id, lesson_title,
      status, saved_words, started_at, ended_at
    )
    VALUES (
      p_room_id, auth.uid(), auth.uid(), p_student_id, p_lesson_id, p_lesson_title,
      'ended', v_saved_words, NOW(), NOW()
    )
    RETURNING session_id INTO v_session;
  ELSE
    IF v_host IS DISTINCT FROM auth.uid() AND NOT public.is_founder() THEN
      RAISE EXCEPTION 'This room is hosted by another teacher'
        USING ERRCODE = '42501';
    END IF;

    UPDATE public.classroom_sessions
    SET teacher_id = auth.uid(),
        student_id = COALESCE(p_student_id, student_id),
        lesson_id = COALESCE(p_lesson_id, lesson_id),
        lesson_title = COALESCE(p_lesson_title, lesson_title),
        saved_words = v_saved_words,
        status = 'ended',
        ended_at = COALESCE(ended_at, NOW()),
        last_heartbeat_at = NOW()
    WHERE session_id = v_session;
  END IF;

  UPDATE public.classroom_presence
  SET status = 'left',
      left_at = COALESCE(left_at, NOW()),
      last_seen_at = NOW()
  WHERE session_id = v_session
    AND status = 'active';

  IF p_student_id IS NOT NULL AND jsonb_array_length(v_slide_ids) > 0 THEN
    INSERT INTO public.classroom_homework (
      session_id, student_id, lesson_id, slide_ids
    )
    VALUES (
      v_session, p_student_id, COALESCE(p_lesson_id, ''), v_slide_ids
    )
    ON CONFLICT (session_id, student_id)
    DO UPDATE SET
      lesson_id = EXCLUDED.lesson_id,
      slide_ids = EXCLUDED.slide_ids,
      updated_at = NOW()
    RETURNING id INTO v_homework;
  END IF;

  RETURN QUERY SELECT v_session, v_homework;
END;
$$;

ALTER TABLE public.classroom_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classroom_homework ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students read own classroom sessions" ON public.classroom_sessions;
CREATE POLICY "Students read own classroom sessions"
  ON public.classroom_sessions FOR SELECT TO authenticated
  USING (
    public.is_founder()
    OR student_id = auth.uid()
    OR teacher_id = auth.uid()
    OR host_id = auth.uid()
  );

DROP POLICY IF EXISTS "Teachers read assigned classroom homework" ON public.classroom_homework;
CREATE POLICY "Teachers read assigned classroom homework"
  ON public.classroom_homework FOR SELECT TO authenticated
  USING (public.is_founder() OR public.teaches_student(student_id));

DROP POLICY IF EXISTS "Students read own classroom homework" ON public.classroom_homework;
CREATE POLICY "Students read own classroom homework"
  ON public.classroom_homework FOR SELECT TO authenticated
  USING (student_id = auth.uid());

DROP POLICY IF EXISTS "Students update own classroom homework" ON public.classroom_homework;
CREATE POLICY "Students update own classroom homework"
  ON public.classroom_homework FOR UPDATE TO authenticated
  USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid());

DROP POLICY IF EXISTS "Founder full access on classroom homework" ON public.classroom_homework;
CREATE POLICY "Founder full access on classroom homework"
  ON public.classroom_homework FOR ALL TO authenticated
  USING (public.is_founder())
  WITH CHECK (public.is_founder());

REVOKE ALL ON public.classroom_homework FROM PUBLIC, anon, authenticated;
GRANT SELECT, UPDATE ON public.classroom_homework TO authenticated;
REVOKE ALL ON FUNCTION public.save_classroom_lesson(TEXT, TEXT, TEXT, UUID, JSONB, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_classroom_lesson(TEXT, TEXT, TEXT, UUID, JSONB, JSONB) TO authenticated;
