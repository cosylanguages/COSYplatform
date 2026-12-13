-- pgTAP: scheduled teaching sessions feed the teacher hero and student strip.
-- File: supabase/tests/teaching_sessions.test.sql
BEGIN;

SELECT no_plan();

CREATE SCHEMA IF NOT EXISTS tests;
CREATE OR REPLACE FUNCTION tests.teaching_authenticate_as(p_user_id UUID)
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
  ('eeeeeeee-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'teach-founder@cosy.platform', '', NOW(), NOW(), NOW()),
  ('eeeeeeee-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'teach-teacher@cosy.platform', '', NOW(), NOW(), NOW()),
  ('eeeeeeee-0000-0000-0000-0000000000f3', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'teach-student@cosy.platform', '', NOW(), NOW(), NOW()),
  ('eeeeeeee-0000-0000-0000-0000000000f4', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'teach-other-teacher@cosy.platform', '', NOW(), NOW(), NOW()),
  ('eeeeeeee-0000-0000-0000-0000000000f5', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'teach-other-student@cosy.platform', '', NOW(), NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, role, display_name, language_access, course_level)
VALUES
  ('eeeeeeee-0000-0000-0000-0000000000f1', 'founder', 'Teaching Founder', '{"*"}', '*'),
  ('eeeeeeee-0000-0000-0000-0000000000f2', 'teacher', 'Teaching Teacher', '{"en"}', 'a1'),
  ('eeeeeeee-0000-0000-0000-0000000000f3', 'student', 'Teaching Student', '{"en"}', 'a1'),
  ('eeeeeeee-0000-0000-0000-0000000000f4', 'teacher', 'Other Teaching Teacher', '{"fr"}', 'a1'),
  ('eeeeeeee-0000-0000-0000-0000000000f5', 'student', 'Other Teaching Student', '{"fr"}', 'a1')
ON CONFLICT (id) DO UPDATE
SET role = EXCLUDED.role,
    display_name = EXCLUDED.display_name,
    language_access = EXCLUDED.language_access,
    course_level = EXCLUDED.course_level;

INSERT INTO public.courses (id, language, cefr, course_type, title, description, total_lessons, is_public_preview)
VALUES
  ('teaching-en-a1', 'en', 'a1', 'general', 'Teaching English A1', 'Test', 1, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.teacher_languages (user_id, teacher_id, language)
VALUES ('eeeeeeee-0000-0000-0000-0000000000f2', 'eeeeeeee-0000-0000-0000-0000000000f2', 'en')
ON CONFLICT (user_id, language) DO NOTHING;

INSERT INTO public.enrollments (enrollment_id, student_id, course_id, status, valid_from)
VALUES ('eeeeeeee-0000-0000-0000-0000000000e1', 'eeeeeeee-0000-0000-0000-0000000000f3', 'teaching-en-a1', 'active', CURRENT_DATE)
ON CONFLICT (student_id, course_id) DO NOTHING;

INSERT INTO public.teacher_student_enrollments (teacher_id, enrollment_id, status)
VALUES ('eeeeeeee-0000-0000-0000-0000000000f2', 'eeeeeeee-0000-0000-0000-0000000000e1', 'active')
ON CONFLICT (teacher_id, enrollment_id) DO NOTHING;

SELECT tests.teaching_authenticate_as('eeeeeeee-0000-0000-0000-0000000000f2'::UUID);

SELECT lives_ok(
  $$ INSERT INTO public.teaching_sessions
       (student_id, enrollment_id, course_id, lesson_id, lesson_title, room_id, starts_at, duration_minutes)
     VALUES
       ('eeeeeeee-0000-0000-0000-0000000000f3',
        'eeeeeeee-0000-0000-0000-0000000000e1',
        'teaching-en-a1',
        'teaching-lesson-1',
        'Raccontare un episodio',
        'teaching-room-1',
        NOW() + INTERVAL '1 hour',
        60) $$,
  'A teacher can schedule a session for their student'
);

SELECT is(
  (SELECT teacher_id FROM public.teaching_sessions WHERE lesson_id = 'teaching-lesson-1'),
  'eeeeeeee-0000-0000-0000-0000000000f2'::UUID,
  'The teaching session author is stamped from auth.uid()'
);

SELECT is(
  (SELECT COUNT(*)::int FROM public.next_teaching_session()),
  1,
  'The teacher next-session RPC returns the scheduled session'
);

SELECT is(
  (SELECT student_name FROM public.next_teaching_session()),
  'Teaching Student',
  'The next-session RPC names the student'
);

SELECT is(
  (SELECT course_title FROM public.next_teaching_session()),
  'Teaching English A1',
  'The next-session RPC names the course'
);

SELECT is(
  (SELECT COUNT(*)::int FROM public.list_my_teaching_sessions()),
  1,
  'The teacher session list returns the session'
);

SELECT tests.teaching_authenticate_as('eeeeeeee-0000-0000-0000-0000000000f3'::UUID);

SELECT is(
  public.student_owns_enrollment('eeeeeeee-0000-0000-0000-0000000000e1'),
  true,
  'The student owns their enrollment'
);

SELECT is(
  (SELECT COUNT(*)::int FROM public.list_my_scheduled_sessions()),
  1,
  'The student upcoming-session strip returns the session'
);

SELECT is(
  (SELECT teacher_name FROM public.list_my_scheduled_sessions()),
  'Teaching Teacher',
  'The student strip names the teacher'
);

SELECT throws_ok(
  $$ INSERT INTO public.teaching_sessions
       (teacher_id, student_id, starts_at)
     VALUES
       ('eeeeeeee-0000-0000-0000-0000000000f2',
        'eeeeeeee-0000-0000-0000-0000000000f3',
        NOW() + INTERVAL '2 hours') $$,
  '42501',
  NULL,
  'A student cannot schedule a teaching session'
);

SELECT tests.teaching_authenticate_as('eeeeeeee-0000-0000-0000-0000000000f4'::UUID);

SELECT is(
  (SELECT COUNT(*)::int FROM public.teaching_sessions WHERE lesson_id = 'teaching-lesson-1'),
  0,
  'Another teacher cannot read the session'
);

SELECT throws_ok(
  $$ INSERT INTO public.teaching_sessions
       (student_id, starts_at)
     VALUES
       ('eeeeeeee-0000-0000-0000-0000000000f3',
        NOW() + INTERVAL '2 hours') $$,
  '42501',
  NULL,
  'A teacher cannot schedule a session for a student they do not teach'
);

SELECT tests.teaching_authenticate_as('eeeeeeee-0000-0000-0000-0000000000f5'::UUID);

SELECT is(
  public.student_owns_enrollment('eeeeeeee-0000-0000-0000-0000000000e1'),
  false,
  'Another student does not own the enrollment'
);

SELECT is(
  (SELECT COUNT(*)::int FROM public.list_my_scheduled_sessions()),
  0,
  'Another student does not see the session'
);

SELECT tests.teaching_authenticate_as('eeeeeeee-0000-0000-0000-0000000000f2'::UUID);

SELECT lives_ok(
  $$ UPDATE public.teaching_sessions
     SET status = 'completed'
     WHERE lesson_id = 'teaching-lesson-1' $$,
  'The teacher can complete the session'
);

SELECT is(
  (SELECT COUNT(*)::int FROM public.next_teaching_session()),
  0,
  'A completed session leaves the next-session RPC'
);

SELECT tests.teaching_authenticate_as('eeeeeeee-0000-0000-0000-0000000000f3'::UUID);

SELECT is(
  (SELECT COUNT(*)::int FROM public.list_my_scheduled_sessions()),
  0,
  'A completed session leaves the student upcoming strip'
);

SELECT tests.teaching_authenticate_as('eeeeeeee-0000-0000-0000-0000000000f1'::UUID);

SELECT is(
  (SELECT COUNT(*)::int FROM public.teaching_sessions WHERE lesson_id = 'teaching-lesson-1'),
  1,
  'The founder can read every teaching session'
);

SELECT * FROM finish();
ROLLBACK;
