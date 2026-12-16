-- pgTAP: teacher notes on a lesson session are private to the teacher (and the founder).
-- File: supabase/tests/private_session_notes.test.sql
BEGIN;

SELECT no_plan();

CREATE SCHEMA IF NOT EXISTS tests;
CREATE OR REPLACE FUNCTION tests.notes_authenticate_as(p_user_id UUID)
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
  ('aaaaaaaa-1111-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'notes-teacher-1@cosy.platform', '', NOW(), NOW(), NOW()),
  ('aaaaaaaa-1111-0000-0000-0000000000a2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'notes-teacher-2@cosy.platform', '', NOW(), NOW(), NOW()),
  ('aaaaaaaa-1111-0000-0000-0000000000a3', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'notes-student@cosy.platform', '', NOW(), NOW(), NOW()),
  ('aaaaaaaa-1111-0000-0000-0000000000a4', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'notes-founder@cosy.platform', '', NOW(), NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, role, display_name, language_access, course_level)
VALUES
  ('aaaaaaaa-1111-0000-0000-0000000000a1', 'teacher', 'Notes Teacher 1', '{"en"}', 'a1'),
  ('aaaaaaaa-1111-0000-0000-0000000000a2', 'teacher', 'Notes Teacher 2', '{"en"}', 'a1'),
  ('aaaaaaaa-1111-0000-0000-0000000000a3', 'student', 'Notes Student', '{"en"}', 'a1'),
  ('aaaaaaaa-1111-0000-0000-0000000000a4', 'founder', 'Notes Founder', '{"*"}', '*')
ON CONFLICT (id) DO UPDATE SET role = EXCLUDED.role, display_name = EXCLUDED.display_name;

INSERT INTO public.teacher_students (teacher_id, student_id, status)
VALUES ('aaaaaaaa-1111-0000-0000-0000000000a1', 'aaaaaaaa-1111-0000-0000-0000000000a3', 'active')
ON CONFLICT (teacher_id, student_id) DO UPDATE SET status = 'active';

INSERT INTO public.teaching_sessions (teaching_session_id, teacher_id, student_id, starts_at, status)
VALUES ('aaaaaaaa-1111-0000-0000-0000000000b1', 'aaaaaaaa-1111-0000-0000-0000000000a1', 'aaaaaaaa-1111-0000-0000-0000000000a3', NOW() - INTERVAL '1 day', 'completed');

SELECT hasnt_column('public', 'teaching_sessions', 'notes', 'the student-readable notes column is gone from teaching_sessions');
SELECT is(has_table_privilege('anon', 'public.teaching_session_notes', 'SELECT'), false, 'anonymous visitors cannot read session notes');
SELECT is(has_table_privilege('authenticated', 'public.teaching_session_notes', 'TRUNCATE'), false, 'a signed-in user cannot empty the notes table');

-- The teacher writes, reads, appends to and removes a note on their own session.
SELECT tests.notes_authenticate_as('aaaaaaaa-1111-0000-0000-0000000000a1'::UUID);

SELECT lives_ok(
  $$INSERT INTO public.teaching_session_notes (teaching_session_id, notes)
    VALUES ('aaaaaaaa-1111-0000-0000-0000000000b1', 'PRIVATE: parent called')$$,
  'a teacher can write a note on their own session'
);
SELECT is((SELECT author_id FROM public.teaching_session_notes), 'aaaaaaaa-1111-0000-0000-0000000000a1'::UUID, 'the author is stamped with the signed-in user');
SELECT is((SELECT notes FROM public.teaching_session_notes), 'PRIVATE: parent called', 'the teacher reads it back');

UPDATE public.teaching_session_notes SET notes = notes || E'\n\nSecond comment' WHERE teaching_session_id = 'aaaaaaaa-1111-0000-0000-0000000000b1';
SELECT is((SELECT notes FROM public.teaching_session_notes), E'PRIVATE: parent called\n\nSecond comment', 'the teacher can add to it');

SELECT throws_ok(
  $$INSERT INTO public.teaching_session_notes (teaching_session_id, notes) VALUES ('aaaaaaaa-1111-0000-0000-0000000000b1', '   ')$$,
  '23514', NULL, 'a blank note is refused'
);

-- Nobody else can see it.
SELECT tests.notes_authenticate_as('aaaaaaaa-1111-0000-0000-0000000000a3'::UUID);

SELECT is((SELECT COUNT(*)::INT FROM public.teaching_session_notes), 0, 'THE STUDENT CANNOT READ THE NOTE');
SELECT is((SELECT COUNT(*)::INT FROM public.teaching_sessions), 1, 'but the student can still see their own session');
SELECT throws_ok(
  $$INSERT INTO public.teaching_session_notes (teaching_session_id, notes) VALUES ('aaaaaaaa-1111-0000-0000-0000000000b1', 'student writing')$$,
  '42501', NULL, 'a student cannot write a note on their own session'
);
UPDATE public.teaching_session_notes SET notes = 'tampered';
DELETE FROM public.teaching_session_notes;

SELECT tests.notes_authenticate_as('aaaaaaaa-1111-0000-0000-0000000000a2'::UUID);

SELECT is((SELECT COUNT(*)::INT FROM public.teaching_session_notes), 0, 'another teacher cannot read it');
SELECT throws_ok(
  $$INSERT INTO public.teaching_session_notes (teaching_session_id, notes) VALUES ('aaaaaaaa-1111-0000-0000-0000000000b1', 'not my session')$$,
  '42501', NULL, 'another teacher cannot write a note on a session that is not theirs'
);

SELECT tests.notes_authenticate_as('aaaaaaaa-1111-0000-0000-0000000000a1'::UUID);

SELECT is((SELECT notes FROM public.teaching_session_notes), E'PRIVATE: parent called\n\nSecond comment', 'the note survived the student and the other teacher trying to change or delete it');

SELECT tests.notes_authenticate_as('aaaaaaaa-1111-0000-0000-0000000000a4'::UUID);

SELECT is((SELECT COUNT(*)::INT FROM public.teaching_session_notes), 1, 'the founder can read it');

SELECT * FROM finish();
ROLLBACK;
