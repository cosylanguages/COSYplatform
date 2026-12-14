\set ON_ERROR_STOP on
-- Policies are evaluated for a signed-in user; run as `authenticated` and set auth.uid().
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT ON public.profiles TO authenticated;
GRANT SELECT ON public.teacher_students TO authenticated;
GRANT SELECT ON public.teaching_sessions TO authenticated;
GRANT SELECT, INSERT ON public.lesson_credits TO authenticated;
TRUNCATE public.lesson_credits;
GRANT USAGE ON SCHEMA auth TO authenticated;
GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated;

INSERT INTO public.profiles (id, display_name, role) VALUES
  ('11111111-1111-4111-8111-111111111111', 'Student', 'student'),
  ('22222222-2222-4222-8222-222222222222', 'Teacher', 'teacher'),
  ('33333333-3333-4333-8333-333333333333', 'Founder', 'founder')
ON CONFLICT DO NOTHING;
INSERT INTO public.teacher_students (teacher_id, student_id)
VALUES ('22222222-2222-4222-8222-222222222222', '11111111-1111-4111-8111-111111111111');

CREATE OR REPLACE FUNCTION public.set_uid(p uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth AS $$
BEGIN
  TRUNCATE auth._current;
  INSERT INTO auth._current (uid) VALUES (p);
END $$;
REVOKE ALL ON FUNCTION public.set_uid(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_uid(uuid) TO authenticated;

-- The teacher cannot write credits, even for their own student.
SET ROLE authenticated;
SELECT public.set_uid('22222222-2222-4222-8222-222222222222');
DO $$
DECLARE refused boolean := false;
BEGIN
  BEGIN
    INSERT INTO public.lesson_credits (student_id, delta, reason, created_by)
    VALUES ('11111111-1111-4111-8111-111111111111', 10, 'purchase', '22222222-2222-4222-8222-222222222222');
  EXCEPTION WHEN insufficient_privilege THEN
    refused := true;
  END;
  IF NOT refused THEN RAISE EXCEPTION 'a teacher must not be able to write credits'; END IF;
END $$;
RESET ROLE;

-- The founder can, and only as themselves.
SET ROLE authenticated;
SELECT public.set_uid('33333333-3333-4333-8333-333333333333');
INSERT INTO public.lesson_credits (student_id, delta, reason, created_by)
VALUES ('11111111-1111-4111-8111-111111111111', 10, 'purchase', '33333333-3333-4333-8333-333333333333');
DO $$
DECLARE refused boolean := false;
BEGIN
  BEGIN
    INSERT INTO public.lesson_credits (student_id, delta, reason, created_by)
    VALUES ('11111111-1111-4111-8111-111111111111', 5, 'purchase', '22222222-2222-4222-8222-222222222222');
  EXCEPTION WHEN insufficient_privilege THEN
    refused := true;
  END;
  IF NOT refused THEN RAISE EXCEPTION 'a founder must not write a row attributed to someone else'; END IF;
END $$;
RESET ROLE;

-- A student sees only their own rows; a teacher sees their students; a stranger sees none.
SET ROLE authenticated;
SELECT public.set_uid('11111111-1111-4111-8111-111111111111');
DO $$
DECLARE seen int;
BEGIN
  SELECT COUNT(*) INTO seen FROM public.lesson_credits;
  IF seen <> 1 THEN RAISE EXCEPTION 'the student should see their own row, saw %', seen; END IF;
END $$;
RESET ROLE;

SET ROLE authenticated;
SELECT public.set_uid('22222222-2222-4222-8222-222222222222');
DO $$
DECLARE seen int;
BEGIN
  SELECT COUNT(*) INTO seen FROM public.lesson_credits;
  IF seen <> 1 THEN RAISE EXCEPTION 'the teacher should see their student''s row, saw %', seen; END IF;
END $$;
RESET ROLE;

INSERT INTO public.profiles (id, display_name, role)
VALUES ('44444444-4444-4444-8444-444444444444', 'Other teacher', 'teacher') ON CONFLICT DO NOTHING;

SET ROLE authenticated;
SELECT public.set_uid('44444444-4444-4444-8444-444444444444');
DO $$
DECLARE seen int;
BEGIN
  SELECT COUNT(*) INTO seen FROM public.lesson_credits;
  IF seen <> 0 THEN RAISE EXCEPTION 'an unrelated teacher must see nothing, saw %', seen; END IF;
END $$;
RESET ROLE;

SELECT 'rls checks passed' AS result;
