-- Migration: 20261201000000_workspace_tables.sql
-- Description: Workspace tables the platform already reads and writes, plus the
--              profile/teacher/student policies they need.
--
-- Why this migration exists
-- -------------------------
-- The teacher, student, founder and profile pages have been reading
-- public.teacher_students, public.lesson_progress, public.lesson_submissions and
-- public.lesson_authors for a long time, but no migration in this repository
-- created them. They existed only in the hosted project. A fresh environment
-- therefore could not run the teacher roster, the progress tables, the audio /
-- essay review flow, or the founder author-grant control.
--
-- This migration is additive and idempotent. It also makes two smaller gaps
-- explicit:
--   * public.profiles.hosted_sessions / enrolled_sessions were only in
--     supabase/legacy-source/0002, never in supabase/migrations.
--   * the auth.users -> public.profiles onboarding trigger was only in
--     supabase/legacy-source/0005, never in supabase/migrations.
--
-- It deliberately does not touch the legacy lesson_content /
-- student_lesson_content fallback tables; those need their own migration and a
-- decision about their RLS model.
--
-- Access model
-- ------------
-- public.access_grants remains the authoritative entitlement table for the
-- canonical lesson tables. public.teacher_students is the teacher <-> student
-- relationship. The UI's profiles.language_access / course_level fields are
-- still honoured by the legacy content fallback, but they do not grant access
-- to canonical lessons.
--
-- All policies are written for the authenticated role. Anonymous callers get
-- no access to any workspace table. Founders retain full access through
-- public.is_founder().

-- ---------------------------------------------------------------------------
-- 1. Profiles: session assignment columns, onboarding, and safe self-service
-- ---------------------------------------------------------------------------

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS hosted_sessions TEXT[] DEFAULT '{}';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS enrolled_sessions TEXT[] DEFAULT '{}';

UPDATE public.profiles SET hosted_sessions = '{}' WHERE hosted_sessions IS NULL;
UPDATE public.profiles SET enrolled_sessions = '{}' WHERE enrolled_sessions IS NULL;

-- A new auth user gets a student profile. This is the same trigger that has
-- been running in the hosted project since legacy migration 0005.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, role, language_access, course_level)
  VALUES (NEW.id, 'student', '{}', NULL)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Backfill auth users that predate the trigger.
INSERT INTO public.profiles (id, role, language_access, course_level)
SELECT id, 'student', '{}', NULL
FROM auth.users
ON CONFLICT (id) DO NOTHING;

-- Users may edit their own display name and UI language. Role, access, level
-- and session assignments stay founder-only; a trigger enforces that because
-- RLS cannot restrict columns.
CREATE OR REPLACE FUNCTION public.protect_profile_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR public.is_founder() THEN
    NEW.updated_at := NOW();
    RETURN NEW;
  END IF;

  IF NEW.role IS DISTINCT FROM OLD.role
     OR NEW.language_access IS DISTINCT FROM OLD.language_access
     OR NEW.course_level IS DISTINCT FROM OLD.course_level
     OR NEW.hosted_sessions IS DISTINCT FROM OLD.hosted_sessions
     OR NEW.enrolled_sessions IS DISTINCT FROM OLD.enrolled_sessions
  THEN
    RAISE EXCEPTION 'Only founders may change role, access, level, or session assignments';
  END IF;

  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_profile_columns ON public.profiles;
CREATE TRIGGER protect_profile_columns
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_columns();

-- ---------------------------------------------------------------------------
-- 2. Teacher <-> student links
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.teacher_students (
  teacher_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'ended')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (teacher_id, student_id),
  CHECK (teacher_id <> student_id)
);

ALTER TABLE public.teacher_students ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active';
ALTER TABLE public.teacher_students ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.teacher_students ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

UPDATE public.teacher_students SET status = 'active' WHERE status IS NULL;
UPDATE public.teacher_students SET created_at = NOW() WHERE created_at IS NULL;
UPDATE public.teacher_students SET updated_at = NOW() WHERE updated_at IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS teacher_students_teacher_student_uidx
  ON public.teacher_students (teacher_id, student_id);
CREATE INDEX IF NOT EXISTS teacher_students_student_idx
  ON public.teacher_students (student_id);

-- SECURITY DEFINER so a policy can ask "does this teacher teach this student?"
-- without recursing through teacher_students RLS.
CREATE OR REPLACE FUNCTION public.teaches_student(p_student_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.teacher_students
    WHERE teacher_id = auth.uid()
      AND student_id = p_student_id
      AND status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_my_teacher(p_teacher_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.teacher_students
    WHERE student_id = auth.uid()
      AND teacher_id = p_teacher_id
      AND status = 'active'
  );
$$;

ALTER TABLE public.teacher_students ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Teachers read own student links" ON public.teacher_students;
CREATE POLICY "Teachers read own student links"
  ON public.teacher_students FOR SELECT TO authenticated
  USING (teacher_id = auth.uid());

DROP POLICY IF EXISTS "Students read own teacher links" ON public.teacher_students;
CREATE POLICY "Students read own teacher links"
  ON public.teacher_students FOR SELECT TO authenticated
  USING (student_id = auth.uid());

DROP POLICY IF EXISTS "Founder full access on teacher_students" ON public.teacher_students;
CREATE POLICY "Founder full access on teacher_students"
  ON public.teacher_students FOR ALL TO authenticated
  USING (public.is_founder())
  WITH CHECK (public.is_founder());

-- ---------------------------------------------------------------------------
-- 3. Lesson author grants
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.lesson_authors (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  granted_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.lesson_authors ADD COLUMN IF NOT EXISTS granted_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL;
ALTER TABLE public.lesson_authors ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
UPDATE public.lesson_authors SET created_at = NOW() WHERE created_at IS NULL;

ALTER TABLE public.lesson_authors ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authors read own author grant" ON public.lesson_authors;
CREATE POLICY "Authors read own author grant"
  ON public.lesson_authors FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Founder full access on lesson_authors" ON public.lesson_authors;
CREATE POLICY "Founder full access on lesson_authors"
  ON public.lesson_authors FOR ALL TO authenticated
  USING (public.is_founder())
  WITH CHECK (public.is_founder());

-- Before this table existed in the migration chain, can_author_lessons() treated
-- every teacher as an author. If no grant has ever been recorded, preserve that
-- behaviour for the existing teachers; the founder can then revoke individually.
-- If grants already exist, do nothing: the table is already the source of truth.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.lesson_authors) THEN
    INSERT INTO public.lesson_authors (user_id, granted_by)
    SELECT p.id, NULL
    FROM public.profiles p
    WHERE p.role = 'teacher'
    ON CONFLICT (user_id) DO NOTHING;
  END IF;
END;
$$;

-- Restore the author check the Studio UI and the founder grant control already
-- assume: founder, or a teacher explicitly listed in lesson_authors. The
-- earlier clean-install workaround allowed every teacher because the table was
-- missing from the migration chain; it is no longer missing.
CREATE OR REPLACE FUNCTION public.can_author_lessons_for_user(p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_founder(p_user_id)
      OR (
        public.is_teacher(p_user_id)
        AND EXISTS (
          SELECT 1
          FROM public.lesson_authors
          WHERE user_id = p_user_id
        )
      );
$$;

-- Existing teacher language assignments live in profiles.language_access. Mirror
-- them into the canonical teacher_languages table so the lesson RLS policies can
-- see them without requiring the founder to re-save every teacher. '*' cannot be
-- represented in teacher_languages; the founder assigns explicit languages.
INSERT INTO public.teacher_languages (user_id, language)
SELECT DISTINCT p.id,
       CASE lower(btrim(t.lang))
         WHEN 'english' THEN 'en'
         WHEN 'french' THEN 'fr'
         WHEN 'italian' THEN 'it'
         WHEN 'russian' THEN 'ru'
         WHEN 'greek' THEN 'el'
         WHEN 'spanish' THEN 'es'
         WHEN 'german' THEN 'de'
         WHEN 'portuguese' THEN 'pt'
         ELSE lower(btrim(t.lang))
       END
FROM public.profiles p
CROSS JOIN LATERAL unnest(COALESCE(p.language_access, '{}'::text[])) AS t(lang)
WHERE p.role = 'teacher'
  AND t.lang IS NOT NULL
  AND btrim(t.lang) <> ''
  AND btrim(t.lang) <> '*'
ON CONFLICT (user_id, language) DO NOTHING;

-- ---------------------------------------------------------------------------
-- 4. Profile read policies for linked teachers and students
-- ---------------------------------------------------------------------------

DROP POLICY IF EXISTS "Teachers read linked student profiles" ON public.profiles;
CREATE POLICY "Teachers read linked student profiles"
  ON public.profiles FOR SELECT TO authenticated
  USING (public.teaches_student(id));

DROP POLICY IF EXISTS "Students read linked teacher profiles" ON public.profiles;
CREATE POLICY "Students read linked teacher profiles"
  ON public.profiles FOR SELECT TO authenticated
  USING (public.is_my_teacher(id));

DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
CREATE POLICY "Users update own profile"
  ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- ---------------------------------------------------------------------------
-- 5. Lesson progress
-- ---------------------------------------------------------------------------
-- The client reads this as a table of aggregates. It used to be an undocumented
-- view (or a manually created table) in the hosted project. If it is a view, it
-- holds no data and can safely be replaced with a table; the backfill below
-- rebuilds every aggregate from public.lesson_answers.

DO $$
DECLARE
  v_kind "char";
BEGIN
  SELECT c.relkind
    INTO v_kind
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relname = 'lesson_progress';

  IF v_kind = 'v' THEN
    EXECUTE 'DROP VIEW public.lesson_progress';
    v_kind := NULL;
  END IF;

  IF v_kind IS NULL THEN
    EXECUTE $ddl$
      CREATE TABLE public.lesson_progress (
        student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
        lesson_id TEXT NOT NULL,
        answered BIGINT NOT NULL DEFAULT 0,
        correct BIGINT NOT NULL DEFAULT 0,
        incorrect BIGINT NOT NULL DEFAULT 0,
        last_activity TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        PRIMARY KEY (student_id, lesson_id)
      )
    $ddl$;
  ELSIF v_kind <> 'r' THEN
    RAISE EXCEPTION 'public.lesson_progress exists but is not a table or view (relkind=%)', v_kind;
  END IF;
END;
$$;

ALTER TABLE public.lesson_progress ADD COLUMN IF NOT EXISTS student_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE;
ALTER TABLE public.lesson_progress ADD COLUMN IF NOT EXISTS lesson_id TEXT;
ALTER TABLE public.lesson_progress ADD COLUMN IF NOT EXISTS answered BIGINT DEFAULT 0;
ALTER TABLE public.lesson_progress ADD COLUMN IF NOT EXISTS correct BIGINT DEFAULT 0;
ALTER TABLE public.lesson_progress ADD COLUMN IF NOT EXISTS incorrect BIGINT DEFAULT 0;
ALTER TABLE public.lesson_progress ADD COLUMN IF NOT EXISTS last_activity TIMESTAMPTZ DEFAULT NOW();

UPDATE public.lesson_progress
SET answered = COALESCE(answered, 0),
    correct = COALESCE(correct, 0),
    incorrect = COALESCE(incorrect, 0),
    last_activity = COALESCE(last_activity, NOW());

-- Aggregates are derived data; keep one row per student/lesson before adding
-- the unique index. User-authored submissions are never deduplicated this way.
DELETE FROM public.lesson_progress a
USING public.lesson_progress b
WHERE a.ctid < b.ctid
  AND a.student_id = b.student_id
  AND a.lesson_id = b.lesson_id;

CREATE UNIQUE INDEX IF NOT EXISTS lesson_progress_student_lesson_uidx
  ON public.lesson_progress (student_id, lesson_id);
CREATE INDEX IF NOT EXISTS lesson_progress_lesson_idx
  ON public.lesson_progress (lesson_id);

INSERT INTO public.lesson_progress (student_id, lesson_id, answered, correct, incorrect, last_activity)
SELECT la.student_id,
       la.lesson_id,
       COUNT(*),
       COUNT(*) FILTER (WHERE la.is_correct),
       COUNT(*) FILTER (WHERE la.is_correct IS FALSE),
       MAX(la.updated_at)
FROM public.lesson_answers la
JOIN public.profiles p ON p.id = la.student_id
GROUP BY la.student_id, la.lesson_id
ON CONFLICT (student_id, lesson_id) DO UPDATE
  SET answered = EXCLUDED.answered,
      correct = EXCLUDED.correct,
      incorrect = EXCLUDED.incorrect,
      last_activity = EXCLUDED.last_activity;

CREATE OR REPLACE FUNCTION public.sync_lesson_progress()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_student UUID;
  v_lesson TEXT;
  v_answered BIGINT;
  v_correct BIGINT;
  v_incorrect BIGINT;
  v_last TIMESTAMPTZ;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_student := OLD.student_id;
    v_lesson := OLD.lesson_id;
  ELSE
    v_student := NEW.student_id;
    v_lesson := NEW.lesson_id;
  END IF;

  SELECT COUNT(*),
         COUNT(*) FILTER (WHERE is_correct),
         COUNT(*) FILTER (WHERE is_correct IS FALSE),
         MAX(updated_at)
    INTO v_answered, v_correct, v_incorrect, v_last
  FROM public.lesson_answers
  WHERE student_id = v_student AND lesson_id = v_lesson;

  IF v_answered = 0 THEN
    DELETE FROM public.lesson_progress
    WHERE student_id = v_student AND lesson_id = v_lesson;
  ELSE
    INSERT INTO public.lesson_progress (student_id, lesson_id, answered, correct, incorrect, last_activity)
    VALUES (v_student, v_lesson, v_answered, v_correct, v_incorrect, COALESCE(v_last, NOW()))
    ON CONFLICT (student_id, lesson_id) DO UPDATE
      SET answered = EXCLUDED.answered,
          correct = EXCLUDED.correct,
          incorrect = EXCLUDED.incorrect,
          last_activity = EXCLUDED.last_activity;
  END IF;

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS lesson_answers_sync_progress ON public.lesson_answers;
CREATE TRIGGER lesson_answers_sync_progress
  AFTER INSERT OR UPDATE OR DELETE ON public.lesson_answers
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_lesson_progress();

ALTER TABLE public.lesson_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students read own lesson progress" ON public.lesson_progress;
CREATE POLICY "Students read own lesson progress"
  ON public.lesson_progress FOR SELECT TO authenticated
  USING (student_id = auth.uid());

DROP POLICY IF EXISTS "Teachers read linked student progress" ON public.lesson_progress;
CREATE POLICY "Teachers read linked student progress"
  ON public.lesson_progress FOR SELECT TO authenticated
  USING (public.teaches_student(student_id));

DROP POLICY IF EXISTS "Founder full access on lesson_progress" ON public.lesson_progress;
CREATE POLICY "Founder full access on lesson_progress"
  ON public.lesson_progress FOR ALL TO authenticated
  USING (public.is_founder())
  WITH CHECK (public.is_founder());

-- Progress is written only by the trigger above.
REVOKE ALL ON public.lesson_progress FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.lesson_progress TO authenticated;

-- ---------------------------------------------------------------------------
-- 6. Lesson submissions (essays and audio)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.lesson_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  lesson_id TEXT NOT NULL,
  field_key TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'essay' CHECK (kind IN ('essay', 'audio', 'text')),
  text_content TEXT,
  audio_path TEXT,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('draft', 'submitted', 'reviewed')),
  feedback TEXT,
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, lesson_id, field_key)
);

ALTER TABLE public.lesson_submissions ADD COLUMN IF NOT EXISTS kind TEXT DEFAULT 'essay';
ALTER TABLE public.lesson_submissions ADD COLUMN IF NOT EXISTS text_content TEXT;
ALTER TABLE public.lesson_submissions ADD COLUMN IF NOT EXISTS audio_path TEXT;
ALTER TABLE public.lesson_submissions ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'submitted';
ALTER TABLE public.lesson_submissions ADD COLUMN IF NOT EXISTS feedback TEXT;
ALTER TABLE public.lesson_submissions ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL;
ALTER TABLE public.lesson_submissions ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;
ALTER TABLE public.lesson_submissions ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.lesson_submissions ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

UPDATE public.lesson_submissions SET kind = 'essay' WHERE kind IS NULL;
UPDATE public.lesson_submissions SET status = 'submitted' WHERE status IS NULL;
UPDATE public.lesson_submissions SET created_at = NOW() WHERE created_at IS NULL;
UPDATE public.lesson_submissions SET updated_at = NOW() WHERE updated_at IS NULL;

-- The client's upsert uses this conflict target. If duplicates already exist the
-- index creation fails loudly; user-authored submissions are never deleted here.
CREATE UNIQUE INDEX IF NOT EXISTS lesson_submissions_student_lesson_field_uidx
  ON public.lesson_submissions (student_id, lesson_id, field_key);
CREATE INDEX IF NOT EXISTS lesson_submissions_lesson_idx
  ON public.lesson_submissions (lesson_id);
CREATE INDEX IF NOT EXISTS lesson_submissions_status_idx
  ON public.lesson_submissions (status);

CREATE OR REPLACE FUNCTION public.protect_submission_review()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR public.is_founder() THEN
    NEW.updated_at := NOW();
    RETURN NEW;
  END IF;

  IF public.teaches_student(OLD.student_id) THEN
    IF NEW.student_id IS DISTINCT FROM OLD.student_id
       OR NEW.lesson_id IS DISTINCT FROM OLD.lesson_id
       OR NEW.field_key IS DISTINCT FROM OLD.field_key
       OR NEW.kind IS DISTINCT FROM OLD.kind
       OR NEW.text_content IS DISTINCT FROM OLD.text_content
       OR NEW.audio_path IS DISTINCT FROM OLD.audio_path
       OR NEW.created_at IS DISTINCT FROM OLD.created_at
    THEN
      RAISE EXCEPTION 'Teachers may only change feedback and review status';
    END IF;
    NEW.updated_at := NOW();
    RETURN NEW;
  END IF;

  IF OLD.student_id = auth.uid() THEN
    IF NEW.student_id IS DISTINCT FROM OLD.student_id
       OR NEW.lesson_id IS DISTINCT FROM OLD.lesson_id
       OR NEW.field_key IS DISTINCT FROM OLD.field_key
       OR NEW.kind IS DISTINCT FROM OLD.kind
       OR NEW.feedback IS DISTINCT FROM OLD.feedback
       OR NEW.reviewed_by IS DISTINCT FROM OLD.reviewed_by
       OR NEW.reviewed_at IS DISTINCT FROM OLD.reviewed_at
    THEN
      RAISE EXCEPTION 'Students may not change identity or review fields';
    END IF;

    -- A student edit is a resubmission: clear the previous review and mark the
    -- row submitted again. The UI already writes status='submitted'.
    NEW.status := 'submitted';
    NEW.feedback := NULL;
    NEW.reviewed_by := NULL;
    NEW.reviewed_at := NULL;
    NEW.updated_at := NOW();
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'Not allowed to update this submission';
END;
$$;

DROP TRIGGER IF EXISTS protect_submission_review ON public.lesson_submissions;
CREATE TRIGGER protect_submission_review
  BEFORE UPDATE ON public.lesson_submissions
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_submission_review();

ALTER TABLE public.lesson_submissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students read own submissions" ON public.lesson_submissions;
CREATE POLICY "Students read own submissions"
  ON public.lesson_submissions FOR SELECT TO authenticated
  USING (student_id = auth.uid());

DROP POLICY IF EXISTS "Students insert own submissions" ON public.lesson_submissions;
CREATE POLICY "Students insert own submissions"
  ON public.lesson_submissions FOR INSERT TO authenticated
  WITH CHECK (
    student_id = auth.uid()
    AND status = 'submitted'
    AND feedback IS NULL
    AND reviewed_by IS NULL
    AND reviewed_at IS NULL
  );

DROP POLICY IF EXISTS "Students update own submissions" ON public.lesson_submissions;
CREATE POLICY "Students update own submissions"
  ON public.lesson_submissions FOR UPDATE TO authenticated
  USING (student_id = auth.uid())
  WITH CHECK (
    student_id = auth.uid()
    AND status = 'submitted'
    AND feedback IS NULL
    AND reviewed_by IS NULL
    AND reviewed_at IS NULL
  );

DROP POLICY IF EXISTS "Teachers read linked student submissions" ON public.lesson_submissions;
CREATE POLICY "Teachers read linked student submissions"
  ON public.lesson_submissions FOR SELECT TO authenticated
  USING (public.teaches_student(student_id));

DROP POLICY IF EXISTS "Teachers update linked student submissions" ON public.lesson_submissions;
CREATE POLICY "Teachers update linked student submissions"
  ON public.lesson_submissions FOR UPDATE TO authenticated
  USING (public.teaches_student(student_id))
  WITH CHECK (public.teaches_student(student_id));

DROP POLICY IF EXISTS "Founder full access on lesson_submissions" ON public.lesson_submissions;
CREATE POLICY "Founder full access on lesson_submissions"
  ON public.lesson_submissions FOR ALL TO authenticated
  USING (public.is_founder())
  WITH CHECK (public.is_founder());

REVOKE ALL ON public.lesson_submissions FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lesson_submissions TO authenticated;

-- ---------------------------------------------------------------------------
-- 7. Shared lesson notes (classroom)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.lesson_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_key TEXT NOT NULL,
  lesson_id TEXT NOT NULL,
  content TEXT DEFAULT '',
  version INTEGER NOT NULL DEFAULT 0,
  participants UUID[] NOT NULL DEFAULT '{}',
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT lesson_notes_room_lesson_key UNIQUE (room_key, lesson_id)
);

ALTER TABLE public.lesson_notes ADD COLUMN IF NOT EXISTS version INTEGER DEFAULT 0;
ALTER TABLE public.lesson_notes ADD COLUMN IF NOT EXISTS participants UUID[] DEFAULT '{}';
ALTER TABLE public.lesson_notes ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.lesson_notes ADD COLUMN IF NOT EXISTS updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.lesson_notes ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

UPDATE public.lesson_notes SET version = 0 WHERE version IS NULL;
UPDATE public.lesson_notes SET participants = '{}' WHERE participants IS NULL;
UPDATE public.lesson_notes SET updated_at = NOW() WHERE updated_at IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS lesson_notes_room_lesson_uidx
  ON public.lesson_notes (room_key, lesson_id);

DROP FUNCTION IF EXISTS public.join_lesson_note(TEXT, TEXT);
DROP FUNCTION IF EXISTS public.save_lesson_note(TEXT, TEXT, TEXT, INTEGER);
DROP FUNCTION IF EXISTS public.save_lesson_note(TEXT, TEXT, TEXT);

CREATE OR REPLACE FUNCTION public.join_lesson_note(p_room_key TEXT, p_lesson_id TEXT)
RETURNS SETOF public.lesson_notes
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_note public.lesson_notes;
  v_uid UUID := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF p_room_key IS NULL OR p_lesson_id IS NULL
     OR length(p_room_key) > 128 OR length(p_lesson_id) > 256 THEN
    RAISE EXCEPTION 'Invalid lesson note key';
  END IF;

  INSERT INTO public.lesson_notes (room_key, lesson_id, content, version, participants, created_by, updated_by)
  VALUES (p_room_key, p_lesson_id, '', 0, ARRAY[v_uid], v_uid, v_uid)
  ON CONFLICT (room_key, lesson_id) DO UPDATE
    SET participants = CASE
          WHEN NOT (v_uid = ANY(COALESCE(lesson_notes.participants, '{}'::uuid[])))
            THEN array_append(COALESCE(lesson_notes.participants, '{}'::uuid[]), v_uid)
          ELSE COALESCE(lesson_notes.participants, '{}'::uuid[])
        END,
        updated_at = NOW()
  RETURNING * INTO v_note;

  RETURN NEXT v_note;
END;
$$;

-- The client calls the four-argument form. The older three-argument overload
-- was dropped above so a stale call cannot bypass the expected-version check.
CREATE OR REPLACE FUNCTION public.save_lesson_note(
  p_room_key TEXT,
  p_lesson_id TEXT,
  p_content TEXT,
  p_expected_version INTEGER DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_note public.lesson_notes;
  v_uid UUID := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT * INTO v_note
  FROM public.lesson_notes
  WHERE room_key = p_room_key AND lesson_id = p_lesson_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Lesson note not found';
  END IF;

  IF NOT (v_uid = ANY(COALESCE(v_note.participants, '{}'::uuid[]))) AND NOT public.is_founder() THEN
    RAISE EXCEPTION 'Not a participant in this lesson note';
  END IF;

  IF p_expected_version IS NOT NULL AND COALESCE(v_note.version, 0) <> p_expected_version THEN
    RETURN jsonb_build_object(
      'ok', false,
      'conflict', true,
      'current_content', v_note.content,
      'current_version', COALESCE(v_note.version, 0)
    );
  END IF;

  UPDATE public.lesson_notes
  SET content = COALESCE(p_content, ''),
      version = COALESCE(v_note.version, 0) + 1,
      updated_by = v_uid,
      updated_at = NOW()
  WHERE id = v_note.id
  RETURNING * INTO v_note;

  RETURN jsonb_build_object(
    'ok', true,
    'version', v_note.version,
    'updated_at', v_note.updated_at
  );
END;
$$;

ALTER TABLE public.lesson_notes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Participants and founders can read lesson notes" ON public.lesson_notes;
CREATE POLICY "Participants and founders can read lesson notes"
  ON public.lesson_notes FOR SELECT TO authenticated
  USING (auth.uid() = ANY(participants) OR public.is_founder());

DROP POLICY IF EXISTS "Participants can update lesson notes" ON public.lesson_notes;
CREATE POLICY "Participants can update lesson notes"
  ON public.lesson_notes FOR UPDATE TO authenticated
  USING (auth.uid() = ANY(participants))
  WITH CHECK (auth.uid() = ANY(participants));

DROP POLICY IF EXISTS "Authenticated users can insert lesson notes if in participants" ON public.lesson_notes;
CREATE POLICY "Authenticated users can insert lesson notes if in participants"
  ON public.lesson_notes FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = ANY(participants));

DROP POLICY IF EXISTS "Founder full access on lesson_notes" ON public.lesson_notes;
CREATE POLICY "Founder full access on lesson_notes"
  ON public.lesson_notes FOR ALL TO authenticated
  USING (public.is_founder())
  WITH CHECK (public.is_founder());

REVOKE ALL ON public.lesson_notes FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.lesson_notes TO authenticated;

-- ---------------------------------------------------------------------------
-- 8. CMS page overrides
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.cms_page_overrides (
  page_path TEXT PRIMARY KEY,
  overrides JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE OR REPLACE FUNCTION public.touch_cms_override()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := NOW();
  NEW.updated_by := COALESCE(auth.uid(), NEW.updated_by);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS cms_page_overrides_touch ON public.cms_page_overrides;
CREATE TRIGGER cms_page_overrides_touch
  BEFORE INSERT OR UPDATE ON public.cms_page_overrides
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_cms_override();

ALTER TABLE public.cms_page_overrides ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read page overrides" ON public.cms_page_overrides;
CREATE POLICY "Public read page overrides"
  ON public.cms_page_overrides FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Founders can manage page overrides" ON public.cms_page_overrides;
DROP POLICY IF EXISTS "Founders manage page overrides" ON public.cms_page_overrides;
CREATE POLICY "Founders manage page overrides"
  ON public.cms_page_overrides FOR ALL TO authenticated
  USING (public.is_founder())
  WITH CHECK (public.is_founder());

REVOKE ALL ON public.cms_page_overrides FROM PUBLIC, anon;
GRANT SELECT ON public.cms_page_overrides TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.cms_page_overrides TO authenticated;

-- ---------------------------------------------------------------------------
-- 9. COSYevents session content
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.session_content (
  session_id TEXT PRIMARY KEY,
  full_notes TEXT,
  recording_url TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION public.touch_session_content()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS session_content_touch ON public.session_content;
CREATE TRIGGER session_content_touch
  BEFORE INSERT OR UPDATE ON public.session_content
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_session_content();

ALTER TABLE public.session_content ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Founder and hosts can view all session content" ON public.session_content;
DROP POLICY IF EXISTS "Founder and teachers can view all session content" ON public.session_content;
DROP POLICY IF EXISTS "Founders can view all session content" ON public.session_content;
DROP POLICY IF EXISTS "Hosts can view their own hosted sessions" ON public.session_content;
DROP POLICY IF EXISTS "Teachers can view their own hosted sessions" ON public.session_content;
DROP POLICY IF EXISTS "Students view paid or enrolled sessions" ON public.session_content;
DROP POLICY IF EXISTS "Students can view their enrolled sessions" ON public.session_content;
DROP POLICY IF EXISTS "Founder and hosts can insert and update session content" ON public.session_content;
DROP POLICY IF EXISTS "Founder and teachers can insert and update session content" ON public.session_content;
DROP POLICY IF EXISTS "Founders and hosts can insert and update their own session content" ON public.session_content;
DROP POLICY IF EXISTS "Founders and teachers can insert and update their own session content" ON public.session_content;

DROP POLICY IF EXISTS "Founders read all session content" ON public.session_content;
CREATE POLICY "Founders read all session content"
  ON public.session_content FOR SELECT TO authenticated
  USING (public.is_founder());

DROP POLICY IF EXISTS "Teachers read hosted session content" ON public.session_content;
CREATE POLICY "Teachers read hosted session content"
  ON public.session_content FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role = 'teacher'
        AND session_content.session_id = ANY(COALESCE(p.hosted_sessions, '{}'))
    )
  );

DROP POLICY IF EXISTS "Students read enrolled session content" ON public.session_content;
CREATE POLICY "Students read enrolled session content"
  ON public.session_content FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role = 'student'
        AND session_content.session_id = ANY(COALESCE(p.enrolled_sessions, '{}'))
    )
  );

DROP POLICY IF EXISTS "Founders manage session content" ON public.session_content;
CREATE POLICY "Founders manage session content"
  ON public.session_content FOR ALL TO authenticated
  USING (public.is_founder())
  WITH CHECK (public.is_founder());

DROP POLICY IF EXISTS "Teachers insert hosted session content" ON public.session_content;
CREATE POLICY "Teachers insert hosted session content"
  ON public.session_content FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role = 'teacher'
        AND session_content.session_id = ANY(COALESCE(p.hosted_sessions, '{}'))
    )
  );

DROP POLICY IF EXISTS "Teachers update hosted session content" ON public.session_content;
CREATE POLICY "Teachers update hosted session content"
  ON public.session_content FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role = 'teacher'
        AND session_content.session_id = ANY(COALESCE(p.hosted_sessions, '{}'))
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role = 'teacher'
        AND session_content.session_id = ANY(COALESCE(p.hosted_sessions, '{}'))
    )
  );

DROP POLICY IF EXISTS "Teachers delete hosted session content" ON public.session_content;
CREATE POLICY "Teachers delete hosted session content"
  ON public.session_content FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role = 'teacher'
        AND session_content.session_id = ANY(COALESCE(p.hosted_sessions, '{}'))
    )
  );

REVOKE ALL ON public.session_content FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.session_content TO authenticated;

-- ---------------------------------------------------------------------------
-- 10. Student audio submissions bucket
-- ---------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'submissions', 'submissions', false, 26214400,
  ARRAY['audio/webm', 'audio/ogg', 'audio/mpeg', 'audio/mp4',
        'audio/wav', 'audio/x-wav', 'audio/x-m4a', 'audio/aac']
)
ON CONFLICT (id) DO UPDATE
  SET public = false,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE OR REPLACE FUNCTION public.can_read_student_submission(p_path TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, storage
AS $$
DECLARE
  v_owner UUID;
BEGIN
  BEGIN
    v_owner := ((storage.foldername(p_path))[1])::UUID;
  EXCEPTION WHEN others THEN
    RETURN false;
  END;

  RETURN v_owner = auth.uid()
      OR public.teaches_student(v_owner)
      OR public.is_founder();
END;
$$;

DROP POLICY IF EXISTS "Students upload their own submissions" ON storage.objects;
CREATE POLICY "Students upload their own submissions"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'submissions'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Read student submissions you are entitled to" ON storage.objects;
CREATE POLICY "Read student submissions you are entitled to"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'submissions'
    AND public.can_read_student_submission(name)
  );

DROP POLICY IF EXISTS "Students replace their own submissions" ON storage.objects;
CREATE POLICY "Students replace their own submissions"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'submissions'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'submissions'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Students delete their own submissions" ON storage.objects;
CREATE POLICY "Students delete their own submissions"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'submissions'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Founders delete submissions" ON storage.objects;
CREATE POLICY "Founders delete submissions"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'submissions' AND public.is_founder());

-- ---------------------------------------------------------------------------
-- 11. Function and table privileges
-- ---------------------------------------------------------------------------

REVOKE ALL ON FUNCTION public.teaches_student(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.teaches_student(UUID) TO authenticated;

REVOKE ALL ON FUNCTION public.is_my_teacher(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_my_teacher(UUID) TO authenticated;

REVOKE ALL ON FUNCTION public.can_read_student_submission(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_read_student_submission(TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.join_lesson_note(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.join_lesson_note(TEXT, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.save_lesson_note(TEXT, TEXT, TEXT, INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_lesson_note(TEXT, TEXT, TEXT, INTEGER) TO authenticated;

REVOKE ALL ON public.teacher_students FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.teacher_students TO authenticated;

-- The founder portal mirrors a teacher's profile language_access into this
-- canonical table, so the founder needs write grants as well as the RLS policy.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.teacher_languages TO authenticated;

REVOKE ALL ON public.lesson_authors FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lesson_authors TO authenticated;

-- Profiles are private. Authenticated users may read their own row (and linked
-- counterparts) and update safe columns; the trigger above enforces the column
-- boundary. Anonymous callers get nothing.
REVOKE ALL ON public.profiles FROM PUBLIC, anon;
REVOKE INSERT, DELETE ON public.profiles FROM authenticated;
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
