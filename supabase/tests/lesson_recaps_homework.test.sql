-- pgTAP: lesson recaps and homework are scoped to one enrollment.
-- File: supabase/tests/lesson_recaps_homework.test.sql
BEGIN;

SELECT no_plan();

CREATE SCHEMA IF NOT EXISTS tests;
CREATE OR REPLACE FUNCTION tests.recap_authenticate_as(p_user_id UUID)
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
  ('bbbbbbbb-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'recap-founder@cosy.platform', '', NOW(), NOW(), NOW()),
  ('bbbbbbbb-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'recap-teacher@cosy.platform', '', NOW(), NOW(), NOW()),
  ('bbbbbbbb-0000-0000-0000-0000000000f3', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'recap-student@cosy.platform', '', NOW(), NOW(), NOW()),
  ('bbbbbbbb-0000-0000-0000-0000000000f4', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'recap-other-teacher@cosy.platform', '', NOW(), NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, role, display_name, language_access, course_level)
VALUES
  ('bbbbbbbb-0000-0000-0000-0000000000f1', 'founder', 'Recap Founder', '{"*"}', '*'),
  ('bbbbbbbb-0000-0000-0000-0000000000f2', 'teacher', 'Recap Teacher', '{"en"}', 'a1'),
  ('bbbbbbbb-0000-0000-0000-0000000000f3', 'student', 'Recap Student', '{"en"}', 'a1'),
  ('bbbbbbbb-0000-0000-0000-0000000000f4', 'teacher', 'Other Recap Teacher', '{"fr"}', 'a1')
ON CONFLICT (id) DO UPDATE
SET role = EXCLUDED.role,
    display_name = EXCLUDED.display_name,
    language_access = EXCLUDED.language_access,
    course_level = EXCLUDED.course_level;

INSERT INTO public.courses (id, language, cefr, course_type, title, description, total_lessons, is_public_preview)
VALUES
  ('recap-en-a1', 'en', 'a1', 'general', 'Recap English A1', 'Test', 1, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.teacher_languages (user_id, teacher_id, language)
VALUES ('bbbbbbbb-0000-0000-0000-0000000000f2', 'bbbbbbbb-0000-0000-0000-0000000000f2', 'en')
ON CONFLICT (user_id, language) DO NOTHING;

INSERT INTO public.enrollments (enrollment_id, student_id, course_id, status, valid_from)
VALUES ('bbbbbbbb-0000-0000-0000-0000000000e1', 'bbbbbbbb-0000-0000-0000-0000000000f3', 'recap-en-a1', 'active', CURRENT_DATE)
ON CONFLICT (student_id, course_id) DO NOTHING;

INSERT INTO public.teacher_student_enrollments (teacher_id, enrollment_id, status)
SELECT
  'bbbbbbbb-0000-0000-0000-0000000000f2',
  e.enrollment_id,
  'active'
FROM public.enrollments e
WHERE e.student_id = 'bbbbbbbb-0000-0000-0000-0000000000f3'
  AND e.course_id = 'recap-en-a1'
ON CONFLICT (teacher_id, enrollment_id) DO NOTHING;

SELECT tests.recap_authenticate_as('bbbbbbbb-0000-0000-0000-0000000000f2'::UUID);

SELECT lives_ok(
  $$ INSERT INTO public.lesson_recaps
       (student_id, enrollment_id, lesson_id, lesson_title, covered, new_words, corrections, skills, homework_note)
     VALUES
       ('bbbbbbbb-0000-0000-0000-0000000000f3',
        'bbbbbbbb-0000-0000-0000-0000000000e1',
        'recap-lesson-1',
        'Raccontare un episodio',
        '["past tense", "episode vocabulary"]'::jsonb,
        '["ieri", "racconto"]'::jsonb,
        '[{"from":"ho andato","to":"sono andato"}]'::jsonb,
        '{"speaking": 0.7, "vocabulary": 0.8}'::jsonb,
        'Write five sentences about yesterday') $$,
  'A teacher can create a recap for a student in their enrollment'
);

SELECT is(
  (SELECT teacher_id FROM public.lesson_recaps WHERE lesson_id = 'recap-lesson-1'),
  'bbbbbbbb-0000-0000-0000-0000000000f2'::UUID,
  'The recap author is stamped from auth.uid()'
);

SELECT is(
  (SELECT course_id FROM public.lesson_recaps WHERE lesson_id = 'recap-lesson-1'),
  'recap-en-a1',
  'The enrollment trigger fills the recap course'
);

SELECT tests.recap_authenticate_as('bbbbbbbb-0000-0000-0000-0000000000f3'::UUID);

SELECT is(
  (SELECT COUNT(*)::int FROM public.lesson_recaps WHERE lesson_id = 'recap-lesson-1'),
  1,
  'The student can read their shared recap'
);

SELECT is(
  (SELECT teacher_name FROM public.list_my_lesson_recaps() WHERE lesson_id = 'recap-lesson-1'),
  'Recap Teacher',
  'The student recap RPC carries the teacher name'
);

SELECT is(
  (SELECT course_title FROM public.list_my_lesson_recaps() WHERE lesson_id = 'recap-lesson-1'),
  'Recap English A1',
  'The student recap RPC carries the course title'
);

SELECT throws_ok(
  $$ INSERT INTO public.lesson_recaps (student_id, lesson_id)
     VALUES ('bbbbbbbb-0000-0000-0000-0000000000f3', 'student-made-recap') $$,
  '42501',
  NULL,
  'A student cannot create a recap'
);

SELECT tests.recap_authenticate_as('bbbbbbbb-0000-0000-0000-0000000000f4'::UUID);

SELECT is(
  (SELECT COUNT(*)::int FROM public.lesson_recaps WHERE lesson_id = 'recap-lesson-1'),
  0,
  'A teacher outside the enrollment cannot read the recap'
);

SELECT throws_ok(
  $$ INSERT INTO public.lesson_recaps
       (student_id, enrollment_id, lesson_id)
     VALUES
       ('bbbbbbbb-0000-0000-0000-0000000000f3',
        'bbbbbbbb-0000-0000-0000-0000000000e1',
        'other-teacher-recap') $$,
  '42501',
  NULL,
  'A teacher outside the enrollment cannot create a recap'
);

SELECT tests.recap_authenticate_as('bbbbbbbb-0000-0000-0000-0000000000f2'::UUID);

SELECT lives_ok(
  $$ INSERT INTO public.homework_assignments
       (student_id, enrollment_id, lesson_id, title, instructions, skill, due_at)
     VALUES
       ('bbbbbbbb-0000-0000-0000-0000000000f3',
        'bbbbbbbb-0000-0000-0000-0000000000e1',
        'recap-lesson-1',
        'Five sentences about yesterday',
        'Use passato prossimo and the words from the recap.',
        'writing',
        NOW() + INTERVAL '2 days') $$,
  'A teacher can assign homework in their enrollment'
);

SELECT is(
  (SELECT teacher_id FROM public.homework_assignments WHERE title = 'Five sentences about yesterday'),
  'bbbbbbbb-0000-0000-0000-0000000000f2'::UUID,
  'The homework author is stamped from auth.uid()'
);

SELECT is(
  (SELECT course_id FROM public.homework_assignments WHERE title = 'Five sentences about yesterday'),
  'recap-en-a1',
  'The enrollment trigger fills the homework course'
);

SELECT tests.recap_authenticate_as('bbbbbbbb-0000-0000-0000-0000000000f3'::UUID);

SELECT is(
  (SELECT COUNT(*)::int FROM public.list_my_homework()),
  1,
  'The student homework inbox returns the assignment'
);

SELECT lives_ok(
  $$ UPDATE public.homework_assignments
     SET status = 'done'
     WHERE title = 'Five sentences about yesterday' $$,
  'The student can mark their own homework done'
);

SELECT isnt(
  (SELECT completed_at FROM public.homework_assignments WHERE title = 'Five sentences about yesterday'),
  NULL,
  'Marking homework done records the completion time'
);

SELECT throws_ok(
  $$ UPDATE public.homework_assignments
     SET title = 'Changed by the student'
     WHERE title = 'Five sentences about yesterday' $$,
  '42501',
  NULL,
  'The student cannot rewrite the homework title'
);

SELECT tests.recap_authenticate_as('bbbbbbbb-0000-0000-0000-0000000000f4'::UUID);

SELECT is(
  (SELECT COUNT(*)::int FROM public.homework_assignments WHERE title = 'Five sentences about yesterday'),
  0,
  'A teacher outside the enrollment cannot read the homework'
);

SELECT tests.recap_authenticate_as('bbbbbbbb-0000-0000-0000-0000000000f3'::UUID);

SELECT results_eq(
  $$ SELECT course_id FROM public.list_my_learning_path() $$,
  ARRAY['recap-en-a1'],
  'The student learning path returns the enrolled course'
);

SELECT tests.recap_authenticate_as('bbbbbbbb-0000-0000-0000-0000000000f1'::UUID);

SELECT is(
  (SELECT COUNT(*)::int FROM public.lesson_recaps WHERE lesson_id = 'recap-lesson-1'),
  1,
  'The founder can read every recap'
);

SELECT is(
  (SELECT COUNT(*)::int FROM public.homework_assignments WHERE title = 'Five sentences about yesterday'),
  1,
  'The founder can read every homework assignment'
);

SELECT * FROM finish();
ROLLBACK;
