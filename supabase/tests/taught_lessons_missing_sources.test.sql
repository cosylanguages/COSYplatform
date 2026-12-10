-- pgTAP: list_my_taught_lessons() works on a database that lacks the classroom, recap and
-- teaching-session tables, and still reports the lessons teachers marked as taught.
-- File: supabase/tests/taught_lessons_missing_sources.test.sql
BEGIN;

SELECT no_plan();

CREATE SCHEMA IF NOT EXISTS tests;
CREATE OR REPLACE FUNCTION tests.missing_authenticate_as(p_user_id UUID)
RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('role', 'authenticated', true);
  PERFORM set_config('request.jwt.claim.sub', p_user_id::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', p_user_id, 'role', 'authenticated')::text, true);
END;
$$;
GRANT USAGE ON SCHEMA tests TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA tests TO authenticated;

INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at)
VALUES
  ('eeeeeeee-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'missing-teacher@cosy.platform', '', NOW(), NOW(), NOW()),
  ('eeeeeeee-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'missing-student@cosy.platform', '', NOW(), NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, role, display_name, language_access, course_level)
VALUES
  ('eeeeeeee-0000-0000-0000-0000000000a1', 'teacher', 'Missing Teacher', '{"en"}', 'a1'),
  ('eeeeeeee-0000-0000-0000-0000000000a2', 'student', 'Missing Student', '{"en"}', 'a1')
ON CONFLICT (id) DO UPDATE SET role = EXCLUDED.role, display_name = EXCLUDED.display_name;

INSERT INTO public.taught_lessons (student_id, teacher_id, course_id, lesson_id)
VALUES ('eeeeeeee-0000-0000-0000-0000000000a2', 'eeeeeeee-0000-0000-0000-0000000000a1', 'course-1', 'en/a1/lesson-marked.xml');

-- Make this database look like one that never had those migrations.
DROP TABLE public.classroom_presence CASCADE;
DROP TABLE public.classroom_sessions CASCADE;
DROP TABLE public.lesson_recaps CASCADE;
DROP TABLE public.teaching_sessions CASCADE;

SELECT tests.missing_authenticate_as('eeeeeeee-0000-0000-0000-0000000000a2'::UUID);

SELECT lives_ok(
  $$SELECT * FROM public.list_my_taught_lessons()$$,
  'the function still runs when the classroom, recap and session tables do not exist'
);

SELECT is(
  (SELECT array_agg(lesson_id) FROM public.list_my_taught_lessons()),
  ARRAY['en/a1/lesson-marked.xml']::TEXT[],
  'and it still reports the lesson the teacher marked as taught'
);

SELECT tests.missing_authenticate_as('eeeeeeee-0000-0000-0000-0000000000a1'::UUID);

SELECT is((SELECT COUNT(*)::INT FROM public.list_my_taught_lessons()), 0, 'and it reports nothing for someone who was not marked');

SELECT * FROM finish();
ROLLBACK;
