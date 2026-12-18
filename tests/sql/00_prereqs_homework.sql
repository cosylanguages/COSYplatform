-- Minimal stand-ins for the tables the homework/recap migrations touch. The columns and the
-- checks match the real migrations, because a trigger that fires on the wrong status is exactly
-- what these checks are for.
CREATE ROLE authenticated;
CREATE ROLE anon;

CREATE SCHEMA IF NOT EXISTS auth;
CREATE TABLE IF NOT EXISTS auth._current (uid uuid);
GRANT USAGE ON SCHEMA auth TO authenticated;
CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = auth
  AS $$ SELECT uid FROM auth._current LIMIT 1 $$;

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY,
  display_name text,
  role text NOT NULL DEFAULT 'student'
);

CREATE TABLE IF NOT EXISTS public.courses (
  id text PRIMARY KEY,
  title text
);

CREATE TABLE IF NOT EXISTS public.enrollments (
  enrollment_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id text REFERENCES public.courses(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.lesson_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  lesson_id text NOT NULL,
  field_key text NOT NULL,
  kind text NOT NULL DEFAULT 'essay' CHECK (kind IN ('essay', 'audio', 'text')),
  text_content text,
  audio_path text,
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('draft', 'submitted', 'reviewed')),
  feedback text,
  reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT NOW(),
  updated_at timestamptz NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, lesson_id, field_key)
);

CREATE TABLE IF NOT EXISTS public.lesson_recaps (
  recap_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  teacher_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  enrollment_id uuid REFERENCES public.enrollments(enrollment_id) ON DELETE CASCADE,
  course_id text REFERENCES public.courses(id) ON DELETE CASCADE,
  classroom_session_id uuid,
  room_id text,
  lesson_id text NOT NULL,
  lesson_title text,
  covered jsonb NOT NULL DEFAULT '[]'::jsonb,
  new_words jsonb NOT NULL DEFAULT '[]'::jsonb,
  corrections jsonb NOT NULL DEFAULT '[]'::jsonb,
  skills jsonb NOT NULL DEFAULT '{}'::jsonb,
  homework_note text,
  next_lesson_id text,
  next_lesson_title text,
  teacher_note text,
  shared_at timestamptz DEFAULT NOW(),
  created_at timestamptz NOT NULL DEFAULT NOW(),
  updated_at timestamptz NOT NULL DEFAULT NOW()
);

-- reviewed_at is deliberately absent: the migration adds it.
CREATE TABLE IF NOT EXISTS public.homework_assignments (
  homework_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  teacher_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  enrollment_id uuid REFERENCES public.enrollments(enrollment_id) ON DELETE CASCADE,
  course_id text REFERENCES public.courses(id) ON DELETE CASCADE,
  lesson_id text,
  recap_id uuid REFERENCES public.lesson_recaps(recap_id) ON DELETE SET NULL,
  submission_id uuid REFERENCES public.lesson_submissions(id) ON DELETE SET NULL,
  title text NOT NULL,
  instructions text,
  skill text CHECK (skill IN ('speaking', 'listening', 'reading', 'writing', 'vocabulary', 'grammar')),
  due_at timestamptz,
  status text NOT NULL DEFAULT 'assigned'
    CHECK (status IN ('assigned', 'submitted', 'reviewed', 'done', 'cancelled')),
  student_note text,
  feedback text,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT NOW(),
  updated_at timestamptz NOT NULL DEFAULT NOW()
);

-- A grader has to be able to read the submission it is marking.
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, UPDATE ON public.lesson_submissions TO authenticated;
GRANT SELECT ON public.homework_assignments TO authenticated;
