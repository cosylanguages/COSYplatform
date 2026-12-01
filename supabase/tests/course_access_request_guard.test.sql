-- pgTAP: a student may withdraw a pending request, but cannot rewrite it.
-- File: supabase/tests/course_access_request_guard.test.sql
BEGIN;

SELECT no_plan();

CREATE SCHEMA IF NOT EXISTS tests;
CREATE OR REPLACE FUNCTION tests.course_request_guard_authenticate_as(p_user_id UUID)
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
  ('aaaaaaaa-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'guard-founder@cosy.platform', '', NOW(), NOW(), NOW()),
  ('aaaaaaaa-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'guard-student@cosy.platform', '', NOW(), NOW(), NOW()),
  ('aaaaaaaa-0000-0000-0000-0000000000d3', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'guard-other@cosy.platform', '', NOW(), NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, role, display_name, language_access, course_level)
VALUES
  ('aaaaaaaa-0000-0000-0000-0000000000d1', 'founder', 'Guard Founder', '{"*"}', '*'),
  ('aaaaaaaa-0000-0000-0000-0000000000d2', 'student', 'Guard Student', '{"en"}', 'a1'),
  ('aaaaaaaa-0000-0000-0000-0000000000d3', 'student', 'Other Guard Student', '{"en"}', 'a1')
ON CONFLICT (id) DO UPDATE
SET role = EXCLUDED.role,
    display_name = EXCLUDED.display_name,
    language_access = EXCLUDED.language_access,
    course_level = EXCLUDED.course_level;

INSERT INTO public.courses (id, language, cefr, course_type, title, description, total_lessons, is_public_preview)
VALUES
  ('guard-en-a1', 'en', 'a1', 'general', 'Guard request A1', 'Test', 1, false),
  ('guard-en-a2', 'en', 'a2', 'general', 'Guard request A2', 'Test', 1, false)
ON CONFLICT (id) DO NOTHING;

DELETE FROM public.course_access_requests
WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000d2';

SELECT tests.course_request_guard_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000d2'::UUID);

INSERT INTO public.course_access_requests
  (student_id, course_id, note, status, reviewed_at, reviewed_by, review_note)
VALUES
  ('aaaaaaaa-0000-0000-0000-0000000000d2', 'guard-en-a1', 'original note', 'approved', NOW(), 'aaaaaaaa-0000-0000-0000-0000000000d1', 'forged review');

SELECT is(
  (SELECT status FROM public.course_access_requests WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000d2'),
  'pending',
  'A student insert is forced back to pending'
);

SELECT is(
  (SELECT reviewed_by FROM public.course_access_requests WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000d2'),
  NULL::UUID,
  'A student insert cannot set the reviewer'
);

SELECT is(
  (SELECT note FROM public.course_access_requests WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000d2'),
  'original note',
  'A student insert keeps the note'
);

UPDATE public.course_access_requests
SET status = 'cancelled',
    note = 'forged note',
    course_id = 'guard-en-a2',
    student_id = 'aaaaaaaa-0000-0000-0000-0000000000d3',
    reviewed_at = NOW(),
    reviewed_by = 'aaaaaaaa-0000-0000-0000-0000000000d1',
    review_note = 'forged review'
WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000d2'
  AND course_id = 'guard-en-a1';

SELECT is(
  (SELECT status FROM public.course_access_requests WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000d2'),
  'cancelled',
  'A student can withdraw a pending request'
);

SELECT is(
  (SELECT note FROM public.course_access_requests WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000d2'),
  'original note',
  'A student cannot rewrite the note while withdrawing'
);

SELECT is(
  (SELECT course_id FROM public.course_access_requests WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000d2'),
  'guard-en-a1',
  'A student cannot move the request to another course'
);

SELECT is(
  (SELECT student_id FROM public.course_access_requests WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000d2'),
  'aaaaaaaa-0000-0000-0000-0000000000d2'::UUID,
  'A student cannot move the request to another student'
);

SELECT is(
  (SELECT reviewed_by FROM public.course_access_requests WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000d2'),
  NULL::UUID,
  'A student cannot forge the reviewer while withdrawing'
);

SELECT is(
  (SELECT reviewed_at FROM public.course_access_requests WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000d2'),
  NULL::TIMESTAMPTZ,
  'A student cannot forge the review time while withdrawing'
);

INSERT INTO public.course_access_requests (student_id, course_id, note)
VALUES ('aaaaaaaa-0000-0000-0000-0000000000d2', 'guard-en-a2', 'second request');

SELECT throws_ok(
  $$ UPDATE public.course_access_requests
     SET status = 'approved'
     WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000d2'
       AND course_id = 'guard-en-a2' $$,
  '42501',
  NULL,
  'A student cannot approve a request'
);

SELECT tests.course_request_guard_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000d1'::UUID);

UPDATE public.course_access_requests
SET status = 'declined', review_note = 'not yet'
WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000d2'
  AND course_id = 'guard-en-a2';

SELECT is(
  (SELECT reviewed_by FROM public.course_access_requests WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000d2' AND course_id = 'guard-en-a2'),
  'aaaaaaaa-0000-0000-0000-0000000000d1'::UUID,
  'A founder review still stamps the reviewer'
);

SELECT is(
  (SELECT review_note FROM public.course_access_requests WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000d2' AND course_id = 'guard-en-a2'),
  'not yet',
  'A founder review still writes the note'
);

SELECT * FROM finish();
ROLLBACK;
