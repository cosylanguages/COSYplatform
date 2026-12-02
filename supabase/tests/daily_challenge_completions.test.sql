-- pgTAP: daily challenge completions are student-owned and teacher-readable.
-- File: supabase/tests/daily_challenge_completions.test.sql

BEGIN;

SELECT no_plan();

SELECT has_table('public', 'daily_challenge_completions', 'daily_challenge_completions exists');
SELECT has_column('public', 'daily_challenge_completions', 'student_id', 'completion has a student');
SELECT has_column('public', 'daily_challenge_completions', 'challenge_date', 'completion has a date');
SELECT has_column('public', 'daily_challenge_completions', 'selection_key', 'completion has a product key');
SELECT has_column('public', 'daily_challenge_completions', 'card_id', 'completion has a card id');

CREATE SCHEMA IF NOT EXISTS tests;
CREATE OR REPLACE FUNCTION tests.daily_authenticate_as(p_user_id UUID)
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
  ('da110000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'daily-founder@cosy.platform', '', NOW(), NOW(), NOW()),
  ('da110000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'daily-teacher@cosy.platform', '', NOW(), NOW(), NOW()),
  ('da110000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'daily-other-teacher@cosy.platform', '', NOW(), NOW(), NOW()),
  ('da110000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'daily-student@cosy.platform', '', NOW(), NOW(), NOW()),
  ('da110000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'daily-other-student@cosy.platform', '', NOW(), NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, role, display_name, language_access, course_level)
VALUES
  ('da110000-0000-0000-0000-000000000001', 'founder', 'Daily Founder', '{"*"}', '*'),
  ('da110000-0000-0000-0000-000000000002', 'teacher', 'Daily Teacher', '{"en"}', '*'),
  ('da110000-0000-0000-0000-000000000003', 'teacher', 'Daily Other Teacher', '{"en"}', '*'),
  ('da110000-0000-0000-0000-000000000004', 'student', 'Daily Student', '{"en"}', 'b1'),
  ('da110000-0000-0000-0000-000000000005', 'student', 'Daily Other Student', '{"en"}', 'b1')
ON CONFLICT (id) DO UPDATE
SET role = EXCLUDED.role,
    display_name = EXCLUDED.display_name,
    language_access = EXCLUDED.language_access,
    course_level = EXCLUDED.course_level;

INSERT INTO public.teacher_students (teacher_id, student_id, status)
VALUES ('da110000-0000-0000-0000-000000000002', 'da110000-0000-0000-0000-000000000004', 'active')
ON CONFLICT DO NOTHING;

SELECT tests.daily_authenticate_as('da110000-0000-0000-0000-000000000004'::UUID);

SELECT lives_ok(
  $$ INSERT INTO public.daily_challenge_completions
       (student_id, challenge_date, selection_key, slot, card_id, language, course, level, title)
     VALUES
       ('da110000-0000-0000-0000-000000000004', CURRENT_DATE, 'en|b1-b2|general|', 0,
        'en:general:speaking:test', 'en', 'general', 'b1', 'Daily test card') $$,
  'Student can record their own completion'
);

SELECT throws_ok(
  $$ INSERT INTO public.daily_challenge_completions
       (student_id, challenge_date, selection_key, slot, card_id, language, course, level, title)
     VALUES
       ('da110000-0000-0000-0000-000000000005', CURRENT_DATE, 'en|b1-b2|general|', 0,
        'en:general:speaking:test', 'en', 'general', 'b1', 'Other student card') $$,
  '42501',
  NULL,
  'Student cannot record a completion for another student'
);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.daily_challenge_completions
     WHERE student_id = 'da110000-0000-0000-0000-000000000004' $$,
  ARRAY[1],
  'Student can read their own completion'
);

SELECT tests.daily_authenticate_as('da110000-0000-0000-0000-000000000002'::UUID);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.daily_challenge_completions
     WHERE student_id = 'da110000-0000-0000-0000-000000000004' $$,
  ARRAY[1],
  'Linked teacher can read the completion'
);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.daily_challenge_completions
     WHERE student_id = 'da110000-0000-0000-0000-000000000005' $$,
  ARRAY[0],
  'Teacher cannot read an unlinked student completion'
);

SELECT throws_ok(
  $$ INSERT INTO public.daily_challenge_completions
       (student_id, challenge_date, selection_key, slot, card_id, language, course, level, title)
     VALUES
       ('da110000-0000-0000-0000-000000000004', CURRENT_DATE, 'en|b1-b2|general|', 1,
        'en:general:writing:test', 'en', 'general', 'b1', 'Teacher card') $$,
  '42501',
  NULL,
  'Teacher cannot write a completion'
);

SELECT tests.daily_authenticate_as('da110000-0000-0000-0000-000000000003'::UUID);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.daily_challenge_completions
     WHERE student_id = 'da110000-0000-0000-0000-000000000004' $$,
  ARRAY[0],
  'Unlinked teacher sees no completion'
);

SELECT tests.daily_authenticate_as('da110000-0000-0000-0000-000000000001'::UUID);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.daily_challenge_completions $$,
  ARRAY[1],
  'Founder can read all completions'
);

SELECT tests.daily_authenticate_as('da110000-0000-0000-0000-000000000004'::UUID);

SELECT lives_ok(
  $$ DELETE FROM public.daily_challenge_completions
     WHERE student_id = 'da110000-0000-0000-0000-000000000004' $$,
  'Student can undo their own completion'
);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.daily_challenge_completions
     WHERE student_id = 'da110000-0000-0000-0000-000000000004' $$,
  ARRAY[0],
  'Undo removes the completion'
);

SELECT * FROM finish();

ROLLBACK;
