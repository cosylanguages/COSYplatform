-- pgTAP: list_my_taught_lessons() reports only the caller's own taught lessons.
-- File: supabase/tests/taught_lessons.test.sql
BEGIN;

SELECT no_plan();

CREATE SCHEMA IF NOT EXISTS tests;
CREATE OR REPLACE FUNCTION tests.taught_authenticate_as(p_user_id UUID)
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
  ('cccccccc-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'taught-teacher@cosy.platform', '', NOW(), NOW(), NOW()),
  ('cccccccc-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'taught-student-a@cosy.platform', '', NOW(), NOW(), NOW()),
  ('cccccccc-0000-0000-0000-0000000000a3', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'taught-student-b@cosy.platform', '', NOW(), NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, role, display_name, language_access, course_level)
VALUES
  ('cccccccc-0000-0000-0000-0000000000a1', 'teacher', 'Taught Teacher', '{"en"}', 'a1'),
  ('cccccccc-0000-0000-0000-0000000000a2', 'student', 'Taught Student A', '{"en"}', 'a1'),
  ('cccccccc-0000-0000-0000-0000000000a3', 'student', 'Taught Student B', '{"en"}', 'a1')
ON CONFLICT (id) DO UPDATE
SET role = EXCLUDED.role,
    display_name = EXCLUDED.display_name,
    language_access = EXCLUDED.language_access,
    course_level = EXCLUDED.course_level;

INSERT INTO public.courses (id, language, cefr, course_type, title, description, total_lessons, is_public_preview)
VALUES ('taught-en-a1', 'en', 'a1', 'general', 'Taught English A1', 'Test', 3, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.enrollments (enrollment_id, student_id, course_id, status, valid_from)
VALUES ('cccccccc-0000-0000-0000-0000000000e3', 'cccccccc-0000-0000-0000-0000000000a3', 'taught-en-a1', 'active', CURRENT_DATE)
ON CONFLICT (student_id, course_id) DO NOTHING;

-- Student A was in the room for 'lesson-live' (the teacher too, with a different role).
-- Only student B was in the room for 'lesson-only-b'. Room 3 has no lesson set.
INSERT INTO public.classroom_sessions (session_id, room_id, host_id, course_id, lesson_id, status)
VALUES
  ('cccccccc-0000-0000-0000-0000000000b1', 'taught-room-1', 'cccccccc-0000-0000-0000-0000000000a1', 'taught-en-a1', 'lesson-live', 'ended'),
  ('cccccccc-0000-0000-0000-0000000000b2', 'taught-room-2', 'cccccccc-0000-0000-0000-0000000000a1', 'taught-en-a1', 'lesson-only-b', 'ended'),
  ('cccccccc-0000-0000-0000-0000000000b3', 'taught-room-3', 'cccccccc-0000-0000-0000-0000000000a1', 'taught-en-a1', '   ', 'ended');

INSERT INTO public.classroom_presence (session_id, user_id, role, status)
VALUES
  ('cccccccc-0000-0000-0000-0000000000b1', 'cccccccc-0000-0000-0000-0000000000a1', 'teacher', 'left'),
  ('cccccccc-0000-0000-0000-0000000000b1', 'cccccccc-0000-0000-0000-0000000000a2', 'student', 'left'),
  ('cccccccc-0000-0000-0000-0000000000b2', 'cccccccc-0000-0000-0000-0000000000a3', 'student', 'left'),
  ('cccccccc-0000-0000-0000-0000000000b3', 'cccccccc-0000-0000-0000-0000000000a2', 'student', 'left');

-- Student A: one lesson confirmed as completed, one still only scheduled, one cancelled.
INSERT INTO public.teaching_sessions (teacher_id, student_id, course_id, lesson_id, starts_at, status)
VALUES
  ('cccccccc-0000-0000-0000-0000000000a1', 'cccccccc-0000-0000-0000-0000000000a2', 'taught-en-a1', 'lesson-completed', NOW() - INTERVAL '3 days', 'completed'),
  ('cccccccc-0000-0000-0000-0000000000a1', 'cccccccc-0000-0000-0000-0000000000a2', 'taught-en-a1', 'lesson-scheduled', NOW() + INTERVAL '3 days', 'scheduled'),
  ('cccccccc-0000-0000-0000-0000000000a1', 'cccccccc-0000-0000-0000-0000000000a2', 'taught-en-a1', 'lesson-cancelled', NOW() - INTERVAL '2 days', 'cancelled');

-- Student B: a recap the teacher shared, and one that was never shared.
INSERT INTO public.lesson_recaps (student_id, enrollment_id, course_id, lesson_id, shared_at)
VALUES
  ('cccccccc-0000-0000-0000-0000000000a3', 'cccccccc-0000-0000-0000-0000000000e3', 'taught-en-a1', 'lesson-recap', NOW() - INTERVAL '1 day'),
  ('cccccccc-0000-0000-0000-0000000000a3', 'cccccccc-0000-0000-0000-0000000000e3', 'taught-en-a1', 'lesson-recap-draft', NULL);

-- The function is for signed-in users only.
SELECT is(has_function_privilege('anon', 'public.list_my_taught_lessons()', 'EXECUTE'), false, 'anonymous visitors cannot run it');
SELECT is(has_function_privilege('authenticated', 'public.list_my_taught_lessons()', 'EXECUTE'), true, 'signed-in users can run it');

SELECT tests.taught_authenticate_as('cccccccc-0000-0000-0000-0000000000a2'::UUID);

SELECT is(
  (SELECT array_agg(lesson_id ORDER BY lesson_id) FROM public.list_my_taught_lessons()),
  ARRAY['lesson-completed', 'lesson-live']::TEXT[],
  'student A sees the lesson they were in the room for and the one confirmed as completed'
);

SELECT is(
  (SELECT COUNT(*)::INT FROM public.list_my_taught_lessons() WHERE lesson_id IN ('lesson-scheduled', 'lesson-cancelled', 'lesson-only-b')),
  0,
  'a scheduled or cancelled lesson, or one only another student attended, is not taught'
);

SELECT is(
  (SELECT course_id FROM public.list_my_taught_lessons() WHERE lesson_id = 'lesson-live'),
  'taught-en-a1',
  'the course of the lesson comes with it'
);

SELECT tests.taught_authenticate_as('cccccccc-0000-0000-0000-0000000000a3'::UUID);

SELECT is(
  (SELECT array_agg(lesson_id ORDER BY lesson_id) FROM public.list_my_taught_lessons()),
  ARRAY['lesson-only-b', 'lesson-recap']::TEXT[],
  'student B sees the lesson they attended and the recap that was shared, not the draft recap'
);

SELECT is(
  (SELECT COUNT(*)::INT FROM public.list_my_taught_lessons() WHERE lesson_id IN ('lesson-live', 'lesson-completed')),
  0,
  'student B sees nothing of student A'
);

SELECT tests.taught_authenticate_as('cccccccc-0000-0000-0000-0000000000a1'::UUID);

SELECT is(
  (SELECT COUNT(*)::INT FROM public.list_my_taught_lessons()),
  0,
  'a teacher who only hosted the lessons is not reported as having been taught them'
);

SELECT * FROM finish();
ROLLBACK;
