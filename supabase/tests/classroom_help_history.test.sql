-- pgTAP: classroom help requests are persisted and move through a review.
-- File: supabase/tests/classroom_help_history.test.sql
BEGIN;

SELECT no_plan();

CREATE SCHEMA IF NOT EXISTS tests;
CREATE OR REPLACE FUNCTION tests.help_authenticate_as(p_user_id UUID)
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
  ('dddddddd-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'help-founder@cosy.platform', '', NOW(), NOW(), NOW()),
  ('dddddddd-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'help-teacher@cosy.platform', '', NOW(), NOW(), NOW()),
  ('dddddddd-0000-0000-0000-0000000000f3', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'help-student@cosy.platform', '', NOW(), NOW(), NOW()),
  ('dddddddd-0000-0000-0000-0000000000f4', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'help-other-teacher@cosy.platform', '', NOW(), NOW(), NOW()),
  ('dddddddd-0000-0000-0000-0000000000f5', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'help-other-student@cosy.platform', '', NOW(), NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, role, display_name, language_access, course_level)
VALUES
  ('dddddddd-0000-0000-0000-0000000000f1', 'founder', 'Help Founder', '{"*"}', '*'),
  ('dddddddd-0000-0000-0000-0000000000f2', 'teacher', 'Help Teacher', '{"en"}', 'a1'),
  ('dddddddd-0000-0000-0000-0000000000f3', 'student', 'Help Student', '{"en"}', 'a1'),
  ('dddddddd-0000-0000-0000-0000000000f4', 'teacher', 'Other Help Teacher', '{"fr"}', 'a1'),
  ('dddddddd-0000-0000-0000-0000000000f5', 'student', 'Other Help Student', '{"fr"}', 'a1')
ON CONFLICT (id) DO UPDATE
SET role = EXCLUDED.role,
    display_name = EXCLUDED.display_name,
    language_access = EXCLUDED.language_access,
    course_level = EXCLUDED.course_level;

INSERT INTO public.courses (id, language, cefr, course_type, title, description, total_lessons, is_public_preview)
VALUES
  ('help-en-a1', 'en', 'a1', 'general', 'Help English A1', 'Test', 1, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.teacher_languages (user_id, teacher_id, language)
VALUES ('dddddddd-0000-0000-0000-0000000000f2', 'dddddddd-0000-0000-0000-0000000000f2', 'en')
ON CONFLICT (user_id, language) DO NOTHING;

INSERT INTO public.enrollments (enrollment_id, student_id, course_id, status, valid_from)
VALUES ('dddddddd-0000-0000-0000-0000000000e1', 'dddddddd-0000-0000-0000-0000000000f3', 'help-en-a1', 'active', CURRENT_DATE)
ON CONFLICT (student_id, course_id) DO NOTHING;

INSERT INTO public.teacher_student_enrollments (teacher_id, enrollment_id, status)
SELECT
  'dddddddd-0000-0000-0000-0000000000f2',
  e.enrollment_id,
  'active'
FROM public.enrollments e
WHERE e.student_id = 'dddddddd-0000-0000-0000-0000000000f3'
  AND e.course_id = 'help-en-a1'
ON CONFLICT (teacher_id, enrollment_id) DO NOTHING;

SELECT tests.help_authenticate_as('dddddddd-0000-0000-0000-0000000000f2'::UUID);

SELECT lives_ok(
  $$ SELECT public.start_classroom_session(
       'help-room-1',
       'help-en-a1',
       'help-lesson-1',
       'Help lesson'
     ) $$,
  'The teacher starts the classroom'
);

SELECT tests.help_authenticate_as('dddddddd-0000-0000-0000-0000000000f3'::UUID);

SELECT lives_ok(
  $$ SELECT public.join_classroom_session('help-room-1') $$,
  'The student joins the classroom'
);

SELECT lives_ok(
  $$ SELECT public.request_classroom_help(
       (SELECT session_id FROM public.classroom_sessions WHERE room_id = 'help-room-1'),
       'I do not understand the past tense',
       '{"slide": 5}'::jsonb,
       'dddddddd-0000-0000-0000-0000000000e1'
     ) $$,
  'The student can request help'
);

SELECT is(
  (SELECT status FROM public.classroom_help_requests
   WHERE student_id = 'dddddddd-0000-0000-0000-0000000000f3'),
  'pending',
  'A new help request starts pending'
);

SELECT is(
  (SELECT course_id FROM public.classroom_help_requests
   WHERE student_id = 'dddddddd-0000-0000-0000-0000000000f3'),
  'help-en-a1',
  'The enrollment trigger fills the help course'
);

SELECT is(
  (SELECT COUNT(*)::int FROM public.classroom_help_requests
   WHERE student_id = 'dddddddd-0000-0000-0000-0000000000f3'),
  1,
  'The student can read their own help request'
);

SELECT throws_ok(
  $$ SELECT public.acknowledge_classroom_help(
       (SELECT help_id FROM public.classroom_help_requests
        WHERE student_id = 'dddddddd-0000-0000-0000-0000000000f3')
     ) $$,
  '42501',
  NULL,
  'A student cannot acknowledge their own help request'
);

SELECT tests.help_authenticate_as('dddddddd-0000-0000-0000-0000000000f5'::UUID);

SELECT is(
  (SELECT COUNT(*)::int FROM public.classroom_help_requests
   WHERE student_id = 'dddddddd-0000-0000-0000-0000000000f3'),
  0,
  'Another student cannot read the help request'
);

SELECT tests.help_authenticate_as('dddddddd-0000-0000-0000-0000000000f2'::UUID);

SELECT is(
  (SELECT COUNT(*)::int FROM public.list_session_help_requests(
     (SELECT session_id FROM public.classroom_sessions WHERE room_id = 'help-room-1')
   )),
  1,
  'The host can read the session help history'
);

SELECT is(
  (SELECT student_name FROM public.list_session_help_requests(
     (SELECT session_id FROM public.classroom_sessions WHERE room_id = 'help-room-1')
   )),
  'Help Student',
  'The help history names the student'
);

SELECT lives_ok(
  $$ SELECT public.acknowledge_classroom_help(
       (SELECT help_id FROM public.classroom_help_requests
        WHERE student_id = 'dddddddd-0000-0000-0000-0000000000f3')
     ) $$,
  'The host can acknowledge the help request'
);

SELECT is(
  (SELECT status FROM public.classroom_help_requests
   WHERE student_id = 'dddddddd-0000-0000-0000-0000000000f3'),
  'acknowledged',
  'Acknowledging moves the request forward'
);

SELECT is(
  (SELECT teacher_id FROM public.classroom_help_requests
   WHERE student_id = 'dddddddd-0000-0000-0000-0000000000f3'),
  'dddddddd-0000-0000-0000-0000000000f2'::UUID,
  'The acknowledging teacher is stamped'
);

SELECT isnt(
  (SELECT acknowledged_at FROM public.classroom_help_requests
   WHERE student_id = 'dddddddd-0000-0000-0000-0000000000f3'),
  NULL,
  'Acknowledging records the time'
);

SELECT lives_ok(
  $$ SELECT public.resolve_classroom_help(
       (SELECT help_id FROM public.classroom_help_requests
        WHERE student_id = 'dddddddd-0000-0000-0000-0000000000f3')
     ) $$,
  'The host can resolve the help request'
);

SELECT is(
  (SELECT status FROM public.classroom_help_requests
   WHERE student_id = 'dddddddd-0000-0000-0000-0000000000f3'),
  'resolved',
  'Resolving closes the request'
);

SELECT isnt(
  (SELECT resolved_at FROM public.classroom_help_requests
   WHERE student_id = 'dddddddd-0000-0000-0000-0000000000f3'),
  NULL,
  'Resolving records the time'
);

SELECT throws_ok(
  $$ UPDATE public.classroom_help_requests
     SET message = 'Changed by the teacher'
     WHERE student_id = 'dddddddd-0000-0000-0000-0000000000f3' $$,
  '42501',
  NULL,
  'The teacher cannot rewrite the student message'
);

SELECT tests.help_authenticate_as('dddddddd-0000-0000-0000-0000000000f3'::UUID);

SELECT throws_ok(
  $$ UPDATE public.classroom_help_requests
     SET status = 'cancelled'
     WHERE student_id = 'dddddddd-0000-0000-0000-0000000000f3' $$,
  '42501',
  NULL,
  'The student cannot cancel a resolved request'
);

SELECT lives_ok(
  $$ SELECT public.request_classroom_help(
       (SELECT session_id FROM public.classroom_sessions WHERE room_id = 'help-room-1'),
       'One more question'
     ) $$,
  'The student can open a second request'
);

SELECT lives_ok(
  $$ UPDATE public.classroom_help_requests
     SET status = 'cancelled'
     WHERE student_id = 'dddddddd-0000-0000-0000-0000000000f3'
       AND status = 'pending' $$,
  'The student can cancel their own pending request'
);

SELECT tests.help_authenticate_as('dddddddd-0000-0000-0000-0000000000f4'::UUID);

SELECT is(
  (SELECT COUNT(*)::int FROM public.list_session_help_requests(
     (SELECT session_id FROM public.classroom_sessions WHERE room_id = 'help-room-1')
   )),
  0,
  'A teacher outside the enrollment cannot read the help history'
);

SELECT tests.help_authenticate_as('dddddddd-0000-0000-0000-0000000000f1'::UUID);

SELECT is(
  (SELECT COUNT(*)::int FROM public.classroom_help_requests
   WHERE student_id = 'dddddddd-0000-0000-0000-0000000000f3'),
  2,
  'The founder can read every help request'
);

SELECT * FROM finish();
ROLLBACK;
