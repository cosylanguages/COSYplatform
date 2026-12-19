-- Classroom persistence: completed lessons, saved words and homework.
--
-- This file is intentionally order-safe. Supabase runs migrations by filename,
-- and "001" sorts before the timestamped baseline that creates public.profiles
-- and public.courses. The table definitions below therefore avoid foreign keys
-- to those tables; 20261215000000_classroom_tables.sql adds the constraints,
-- the teacher/founder policies and the save_classroom_lesson() RPC once the
-- baseline exists. Keeping this file lets a reviewer read the requested
-- 001_classroom_tables.sql shape while a fresh database still migrates cleanly.

CREATE TABLE IF NOT EXISTS public.classroom_sessions (
  session_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  id UUID NOT NULL DEFAULT gen_random_uuid(),
  room_id TEXT NOT NULL,
  host_id UUID NOT NULL,
  teacher_id UUID,
  student_id UUID,
  course_id TEXT,
  lesson_id TEXT,
  lesson_title TEXT,
  provider TEXT NOT NULL DEFAULT 'jitsi',
  status TEXT NOT NULL DEFAULT 'live' CHECK (status IN ('live', 'ended')),
  saved_words JSONB NOT NULL DEFAULT '[]'::jsonb,
  max_participants SMALLINT NOT NULL DEFAULT 10 CHECK (max_participants > 0 AND max_participants <= 100),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_heartbeat_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT classroom_sessions_saved_words_array CHECK (jsonb_typeof(saved_words) = 'array')
);

CREATE UNIQUE INDEX IF NOT EXISTS classroom_sessions_id_uidx
  ON public.classroom_sessions (id);
CREATE INDEX IF NOT EXISTS classroom_sessions_student_ended_idx
  ON public.classroom_sessions (student_id, ended_at DESC);

CREATE TABLE IF NOT EXISTS public.classroom_homework (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.classroom_sessions(session_id) ON DELETE CASCADE,
  student_id UUID NOT NULL,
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

CREATE INDEX IF NOT EXISTS classroom_homework_student_pending_idx
  ON public.classroom_homework (student_id, completed_at, created_at DESC);

ALTER TABLE public.classroom_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classroom_homework ENABLE ROW LEVEL SECURITY;

-- The baseline adds teacher/founder policies later. These two are enough for a
-- student to read a finished lesson and keep their own homework answers.
DROP POLICY IF EXISTS "Students read own classroom sessions" ON public.classroom_sessions;
CREATE POLICY "Students read own classroom sessions"
  ON public.classroom_sessions FOR SELECT TO authenticated
  USING (student_id = auth.uid() OR teacher_id = auth.uid() OR host_id = auth.uid());

DROP POLICY IF EXISTS "Students read own classroom homework" ON public.classroom_homework;
CREATE POLICY "Students read own classroom homework"
  ON public.classroom_homework FOR SELECT TO authenticated
  USING (student_id = auth.uid());

DROP POLICY IF EXISTS "Students update own classroom homework" ON public.classroom_homework;
CREATE POLICY "Students update own classroom homework"
  ON public.classroom_homework FOR UPDATE TO authenticated
  USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid());

REVOKE ALL ON public.classroom_sessions FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.classroom_homework FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.classroom_sessions TO authenticated;
GRANT SELECT, UPDATE ON public.classroom_homework TO authenticated;
