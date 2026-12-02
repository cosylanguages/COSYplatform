-- pgTAP: live classroom sessions and presence feed the founder live floor.
-- File: supabase/tests/classroom_live_presence.test.sql
BEGIN;

SELECT no_plan();

CREATE SCHEMA IF NOT EXISTS tests;
CREATE OR REPLACE FUNCTION tests.presence_authenticate_as(p_user_id UUID)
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
  ('cccccccc-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'presence-founder@cosy.platform', '', NOW(), NOW(), NOW()),
  ('cccccccc-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'presence-teacher@cosy.platform', '', NOW(), NOW(), NOW()),
  ('cccccccc-0000-0000-0000-0000000000f3', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'presence-student@cosy.platform', '', NOW(), NOW(), NOW()),
  ('cccccccc-0000-0000-0000-0000000000f4', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'presence-other-teacher@cosy.platform', '', NOW(), NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, role, display_name, language_access, course_level)
VALUES
  ('cccccccc-0000-0000-0000-0000000000f1', 'founder', 'Presence Founder', '{"*"}', '*'),
  ('cccccccc-0000-0000-0000-0000000000f2', 'teacher', 'Presence Teacher', '{"en"}', 'a1'),
  ('cccccccc-0000-0000-0000-0000000000f3', 'student', 'Presence Student', '{"en"}', 'a1'),
  ('cccccccc-0000-0000-0000-0000000000f4', 'teacher', 'Other Presence Teacher', '{"fr"}', 'a1')
ON CONFLICT (id) DO UPDATE
SET role = EXCLUDED.role,
    display_name = EXCLUDED.display_name,
    language_access = EXCLUDED.language_access,
    course_level = EXCLUDED.course_level;

INSERT INTO public.courses (id, language, cefr, course_type, title, description, total_lessons, is_public_preview)
VALUES
  ('presence-en-a1', 'en', 'a1', 'general', 'Presence English A1', 'Test', 1, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.teacher_languages (user_id, teacher_id, language)
VALUES ('cccccccc-0000-0000-0000-0000000000f2', 'cccccccc-0000-0000-0000-0000000000f2', 'en')
ON CONFLICT (user_id, language) DO NOTHING;

CREATE TEMP TABLE presence_session (session_id UUID);
GRANT SELECT, INSERT ON presence_session TO authenticated;

SELECT tests.presence_authenticate_as('cccccccc-0000-0000-0000-0000000000f2'::UUID);

SELECT lives_ok(
  $$ INSERT INTO presence_session
     SELECT public.start_classroom_session(
       'presence-room-1',
       'presence-en-a1',
       'presence-lesson-1',
       'Presence lesson',
       'jitsi',
       10
     ) $$,
  'A teacher can start a classroom session'
);

SELECT is(
  (SELECT status FROM public.classroom_sessions WHERE room_id = 'presence-room-1'),
  'live',
  'The session starts live'
);

SELECT is(
  (SELECT host_id FROM public.classroom_sessions WHERE room_id = 'presence-room-1'),
  'cccccccc-0000-0000-0000-0000000000f2'::UUID,
  'The session records the host'
);

SELECT is(
  (SELECT role FROM public.classroom_presence
   WHERE session_id = (SELECT session_id FROM presence_session)
     AND user_id = 'cccccccc-0000-0000-0000-0000000000f2'),
  'teacher',
  'The host presence row is a teacher'
);

SELECT tests.presence_authenticate_as('cccccccc-0000-0000-0000-0000000000f3'::UUID);

SELECT lives_ok(
  $$ SELECT public.join_classroom_session('presence-room-1') $$,
  'A student can join the live classroom'
);

SELECT is(
  (SELECT role FROM public.classroom_presence
   WHERE session_id = (SELECT session_id FROM presence_session)
     AND user_id = 'cccccccc-0000-0000-0000-0000000000f3'),
  'student',
  'The student presence row is a student'
);

SELECT lives_ok(
  $$ SELECT public.heartbeat_classroom_session(
       (SELECT session_id FROM presence_session)
     ) $$,
  'A participant can send a heartbeat'
);

SELECT is(
  (SELECT COUNT(*)::int FROM public.list_session_participants(
     (SELECT session_id FROM presence_session)
   )),
  2,
  'A participant can read the session roster'
);

SELECT tests.presence_authenticate_as('cccccccc-0000-0000-0000-0000000000f1'::UUID);

SELECT is(
  (SELECT participant_count FROM public.list_live_rooms() WHERE room_id = 'presence-room-1'),
  2,
  'The founder live floor counts both participants'
);

SELECT is(
  (SELECT teacher_count FROM public.list_live_rooms() WHERE room_id = 'presence-room-1'),
  1,
  'The founder live floor counts the teacher'
);

SELECT is(
  (SELECT student_count FROM public.list_live_rooms() WHERE room_id = 'presence-room-1'),
  1,
  'The founder live floor counts the student'
);

SELECT is(
  (SELECT course_title FROM public.list_live_rooms() WHERE room_id = 'presence-room-1'),
  'Presence English A1',
  'The founder live floor names the course'
);

SELECT tests.presence_authenticate_as('cccccccc-0000-0000-0000-0000000000f4'::UUID);

SELECT is(
  (SELECT COUNT(*)::int FROM public.list_live_rooms() WHERE room_id = 'presence-room-1'),
  0,
  'A teacher who does not host the room cannot see it on the live floor'
);

SELECT throws_ok(
  $$ SELECT public.end_classroom_session(
       (SELECT session_id FROM presence_session)
     ) $$,
  '42501',
  NULL,
  'A teacher who does not host the room cannot end it'
);

SELECT tests.presence_authenticate_as('cccccccc-0000-0000-0000-0000000000f3'::UUID);

SELECT lives_ok(
  $$ SELECT public.leave_classroom_session(
       (SELECT session_id FROM presence_session)
     ) $$,
  'A student can leave the classroom'
);

SELECT is(
  (SELECT status FROM public.classroom_presence
   WHERE session_id = (SELECT session_id FROM presence_session)
     AND user_id = 'cccccccc-0000-0000-0000-0000000000f3'),
  'left',
  'Leaving marks the student presence left'
);

SELECT tests.presence_authenticate_as('cccccccc-0000-0000-0000-0000000000f2'::UUID);

SELECT lives_ok(
  $$ SELECT public.leave_classroom_session(
       (SELECT session_id FROM presence_session)
     ) $$,
  'The host can leave the classroom'
);

SELECT is(
  (SELECT status FROM public.classroom_sessions WHERE room_id = 'presence-room-1'),
  'ended',
  'The host leaving ends the session'
);

SELECT tests.presence_authenticate_as('cccccccc-0000-0000-0000-0000000000f1'::UUID);

SELECT is(
  (SELECT COUNT(*)::int FROM public.list_live_rooms() WHERE room_id = 'presence-room-1'),
  0,
  'An ended session leaves the founder live floor'
);

SELECT throws_ok(
  $$ SELECT public.join_classroom_session('missing-presence-room') $$,
  'P0001',
  NULL,
  'Joining a room with no live session is refused'
);

SELECT * FROM finish();
ROLLBACK;
