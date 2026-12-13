-- pgTAP: progress, answers and submissions are isolated by enrollment.
-- File: supabase/tests/enrollment_scoped_learning_records.test.sql
BEGIN;

SELECT no_plan();

CREATE SCHEMA IF NOT EXISTS tests;
CREATE OR REPLACE FUNCTION tests.record_authenticate_as(p_user_id UUID)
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
  ('eeeeeeee-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'record-founder@cosy.platform', '', NOW(), NOW(), NOW()),
  ('eeeeeeee-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'record-teacher@cosy.platform', '', NOW(), NOW(), NOW()),
  ('eeeeeeee-0000-0000-0000-0000000000f3', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'record-other-teacher@cosy.platform', '', NOW(), NOW(), NOW()),
  ('eeeeeeee-0000-0000-0000-0000000000f4', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'record-student@cosy.platform', '', NOW(), NOW(), NOW()),
  ('eeeeeeee-0000-0000-0000-0000000000f5', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'record-other-student@cosy.platform', '', NOW(), NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, role, display_name, language_access, course_level)
VALUES
  ('eeeeeeee-0000-0000-0000-0000000000f1', 'founder', 'Record Founder', '{"*"}', '*'),
  ('eeeeeeee-0000-0000-0000-0000000000f2', 'teacher', 'Record Teacher', '{"en"}', '*'),
  ('eeeeeeee-0000-0000-0000-0000000000f3', 'teacher', 'Other Record Teacher', '{"en"}', '*'),
  ('eeeeeeee-0000-0000-0000-0000000000f4', 'student', 'Record Student', '{"en"}', 'a1'),
  ('eeeeeeee-0000-0000-0000-0000000000f5', 'student', 'Other Record Student', '{"fr"}', 'a1')
ON CONFLICT (id) DO UPDATE
SET role = EXCLUDED.role,
    display_name = EXCLUDED.display_name,
    language_access = EXCLUDED.language_access,
    course_level = EXCLUDED.course_level;

INSERT INTO public.courses (id, language, cefr, course_type, title, description, total_lessons, is_public_preview)
VALUES
  ('record-en-a1', 'en', 'a1', 'general', 'Record English A1', 'Test', 1, false),
  ('record-fr-a1', 'fr', 'a1', 'general', 'Record French A1', 'Test', 1, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.lessons (id, language, cefr, kind, slug, title)
VALUES
  ('record-lesson-en', 'en', 'a1', 'lesson', 'record-lesson-en', 'Record English lesson'),
  ('record-lesson-fr', 'fr', 'a1', 'lesson', 'record-lesson-fr', 'Record French lesson')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.course_lessons (course_id, lesson_id, placement_id, lesson_number, status)
VALUES
  ('record-en-a1', 'record-lesson-en', 'record-en-a1-1', 1, 'published'),
  ('record-fr-a1', 'record-lesson-fr', 'record-fr-a1-1', 1, 'published')
ON CONFLICT DO NOTHING;

INSERT INTO public.teacher_languages (user_id, teacher_id, language)
VALUES
  ('eeeeeeee-0000-0000-0000-0000000000f2', 'eeeeeeee-0000-0000-0000-0000000000f2', 'en'),
  ('eeeeeeee-0000-0000-0000-0000000000f3', 'eeeeeeee-0000-0000-0000-0000000000f3', 'en')
ON CONFLICT DO NOTHING;

INSERT INTO public.teacher_students (teacher_id, student_id, status)
VALUES ('eeeeeeee-0000-0000-0000-0000000000f2', 'eeeeeeee-0000-0000-0000-0000000000f4', 'active')
ON CONFLICT DO NOTHING;

SELECT tests.record_authenticate_as('eeeeeeee-0000-0000-0000-0000000000f1'::UUID);

INSERT INTO public.access_grants
  (user_id, student_id, course_id, course, valid_from)
VALUES
  ('eeeeeeee-0000-0000-0000-0000000000f4', 'eeeeeeee-0000-0000-0000-0000000000f4', 'record-en-a1', 'record-en-a1', CURRENT_DATE),
  ('eeeeeeee-0000-0000-0000-0000000000f4', 'eeeeeeee-0000-0000-0000-0000000000f4', 'record-fr-a1', 'record-fr-a1', CURRENT_DATE),
  ('eeeeeeee-0000-0000-0000-0000000000f5', 'eeeeeeee-0000-0000-0000-0000000000f5', 'record-fr-a1', 'record-fr-a1', CURRENT_DATE)
ON CONFLICT DO NOTHING;

INSERT INTO public.teacher_student_enrollments (teacher_id, enrollment_id)
SELECT 'eeeeeeee-0000-0000-0000-0000000000f2', e.enrollment_id
FROM public.enrollments e
WHERE e.student_id = 'eeeeeeee-0000-0000-0000-0000000000f4'
  AND e.course_id = 'record-en-a1'
ON CONFLICT DO NOTHING;

SELECT tests.record_authenticate_as('eeeeeeee-0000-0000-0000-0000000000f4'::UUID);

INSERT INTO public.lesson_answers (student_id, lesson_id, field_key, value, is_correct, enrollment_id)
SELECT 'eeeeeeee-0000-0000-0000-0000000000f4', 'record-lesson-en', 'q1', 'hello', true, e.enrollment_id
FROM public.enrollments e
WHERE e.student_id = 'eeeeeeee-0000-0000-0000-0000000000f4'
  AND e.course_id = 'record-en-a1';

INSERT INTO public.lesson_answers (student_id, lesson_id, field_key, value, is_correct, enrollment_id)
SELECT 'eeeeeeee-0000-0000-0000-0000000000f4', 'record-lesson-fr', 'q1', 'bonjour', true, e.enrollment_id
FROM public.enrollments e
WHERE e.student_id = 'eeeeeeee-0000-0000-0000-0000000000f4'
  AND e.course_id = 'record-fr-a1';

INSERT INTO public.lesson_submissions (student_id, lesson_id, field_key, kind, text_content, status, enrollment_id)
SELECT 'eeeeeeee-0000-0000-0000-0000000000f4', 'record-lesson-en', 'essay', 'essay', 'English essay', 'submitted', e.enrollment_id
FROM public.enrollments e
WHERE e.student_id = 'eeeeeeee-0000-0000-0000-0000000000f4'
  AND e.course_id = 'record-en-a1';

INSERT INTO public.lesson_submissions (student_id, lesson_id, field_key, kind, text_content, status, enrollment_id)
SELECT 'eeeeeeee-0000-0000-0000-0000000000f4', 'record-lesson-fr', 'essay', 'essay', 'French essay', 'submitted', e.enrollment_id
FROM public.enrollments e
WHERE e.student_id = 'eeeeeeee-0000-0000-0000-0000000000f4'
  AND e.course_id = 'record-fr-a1';

SELECT is(
  (SELECT course_id FROM public.lesson_answers
   WHERE student_id = 'eeeeeeee-0000-0000-0000-0000000000f4'
     AND lesson_id = 'record-lesson-en'),
  'record-en-a1',
  'The answer trigger fills course_id from the enrollment'
);

SELECT is(
  (SELECT course_id FROM public.lesson_submissions
   WHERE student_id = 'eeeeeeee-0000-0000-0000-0000000000f4'
     AND lesson_id = 'record-lesson-en'),
  'record-en-a1',
  'The submission trigger fills course_id from the enrollment'
);

SELECT tests.record_authenticate_as('eeeeeeee-0000-0000-0000-0000000000f2'::UUID);

SELECT results_eq(
  $$ SELECT course_id FROM public.lesson_progress
     WHERE student_id = 'eeeeeeee-0000-0000-0000-0000000000f4'
     ORDER BY course_id $$,
  ARRAY['record-en-a1'],
  'The English teacher sees only the English progress aggregate'
);

SELECT results_eq(
  $$ SELECT course_id FROM public.lesson_submissions
     WHERE student_id = 'eeeeeeee-0000-0000-0000-0000000000f4'
     ORDER BY course_id $$,
  ARRAY['record-en-a1'],
  'The English teacher sees only the English submission'
);

SELECT tests.record_authenticate_as('eeeeeeee-0000-0000-0000-0000000000f3'::UUID);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.lesson_progress
     WHERE student_id = 'eeeeeeee-0000-0000-0000-0000000000f4' $$,
  ARRAY[0],
  'An unassigned teacher sees no progress for the student'
);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.lesson_submissions
     WHERE student_id = 'eeeeeeee-0000-0000-0000-0000000000f4' $$,
  ARRAY[0],
  'An unassigned teacher sees no submissions for the student'
);

SELECT tests.record_authenticate_as('eeeeeeee-0000-0000-0000-0000000000f1'::UUID);

SELECT throws_ok(
  $$ INSERT INTO public.lesson_answers (student_id, lesson_id, field_key, value, is_correct, enrollment_id)
     SELECT 'eeeeeeee-0000-0000-0000-0000000000f4', 'record-lesson-en', 'q2', 'wrong', false, e.enrollment_id
     FROM public.enrollments e
     WHERE e.student_id = 'eeeeeeee-0000-0000-0000-0000000000f5'
       AND e.course_id = 'record-fr-a1' $$,
  '42501',
  NULL,
  'A record cannot point at another student enrollment'
);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.lesson_progress
     WHERE student_id = 'eeeeeeee-0000-0000-0000-0000000000f4' $$,
  ARRAY[2],
  'The founder sees both enrollment-scoped progress rows'
);

SELECT * FROM finish();
ROLLBACK;
