-- Publishing a deck from the catalog.
--
-- A course deck is a repository file, and the browser cannot write git. The catalog's lesson panel
-- therefore publishes the edited body into the database, where the resolver already looks before it
-- falls back to `fetch(lessonPath)`:
--
--   public.lesson_content          the staff copy (what the panel opens)
--   public.student_lesson_content  the body a learner loads
--
-- Both are written in one transaction by publish_lesson_draft, which is the only way in: the tables
-- stay read-only for `authenticated` (student_lesson_content is not writable by any browser role),
-- and the function takes nothing from the request except the body and its two labels.
--
-- Who may publish: public.can_author_lessons_for_user — a founder always, a teacher only with a
-- lesson_authors grant. Who may read a published body: get_published_lesson, for any signed-in
-- profile. That is not a new exposure: a deck file is already readable by URL today (see
-- docs/ACCESS_TIERS.md), and publishing changes which version of an already-readable deck is served.
-- It grants no access to a lesson, a course or a grant.
--
-- A published body is refused when it carries teacher notes, because a deck must never ship
-- <cosy-teacher-notes> (npm run check:protected) and the student copy is the same text.

CREATE OR REPLACE FUNCTION public.publish_lesson_draft(
  p_lesson_id TEXT,
  p_body TEXT,
  p_language TEXT DEFAULT NULL,
  p_level TEXT DEFAULT NULL
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user UUID := auth.uid();
  v_body TEXT := btrim(COALESCE(p_body, ''));
  v_published_at TIMESTAMPTZ := NOW();
BEGIN
  IF v_user IS NULL OR NOT public.can_author_lessons_for_user(v_user) THEN
    RAISE EXCEPTION 'You are not authorized to publish lessons.';
  END IF;

  IF p_lesson_id IS NULL
     OR p_lesson_id !~ '^lessons/[A-Za-z0-9._-]+(/[A-Za-z0-9._-]+)*\.(xml|json)$'
     OR position('..' IN p_lesson_id) > 0 THEN
    RAISE EXCEPTION 'Lesson id must be a path under lessons/.';
  END IF;

  IF v_body = '' THEN
    RAISE EXCEPTION 'A published lesson needs a body.';
  END IF;
  IF length(v_body) > 2000000 THEN
    RAISE EXCEPTION 'A published lesson body is limited to 2 MB.';
  END IF;
  IF left(v_body, 1) <> '<' THEN
    RAISE EXCEPTION 'A published lesson body must be lesson XML.';
  END IF;
  IF position('<cosy-lesson' IN v_body) = 0 AND position('<lesson' IN v_body) = 0 THEN
    RAISE EXCEPTION 'A published lesson body must carry a <cosy-lesson> or <lesson> root.';
  END IF;
  IF position('<cosy-teacher-notes' IN v_body) > 0 THEN
    RAISE EXCEPTION 'A published lesson cannot carry teacher notes.';
  END IF;

  INSERT INTO public.lesson_content (lesson_id, level, language, xml_content, updated_at)
  VALUES (p_lesson_id, p_level, p_language, v_body, v_published_at)
  ON CONFLICT (lesson_id) DO UPDATE
    SET level = EXCLUDED.level,
        language = EXCLUDED.language,
        xml_content = EXCLUDED.xml_content,
        updated_at = EXCLUDED.updated_at;

  INSERT INTO public.student_lesson_content (lesson_id, level, language, content, updated_at)
  VALUES (p_lesson_id, p_level, p_language, v_body, v_published_at)
  ON CONFLICT (lesson_id) DO UPDATE
    SET level = EXCLUDED.level,
        language = EXCLUDED.language,
        content = EXCLUDED.content,
        updated_at = EXCLUDED.updated_at;

  RETURN jsonb_build_object(
    'lesson_id', p_lesson_id,
    'published_at', v_published_at,
    'characters', length(v_body)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.publish_lesson_draft(TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.publish_lesson_draft(TEXT, TEXT, TEXT, TEXT) TO authenticated;

-- The learner's read path. shared/js/lesson-resolver.js asks this before it falls back to the
-- repository file, so one published deck is the same deck for every signed-in viewer.
CREATE OR REPLACE FUNCTION public.get_published_lesson(p_lesson_id TEXT)
RETURNS TEXT
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_body TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sign in to read a lesson.';
  END IF;
  IF p_lesson_id IS NULL OR position('..' IN p_lesson_id) > 0 THEN
    RETURN NULL;
  END IF;
  SELECT content INTO v_body
    FROM public.student_lesson_content
   WHERE lesson_id = p_lesson_id;
  RETURN v_body;
END;
$$;

REVOKE ALL ON FUNCTION public.get_published_lesson(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_published_lesson(TEXT) TO authenticated;
