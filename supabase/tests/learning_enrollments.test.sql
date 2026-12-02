-- pgTAP: enrollment rows are created from grants and isolated per student.
-- File: supabase/tests/learning_enrollments.test.sql
BEGIN;

SELECT no_plan();

CREATE SCHEMA IF NOT EXISTS tests;
CREATE OR REPLACE FUNCTION tests.enrollment_authenticate_as(p_user_id UUID)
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
  ('aaaaaaaa-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'enroll-founder@cosy.platform', '', NOW(), NOW(), NOW()),
  ('aaaaaaaa-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'enroll-student@cosy.platform', '', NOW(), NOW(), NOW()),
  ('aaaaaaaa-0000-0000-0000-0000000000f3', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'enroll-other@cosy.platform', '', NOW(), NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, role, display_name, language_access, course_level)
VALUES
  ('aaaaaaaa-0000-0000-0000-0000000000f1', 'founder', 'Enrollment Founder', '{"*"}', '*'),
  ('aaaaaaaa-0000-0000-0000-0000000000f2', 'student', 'Enrollment Student', '{"en"}', 'a1'),
  ('aaaaaaaa-0000-0000-0000-0000000000f3', 'student', 'Other Enrollment Student', '{"fr"}', 'a1')
ON CONFLICT (id) DO UPDATE
SET role = EXCLUDED.role,
    display_name = EXCLUDED.display_name,
    language_access = EXCLUDED.language_access,
    course_level = EXCLUDED.course_level;

INSERT INTO public.courses (id, language, cefr, course_type, title, description, total_lessons, is_public_preview)
VALUES
  ('enrollment-en-a1', 'en', 'a1', 'general', 'Enrollment English A1', 'Test', 1, false),
  ('enrollment-fr-a1', 'fr', 'a1', 'general', 'Enrollment French A1', 'Test', 1, false)
ON CONFLICT (id) DO NOTHING;

SELECT tests.enrollment_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000f1'::UUID);

SELECT lives_ok(
  $$ INSERT INTO public.access_grants
       (user_id, student_id, course_id, course, valid_from, valid_until)
     VALUES
       ('aaaaaaaa-0000-0000-0000-0000000000f2',
        'aaaaaaaa-0000-0000-0000-0000000000f2',
        'enrollment-en-a1',
        'enrollment-en-a1',
        CURRENT_DATE,
        CURRENT_DATE + 30) $$,
  'A founder grant creates the student enrollment'
);

SELECT is(
  (SELECT status FROM public.enrollments
   WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000f2'
     AND course_id = 'enrollment-en-a1'),
  'active',
  'The enrollment starts active'
);

SELECT is(
  (SELECT source_grant_id IS NOT NULL FROM public.enrollments
   WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000f2'
     AND course_id = 'enrollment-en-a1'),
  true,
  'The enrollment points back at the grant that created it'
);

SELECT tests.enrollment_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000f2'::UUID);

SELECT is(
  public.has_active_enrollment('enrollment-en-a1'),
  true,
  'The student has an active enrollment in the granted course'
);

SELECT results_eq(
  $$ SELECT course_id FROM public.list_my_active_enrollments() $$,
  ARRAY['enrollment-en-a1'],
  'The student RPC returns the active enrollment'
);

SELECT is(
  (SELECT COUNT(*)::int FROM public.enrollments
   WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000f2'),
  1,
  'The student can read only their own enrollment'
);

SELECT tests.enrollment_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000f3'::UUID);

SELECT is(
  (SELECT COUNT(*)::int FROM public.enrollments
   WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000f2'),
  0,
  'Another student cannot read the enrollment'
);

SELECT is(
  public.has_active_enrollment('enrollment-en-a1'),
  false,
  'Another student does not inherit the enrollment'
);

SELECT tests.enrollment_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000f1'::UUID);

SELECT lives_ok(
  $$ UPDATE public.access_grants
     SET revoked_at = NOW()
     WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000f2'
       AND course_id = 'enrollment-en-a1' $$,
  'The founder can revoke the grant'
);

SELECT is(
  (SELECT status FROM public.enrollments
   WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000f2'
     AND course_id = 'enrollment-en-a1'),
  'revoked',
  'Revoking the grant closes the enrollment'
);

SELECT tests.enrollment_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000f2'::UUID);

SELECT is(
  public.has_active_enrollment('enrollment-en-a1'),
  false,
  'A revoked enrollment is no longer active'
);

SELECT results_eq(
  $$ SELECT course_id FROM public.list_my_active_enrollments() $$,
  ARRAY[]::TEXT[],
  'The student RPC drops the revoked enrollment'
);

SELECT tests.enrollment_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000f1'::UUID);

SELECT lives_ok(
  $$ UPDATE public.access_grants
     SET revoked_at = NULL,
         valid_from = CURRENT_DATE,
         valid_until = CURRENT_DATE + 60
     WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000f2'
       AND course_id = 'enrollment-en-a1' $$,
  'The founder can reactivate the grant'
);

SELECT is(
  (SELECT status FROM public.enrollments
   WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000f2'
     AND course_id = 'enrollment-en-a1'),
  'active',
  'Reactivation restores the same enrollment'
);

SELECT tests.enrollment_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000f2'::UUID);

SELECT results_eq(
  $$ SELECT course_id FROM public.list_my_active_enrollments() $$,
  ARRAY['enrollment-en-a1'],
  'The reactivated enrollment appears in the student RPC'
);

SELECT * FROM finish();
ROLLBACK;
