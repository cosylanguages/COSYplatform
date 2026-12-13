-- pgTAP: teacher content scopes and enrollment-scoped student access.
-- File: supabase/tests/teacher_course_scopes.test.sql
BEGIN;

SELECT no_plan();

CREATE SCHEMA IF NOT EXISTS tests;
CREATE OR REPLACE FUNCTION tests.teacher_scope_authenticate_as(p_user_id UUID)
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
  ('cccccccc-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'scope-founder@cosy.platform', '', NOW(), NOW(), NOW()),
  ('cccccccc-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'scope-teacher@cosy.platform', '', NOW(), NOW(), NOW()),
  ('cccccccc-0000-0000-0000-0000000000f3', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'scope-other-teacher@cosy.platform', '', NOW(), NOW(), NOW()),
  ('cccccccc-0000-0000-0000-0000000000f4', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'scope-student@cosy.platform', '', NOW(), NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, role, display_name, language_access, course_level)
VALUES
  ('cccccccc-0000-0000-0000-0000000000f1', 'founder', 'Scope Founder', '{"*"}', '*'),
  ('cccccccc-0000-0000-0000-0000000000f2', 'teacher', 'Language Teacher', '{"en"}', '*'),
  ('cccccccc-0000-0000-0000-0000000000f3', 'teacher', 'Narrow Teacher', '{"en"}', 'a2'),
  ('cccccccc-0000-0000-0000-0000000000f4', 'student', 'Scope Student', '{"en"}', 'a1')
ON CONFLICT (id) DO UPDATE
SET role = EXCLUDED.role,
    display_name = EXCLUDED.display_name,
    language_access = EXCLUDED.language_access,
    course_level = EXCLUDED.course_level;

INSERT INTO public.courses (id, language, cefr, course_type, title, description, total_lessons, is_public_preview)
VALUES
  ('scope-en-a1', 'en', 'a1', 'general', 'Scope English A1', 'Test', 1, false),
  ('scope-en-a2', 'en', 'a2', 'general', 'Scope English A2', 'Test', 1, false),
  ('scope-fr-a1', 'fr', 'a1', 'general', 'Scope French A1', 'Test', 1, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.teacher_languages (user_id, teacher_id, language)
VALUES ('cccccccc-0000-0000-0000-0000000000f2', 'cccccccc-0000-0000-0000-0000000000f2', 'en')
ON CONFLICT DO NOTHING;

SELECT tests.teacher_scope_authenticate_as('cccccccc-0000-0000-0000-0000000000f1'::UUID);

INSERT INTO public.teacher_course_scopes (teacher_id, language, level_min, level_max)
VALUES ('cccccccc-0000-0000-0000-0000000000f3', 'en', 'a2', 'a2')
ON CONFLICT DO NOTHING;

INSERT INTO public.access_grants
  (user_id, student_id, course_id, course, valid_from)
VALUES
  ('cccccccc-0000-0000-0000-0000000000f4', 'cccccccc-0000-0000-0000-0000000000f4', 'scope-en-a1', 'scope-en-a1', CURRENT_DATE),
  ('cccccccc-0000-0000-0000-0000000000f4', 'cccccccc-0000-0000-0000-0000000000f4', 'scope-fr-a1', 'scope-fr-a1', CURRENT_DATE)
ON CONFLICT DO NOTHING;

SELECT is(
  public.teacher_can_access_course('scope-en-a1', 'cccccccc-0000-0000-0000-0000000000f2'::UUID),
  true,
  'A language assignment still opens every course in that language'
);

SELECT is(
  public.teacher_can_access_course('scope-fr-a1', 'cccccccc-0000-0000-0000-0000000000f2'::UUID),
  false,
  'A language assignment does not open another language'
);

SELECT is(
  public.teacher_can_access_course('scope-en-a1', 'cccccccc-0000-0000-0000-0000000000f3'::UUID),
  false,
  'A narrow A2 scope does not open A1'
);

SELECT is(
  public.teacher_can_access_course('scope-en-a2', 'cccccccc-0000-0000-0000-0000000000f3'::UUID),
  true,
  'A narrow A2 scope opens A2'
);

INSERT INTO public.teacher_students (teacher_id, student_id, status)
VALUES ('cccccccc-0000-0000-0000-0000000000f2', 'cccccccc-0000-0000-0000-0000000000f4', 'active')
ON CONFLICT DO NOTHING;

INSERT INTO public.teacher_student_enrollments (teacher_id, enrollment_id)
SELECT 'cccccccc-0000-0000-0000-0000000000f2', e.enrollment_id
FROM public.enrollments e
WHERE e.student_id = 'cccccccc-0000-0000-0000-0000000000f4'
  AND e.course_id = 'scope-en-a1'
ON CONFLICT DO NOTHING;

SELECT is(
  (SELECT public.teacher_can_view_enrollment(
     (SELECT enrollment_id FROM public.enrollments
      WHERE student_id = 'cccccccc-0000-0000-0000-0000000000f4'
        AND course_id = 'scope-en-a1'),
     'cccccccc-0000-0000-0000-0000000000f2'::UUID
   )),
  true,
  'The assigned teacher can view the English enrollment'
);

SELECT is(
  (SELECT public.teacher_can_view_enrollment(
     (SELECT enrollment_id FROM public.enrollments
      WHERE student_id = 'cccccccc-0000-0000-0000-0000000000f4'
        AND course_id = 'scope-fr-a1'),
     'cccccccc-0000-0000-0000-0000000000f2'::UUID
   )),
  false,
  'The English teacher cannot view the student French enrollment'
);

SELECT tests.teacher_scope_authenticate_as('cccccccc-0000-0000-0000-0000000000f2'::UUID);

SELECT is(
  (SELECT COUNT(*)::int FROM public.teacher_student_enrollments),
  1,
  'The assigned teacher reads only their own enrollment link'
);

SELECT results_eq(
  $$ SELECT course_id FROM public.list_my_teaching_products() $$,
  ARRAY['scope-en-a1'],
  'The teaching-products RPC returns only the assigned product'
);

SELECT tests.teacher_scope_authenticate_as('cccccccc-0000-0000-0000-0000000000f3'::UUID);

SELECT is(
  (SELECT COUNT(*)::int FROM public.teacher_student_enrollments),
  0,
  'Another teacher cannot read the enrollment link'
);

SELECT tests.teacher_scope_authenticate_as('cccccccc-0000-0000-0000-0000000000f4'::UUID);

SELECT is(
  (SELECT COUNT(*)::int FROM public.teacher_student_enrollments),
  1,
  'The student can read the teacher link for their own enrollment'
);

SELECT * FROM finish();
ROLLBACK;
