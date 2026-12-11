-- pgTAP: a teacher can mark a lesson as taught only for their own students.
-- File: supabase/tests/taught_lessons_marking.test.sql
BEGIN;

SELECT no_plan();

CREATE SCHEMA IF NOT EXISTS tests;
CREATE OR REPLACE FUNCTION tests.marking_authenticate_as(p_user_id UUID)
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
  ('dddddddd-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'mark-teacher-1@cosy.platform', '', NOW(), NOW(), NOW()),
  ('dddddddd-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'mark-teacher-2@cosy.platform', '', NOW(), NOW(), NOW()),
  ('dddddddd-0000-0000-0000-0000000000a3', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'mark-student-a@cosy.platform', '', NOW(), NOW(), NOW()),
  ('dddddddd-0000-0000-0000-0000000000a4', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'mark-student-b@cosy.platform', '', NOW(), NOW(), NOW()),
  ('dddddddd-0000-0000-0000-0000000000a5', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'mark-founder@cosy.platform', '', NOW(), NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, role, display_name, language_access, course_level)
VALUES
  ('dddddddd-0000-0000-0000-0000000000a1', 'teacher', 'Mark Teacher 1', '{"en"}', 'a1'),
  ('dddddddd-0000-0000-0000-0000000000a2', 'teacher', 'Mark Teacher 2', '{"en"}', 'a1'),
  ('dddddddd-0000-0000-0000-0000000000a3', 'student', 'Mark Student A', '{"en"}', 'a1'),
  ('dddddddd-0000-0000-0000-0000000000a4', 'student', 'Mark Student B', '{"en"}', 'a1'),
  ('dddddddd-0000-0000-0000-0000000000a5', 'founder', 'Mark Founder', '{"*"}', '*')
ON CONFLICT (id) DO UPDATE
SET role = EXCLUDED.role, display_name = EXCLUDED.display_name,
    language_access = EXCLUDED.language_access, course_level = EXCLUDED.course_level;

-- Teacher 1 teaches student A. Teacher 2 teaches student B.
INSERT INTO public.teacher_students (teacher_id, student_id, status)
VALUES
  ('dddddddd-0000-0000-0000-0000000000a1', 'dddddddd-0000-0000-0000-0000000000a3', 'active'),
  ('dddddddd-0000-0000-0000-0000000000a2', 'dddddddd-0000-0000-0000-0000000000a4', 'active')
ON CONFLICT (teacher_id, student_id) DO UPDATE SET status = 'active';

SELECT is(has_table_privilege('anon', 'public.taught_lessons', 'SELECT'), false, 'anonymous visitors cannot read taught lessons');
SELECT is(has_table_privilege('authenticated', 'public.taught_lessons', 'UPDATE'), false, 'a mark cannot be edited, only added or undone');
SELECT is(has_table_privilege('authenticated', 'public.taught_lessons', 'TRUNCATE'), false, 'a signed-in user cannot empty the table');
SELECT is(has_table_privilege('authenticated', 'public.taught_lessons', 'INSERT'), true, 'a signed-in user can add a mark (row-level security decides who)');

SELECT tests.marking_authenticate_as('dddddddd-0000-0000-0000-0000000000a1'::UUID);

SELECT lives_ok(
  $$INSERT INTO public.taught_lessons (student_id, teacher_id, course_id, lesson_id)
    VALUES ('dddddddd-0000-0000-0000-0000000000a3', 'dddddddd-0000-0000-0000-0000000000a1', 'course-1', 'en/a1/lesson-1.xml')$$,
  'a teacher can mark a lesson as taught for their own student'
);

SELECT throws_ok(
  $$INSERT INTO public.taught_lessons (student_id, teacher_id, course_id, lesson_id)
    VALUES ('dddddddd-0000-0000-0000-0000000000a4', 'dddddddd-0000-0000-0000-0000000000a1', 'course-1', 'en/a1/lesson-1.xml')$$,
  '42501', NULL, 'a teacher cannot mark a lesson for a student they do not teach'
);

SELECT throws_ok(
  $$INSERT INTO public.taught_lessons (student_id, teacher_id, course_id, lesson_id)
    VALUES ('dddddddd-0000-0000-0000-0000000000a3', 'dddddddd-0000-0000-0000-0000000000a2', 'course-1', 'en/a1/lesson-2.xml')$$,
  '42501', NULL, 'a teacher cannot mark a lesson as if they were another teacher'
);

SELECT throws_ok(
  $$INSERT INTO public.taught_lessons (student_id, teacher_id, course_id, lesson_id)
    VALUES ('dddddddd-0000-0000-0000-0000000000a3', 'dddddddd-0000-0000-0000-0000000000a1', 'course-1', 'en/a1/lesson-1.xml')$$,
  '23505', NULL, 'the same lesson cannot be marked twice for the same student'
);

SELECT throws_ok(
  $$INSERT INTO public.taught_lessons (student_id, teacher_id, course_id, lesson_id)
    VALUES ('dddddddd-0000-0000-0000-0000000000a3', 'dddddddd-0000-0000-0000-0000000000a1', 'course-1', '   ')$$,
  '23514', NULL, 'a blank lesson cannot be marked'
);

SELECT is((SELECT COUNT(*)::INT FROM public.taught_lessons), 1, 'the teacher sees the mark they made');

SELECT tests.marking_authenticate_as('dddddddd-0000-0000-0000-0000000000a2'::UUID);

SELECT is((SELECT COUNT(*)::INT FROM public.taught_lessons), 0, 'another teacher does not see it');
-- Another teacher tries to undo it. Row-level security hides the row, so nothing is deleted.
DELETE FROM public.taught_lessons WHERE lesson_id = 'en/a1/lesson-1.xml';

SELECT tests.marking_authenticate_as('dddddddd-0000-0000-0000-0000000000a3'::UUID);

SELECT is((SELECT COUNT(*)::INT FROM public.taught_lessons), 0, 'the student cannot read the table directly');
SELECT throws_ok(
  $$INSERT INTO public.taught_lessons (student_id, teacher_id, course_id, lesson_id)
    VALUES ('dddddddd-0000-0000-0000-0000000000a3', 'dddddddd-0000-0000-0000-0000000000a3', 'course-1', 'en/a1/lesson-9.xml')$$,
  '42501', NULL, 'a student cannot mark a lesson as taught for themselves'
);
SELECT is(
  (SELECT array_agg(lesson_id ORDER BY lesson_id) FROM public.list_my_taught_lessons()),
  ARRAY['en/a1/lesson-1.xml']::TEXT[],
  'the student is told about the lesson their teacher marked, through the function'
);

SELECT tests.marking_authenticate_as('dddddddd-0000-0000-0000-0000000000a4'::UUID);

SELECT is((SELECT COUNT(*)::INT FROM public.list_my_taught_lessons()), 0, 'another student is not told about it');

SELECT tests.marking_authenticate_as('dddddddd-0000-0000-0000-0000000000a1'::UUID);

SELECT is((SELECT COUNT(*)::INT FROM public.taught_lessons), 1, 'the mark survived another teacher trying to undo it');

DELETE FROM public.taught_lessons WHERE lesson_id = 'en/a1/lesson-1.xml';

SELECT is((SELECT COUNT(*)::INT FROM public.taught_lessons), 0, 'the teacher can undo their own mark');

SELECT tests.marking_authenticate_as('dddddddd-0000-0000-0000-0000000000a3'::UUID);

SELECT is((SELECT COUNT(*)::INT FROM public.list_my_taught_lessons()), 0, 'after the undo the lesson is no longer reported');

SELECT tests.marking_authenticate_as('dddddddd-0000-0000-0000-0000000000a5'::UUID);

SELECT lives_ok(
  $$INSERT INTO public.taught_lessons (student_id, teacher_id, course_id, lesson_id)
    VALUES ('dddddddd-0000-0000-0000-0000000000a4', 'dddddddd-0000-0000-0000-0000000000a5', 'course-1', 'en/a1/lesson-3.xml')$$,
  'a founder can mark a lesson for any student'
);

SELECT * FROM finish();
ROLLBACK;
