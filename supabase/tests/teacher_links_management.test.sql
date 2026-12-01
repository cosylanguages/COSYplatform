-- pgTAP: founder-managed teacher <-> student links.
-- File: supabase/tests/teacher_links_management.test.sql
BEGIN;

SELECT plan(5);

CREATE SCHEMA IF NOT EXISTS tests;
CREATE OR REPLACE FUNCTION tests.teacher_links_authenticate_as(p_user_id UUID)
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
  ('bbbbbbbb-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'links-founder@cosy.platform', '', NOW(), NOW(), NOW()),
  ('bbbbbbbb-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'links-teacher@cosy.platform', '', NOW(), NOW(), NOW()),
  ('bbbbbbbb-0000-0000-0000-0000000000f3', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'links-other-teacher@cosy.platform', '', NOW(), NOW(), NOW()),
  ('bbbbbbbb-0000-0000-0000-0000000000f4', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'links-student@cosy.platform', '', NOW(), NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, role, display_name, language_access, course_level)
VALUES
  ('bbbbbbbb-0000-0000-0000-0000000000f1', 'founder', 'Links Founder', '{"*"}', '*'),
  ('bbbbbbbb-0000-0000-0000-0000000000f2', 'teacher', 'Linked Teacher', '{"en"}', '*'),
  ('bbbbbbbb-0000-0000-0000-0000000000f3', 'teacher', 'Other Teacher', '{"en"}', '*'),
  ('bbbbbbbb-0000-0000-0000-0000000000f4', 'student', 'Linked Student', '{"en"}', 'a1')
ON CONFLICT (id) DO UPDATE
SET role = EXCLUDED.role,
    display_name = EXCLUDED.display_name,
    language_access = EXCLUDED.language_access,
    course_level = EXCLUDED.course_level;

SELECT tests.teacher_links_authenticate_as('bbbbbbbb-0000-0000-0000-0000000000f1'::UUID);

SELECT results_eq(
  $$ INSERT INTO public.teacher_students (teacher_id, student_id, status)
     VALUES ('bbbbbbbb-0000-0000-0000-0000000000f2',
             'bbbbbbbb-0000-0000-0000-0000000000f4',
             'active')
     RETURNING status $$,
  ARRAY['active'],
  'Founder can link a teacher to a student'
);

SELECT tests.teacher_links_authenticate_as('bbbbbbbb-0000-0000-0000-0000000000f2'::UUID);

SELECT is(
  (SELECT COUNT(*)::int FROM public.teacher_students
   WHERE student_id = 'bbbbbbbb-0000-0000-0000-0000000000f4'),
  1,
  'The linked teacher can read the student link'
);

SELECT tests.teacher_links_authenticate_as('bbbbbbbb-0000-0000-0000-0000000000f4'::UUID);

SELECT is(
  (SELECT COUNT(*)::int FROM public.teacher_students
   WHERE teacher_id = 'bbbbbbbb-0000-0000-0000-0000000000f2'),
  1,
  'The linked student can read the teacher link'
);

SELECT tests.teacher_links_authenticate_as('bbbbbbbb-0000-0000-0000-0000000000f3'::UUID);

SELECT is(
  (SELECT COUNT(*)::int FROM public.teacher_students),
  0,
  'An unlinked teacher cannot read the link'
);

SELECT tests.teacher_links_authenticate_as('bbbbbbbb-0000-0000-0000-0000000000f1'::UUID);

SELECT results_eq(
  $$ WITH removed AS (
       DELETE FROM public.teacher_students
       WHERE teacher_id = 'bbbbbbbb-0000-0000-0000-0000000000f2'
         AND student_id = 'bbbbbbbb-0000-0000-0000-0000000000f4'
       RETURNING student_id
     )
     SELECT COUNT(*)::int FROM removed $$,
  ARRAY[1],
  'Founder can unlink a teacher and student'
);

SELECT * FROM finish();
ROLLBACK;
