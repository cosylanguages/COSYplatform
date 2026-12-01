-- Legacy lesson-content compatibility tables.
--
-- The canonical lesson path is public.lessons / public.lesson_student_content,
-- gated by public.access_grants. The older path still used by
-- shared/js/lesson-resolver.js for `lessons/...` ids and by
-- scripts/publish_to_supabase.js reads these two tables:
--
--   public.lesson_content          - full XML, teacher/founder only
--   public.student_lesson_content  - sanitised body, students included
--
-- They existed in supabase/legacy-source/0001 and 0006 but never in the
-- timestamped migration chain, so a clean install could not run the legacy
-- fallback. This migration makes the compatibility path complete without
-- changing the canonical access model.
--
-- Writes stay with the service role (the publisher); authenticated users only
-- read. The policies deliberately use profiles.language_access / course_level,
-- the same fields the legacy resolver already reads. They do not grant access
-- to canonical lessons; access_grants remains authoritative there.

CREATE TABLE IF NOT EXISTS public.lesson_content (
  lesson_id TEXT PRIMARY KEY,
  level TEXT,
  language TEXT,
  xml_content TEXT NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.student_lesson_content (
  lesson_id TEXT PRIMARY KEY,
  level TEXT,
  language TEXT,
  content TEXT NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.lesson_content ADD COLUMN IF NOT EXISTS lesson_id TEXT;
ALTER TABLE public.lesson_content ADD COLUMN IF NOT EXISTS level TEXT;
ALTER TABLE public.lesson_content ADD COLUMN IF NOT EXISTS language TEXT;
ALTER TABLE public.lesson_content ADD COLUMN IF NOT EXISTS xml_content TEXT;
ALTER TABLE public.lesson_content ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

ALTER TABLE public.student_lesson_content ADD COLUMN IF NOT EXISTS lesson_id TEXT;
ALTER TABLE public.student_lesson_content ADD COLUMN IF NOT EXISTS level TEXT;
ALTER TABLE public.student_lesson_content ADD COLUMN IF NOT EXISTS language TEXT;
ALTER TABLE public.student_lesson_content ADD COLUMN IF NOT EXISTS content TEXT;
ALTER TABLE public.student_lesson_content ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE UNIQUE INDEX IF NOT EXISTS lesson_content_lesson_id_uidx
  ON public.lesson_content (lesson_id);
CREATE UNIQUE INDEX IF NOT EXISTS student_lesson_content_lesson_id_uidx
  ON public.student_lesson_content (lesson_id);

ALTER TABLE public.lesson_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_lesson_content ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Teachers and founders read entitled lesson content" ON public.lesson_content;
CREATE POLICY "Teachers and founders read entitled lesson content"
  ON public.lesson_content FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role = 'founder'
    )
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role = 'teacher'
        AND (
          '*' = ANY(p.language_access)
          OR lesson_content.language = ANY(p.language_access)
          OR p.language_access IS NULL
        )
        AND (
          p.course_level IS NULL
          OR p.course_level = '*'
          OR LOWER(p.course_level) = LOWER(lesson_content.level)
        )
    )
  );

DROP POLICY IF EXISTS "Users read entitled student-safe lesson content" ON public.student_lesson_content;
CREATE POLICY "Users read entitled student-safe lesson content"
  ON public.student_lesson_content FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role = 'founder'
    )
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('teacher', 'student')
        AND (
          '*' = ANY(p.language_access)
          OR student_lesson_content.language = ANY(p.language_access)
          OR p.language_access IS NULL
        )
        AND (
          p.course_level IS NULL
          OR p.course_level = '*'
          OR LOWER(p.course_level) = LOWER(student_lesson_content.level)
        )
    )
  );

-- The legacy teacher creator still upserts lesson_content, so authors keep
-- write access there. student_lesson_content stays service-role only; the
-- publisher writes both tables.
DROP POLICY IF EXISTS "Authors write lesson content" ON public.lesson_content;
CREATE POLICY "Authors write lesson content"
  ON public.lesson_content FOR ALL TO authenticated
  USING (public.can_author_lessons())
  WITH CHECK (public.can_author_lessons());

REVOKE ALL ON public.lesson_content FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.student_lesson_content FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lesson_content TO authenticated;
GRANT SELECT ON public.student_lesson_content TO authenticated;
