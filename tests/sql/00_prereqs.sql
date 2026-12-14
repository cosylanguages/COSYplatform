-- Minimal stand-ins for the parts of the real project these migrations depend on.
CREATE ROLE authenticated;
CREATE ROLE anon;

CREATE SCHEMA IF NOT EXISTS auth;
CREATE TABLE IF NOT EXISTS auth._current (uid uuid);
-- Supabase's auth.uid() reads a claim; here it reads one row, as its owner, so a signed-in role
-- can call it without being able to touch the table behind it.
CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = auth
  AS $$ SELECT uid FROM auth._current LIMIT 1 $$;

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY,
  display_name text,
  role text NOT NULL DEFAULT 'student'
);

CREATE OR REPLACE FUNCTION public.current_role() RETURNS text LANGUAGE sql STABLE AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid()
$$;
CREATE OR REPLACE FUNCTION public.is_founder() RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT COALESCE((SELECT role = 'founder' FROM public.profiles WHERE id = auth.uid()), false)
$$;
CREATE OR REPLACE FUNCTION public.is_teacher() RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT COALESCE((SELECT role = 'teacher' FROM public.profiles WHERE id = auth.uid()), false)
$$;
CREATE TABLE IF NOT EXISTS public.teacher_students (
  teacher_id uuid,
  student_id uuid
);
CREATE OR REPLACE FUNCTION public.teaches_student(p_student uuid) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT EXISTS (SELECT 1 FROM public.teacher_students WHERE teacher_id = auth.uid() AND student_id = p_student)
$$;

CREATE TABLE IF NOT EXISTS public.teaching_sessions (
  teaching_session_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  student_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  course_id text,
  lesson_id text,
  lesson_title text,
  starts_at timestamptz NOT NULL,
  duration_minutes int NOT NULL DEFAULT 60,
  status text NOT NULL DEFAULT 'scheduled',
  notes text,
  created_at timestamptz NOT NULL DEFAULT NOW(),
  updated_at timestamptz NOT NULL DEFAULT NOW()
);
