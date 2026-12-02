-- pgTAP: new enrollments and revocations keep teacher roster links current.
-- File: supabase/tests/teacher_student_enrollment_sync.test.sql
BEGIN;

SELECT no_plan();

CREATE SCHEMA IF NOT EXISTS tests;
CREATE OR REPLACE FUNCTION tests.enrollment_sync_authenticate_as(p_user_id UUID)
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
  ('dddddddd-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sync-founder@cosy.platform', '', NOW(), NOW(), NOW()),
  ('dddddddd-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sync-teacher@cosy.platform', '', NOW(), NOW(), NOW()),
  ('dddddddd-0000-0000-0000-0000000000f4', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sync-student@cosy.platform', '', NOW(), NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, role, display_name, language_access, course_level)
VALUES
  ('dddddddd-0000-0000-0000-0000000000f1', 'founder', 'Sync Founder', '{"*"}', '*'),
  ('dddddddd-0000-0000-0000-0000000000f2', 'teacher', 'Sync Teacher', '{"en"}', '*'),
  ('dddddddd-0000-0000-0000-0000000000f4', 'student', 'Sync Student', '{"en"}', 'a1')
ON CONFLICT (id) DO UPDATE
SET role = EXCLUDED.role,
    display_name = EXCLUDED.display_name,
    language_access = EXCLUDED.language_access,
    course_level = EXCLUDED.course_level;

INSERT INTO public.courses (id, language, cefr, course_type, title, description, total_lessons, is_public_preview)
VALUES
  ('sync-en-a1', 'en', 'a1', 'general', 'Sync English A1', 'Test', 1, false),
  ('sync-en-a2', 'en', 'a2', 'general', 'Sync English A2', 'Test', 1, false),
  ('sync-fr-a1', 'fr', 'a1', 'general', 'Sync French A1', 'Test', 1, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.teacher_languages (user_id, teacher_id, language)
VALUES ('dddddddd-0000-0000-0000-0000000000f2', 'dddddddd-0000-0000-0000-0000000000f2', 'en')
ON CONFLICT DO NOTHING;

SELECT tests.enrollment_sync_authenticate_as('dddddddd-0000-0000-0000-0000000000f1'::UUID);

INSERT INTO public.teacher_students (teacher_id, student_id, status)
VALUES ('dddddddd-0000-0000-0000-0000000000f2', 'dddddddd-0000-0000-0000-0000000000f4', 'active')
ON CONFLICT DO NOTHING;

SELECT is(
  (SELECT COUNT(*)::int FROM public.teacher_student_enrollments),
  0,
  'A teacher link creates no roster entry before the student has an enrollment'
);

INSERT INTO public.access_grants
  (user_id, student_id, course_id, course, valid_from)
VALUES
  ('dddddddd-0000-0000-0000-0000000000f4', 'dddddddd-0000-0000-0000-0000000000f4', 'sync-en-a1', 'sync-en-a1', CURRENT_DATE),
  ('dddddddd-0000-0000-0000-0000000000f4', 'dddddddd-0000-0000-0000-0000000000f4', 'sync-fr-a1', 'sync-fr-a1', CURRENT_DATE)
ON CONFLICT DO NOTHING;

SELECT is(
  (SELECT COUNT(*)::int FROM public.teacher_student_enrollments),
  1,
  'A new enrollment creates a roster entry only for the teacher who can teach it'
);

SELECT tests.enrollment_sync_authenticate_as('dddddddd-0000-0000-0000-0000000000f2'::UUID);

SELECT results_eq(
  $$ SELECT course_id FROM public.list_my_teaching_products() $$,
  ARRAY['sync-en-a1'],
  'The teacher sees the first enrollment as one teaching product'
);

SELECT tests.enrollment_sync_authenticate_as('dddddddd-0000-0000-0000-0000000000f1'::UUID);

INSERT INTO public.access_grants
  (user_id, student_id, course_id, course, valid_from)
VALUES
  ('dddddddd-0000-0000-0000-0000000000f4', 'dddddddd-0000-0000-0000-0000000000f4', 'sync-en-a2', 'sync-en-a2', CURRENT_DATE)
ON CONFLICT DO NOTHING;

SELECT is(
  (SELECT COUNT(*)::int FROM public.teacher_student_enrollments WHERE status = 'active'),
  2,
  'A later enrollment is added to the existing teacher roster'
);

SELECT tests.enrollment_sync_authenticate_as('dddddddd-0000-0000-0000-0000000000f2'::UUID);

SELECT results_eq(
  $$ SELECT course_id FROM public.list_my_teaching_products() ORDER BY course_id $$,
  ARRAY['sync-en-a1', 'sync-en-a2'],
  'The teaching-products RPC returns both active products'
);

SELECT tests.enrollment_sync_authenticate_as('dddddddd-0000-0000-0000-0000000000f1'::UUID);

UPDATE public.access_grants
SET revoked_at = NOW()
WHERE student_id = 'dddddddd-0000-0000-0000-0000000000f4'
  AND COALESCE(course_id, course) = 'sync-en-a2';

SELECT is(
  (SELECT COUNT(*)::int
   FROM public.teacher_student_enrollments tse
   JOIN public.enrollments e ON e.enrollment_id = tse.enrollment_id
   WHERE e.course_id = 'sync-en-a2'
     AND tse.status = 'active'),
  0,
  'Revoking a grant ends the matching teacher roster entry'
);

SELECT tests.enrollment_sync_authenticate_as('dddddddd-0000-0000-0000-0000000000f2'::UUID);

SELECT results_eq(
  $$ SELECT course_id FROM public.list_my_teaching_products() $$,
  ARRAY['sync-en-a1'],
  'The revoked product disappears from the teaching-products RPC'
);

SELECT * FROM finish();
ROLLBACK;
