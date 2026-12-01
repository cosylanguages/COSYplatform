-- pgTAP: founder-managed course access grants.
-- File: supabase/tests/access_grants_management.test.sql
BEGIN;

SELECT no_plan();

CREATE SCHEMA IF NOT EXISTS tests;
CREATE OR REPLACE FUNCTION tests.course_access_authenticate_as(p_user_id UUID)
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
  ('aaaaaaaa-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'grant-founder@cosy.platform', '', NOW(), NOW(), NOW()),
  ('aaaaaaaa-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'grant-student@cosy.platform', '', NOW(), NOW(), NOW()),
  ('aaaaaaaa-0000-0000-0000-0000000000e3', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'grant-other@cosy.platform', '', NOW(), NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, role, display_name, language_access, course_level)
VALUES
  ('aaaaaaaa-0000-0000-0000-0000000000e1', 'founder', 'Grant Founder', '{"*"}', '*'),
  ('aaaaaaaa-0000-0000-0000-0000000000e2', 'student', 'Grant Student', '{"en"}', 'a1'),
  ('aaaaaaaa-0000-0000-0000-0000000000e3', 'student', 'Other Student', '{"en"}', 'a1')
ON CONFLICT (id) DO UPDATE
SET role = EXCLUDED.role,
    display_name = EXCLUDED.display_name,
    language_access = EXCLUDED.language_access,
    course_level = EXCLUDED.course_level;

INSERT INTO public.courses (id, language, cefr, course_type, title, description, total_lessons, is_public_preview)
VALUES ('access-grant-en-a1', 'en', 'a1', 'general', 'Access grant test', 'Test', 1, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.lessons (id, language, cefr, kind, slug, title)
VALUES ('access-grant-lesson', 'en', 'a1', 'lesson', 'access-grant-lesson', 'Access grant lesson')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.course_lessons (course_id, lesson_id, placement_id, lesson_number, status)
VALUES ('access-grant-en-a1', 'access-grant-lesson', 'access-grant-en-a1-1', 1, 'published')
ON CONFLICT DO NOTHING;

INSERT INTO public.lesson_student_content (lesson_id, body)
VALUES ('access-grant-lesson', '<p>Student body</p>')
ON CONFLICT (lesson_id) DO UPDATE SET body = EXCLUDED.body;

SELECT tests.course_access_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000e1'::UUID);

SELECT results_eq(
  $$ INSERT INTO public.access_grants
       (user_id, student_id, course_id, course, valid_from, valid_until, granted_by)
     VALUES
       ('aaaaaaaa-0000-0000-0000-0000000000e2',
        'aaaaaaaa-0000-0000-0000-0000000000e2',
        'access-grant-en-a1',
        'access-grant-en-a1',
        CURRENT_DATE,
        CURRENT_DATE + 30,
        'aaaaaaaa-0000-0000-0000-0000000000e1')
     RETURNING course_id $$,
  ARRAY['access-grant-en-a1'],
  'Founder can grant course access'
);

SELECT is(
  (SELECT granted_by FROM public.access_grants
   WHERE user_id = 'aaaaaaaa-0000-0000-0000-0000000000e2'
     AND course_id = 'access-grant-en-a1'),
  'aaaaaaaa-0000-0000-0000-0000000000e1'::UUID,
  'The insert trigger records the founder as granted_by'
);

SELECT tests.course_access_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000e2'::UUID);

SELECT is(
  (SELECT COUNT(*)::int FROM public.lessons WHERE id = 'access-grant-lesson'),
  1,
  'A granted student can read the course lesson metadata'
);

SELECT is(
  (SELECT COUNT(*)::int FROM public.lesson_student_content WHERE lesson_id = 'access-grant-lesson'),
  1,
  'A granted student can read the student lesson body'
);

SELECT is(
  public.has_active_course_grant('access-grant-en-a1'),
  true,
  'The active-grant predicate resolves the grant'
);

SELECT results_eq(
  $$ SELECT course_id FROM public.list_my_active_course_grants() ORDER BY course_id $$,
  ARRAY['access-grant-en-a1'],
  'The student RPC returns the active grant'
);

SELECT tests.course_access_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000e3'::UUID);

SELECT is(
  (SELECT COUNT(*)::int FROM public.lesson_student_content WHERE lesson_id = 'access-grant-lesson'),
  0,
  'An ungranted student cannot read the lesson body'
);

SELECT throws_ok(
  $$ INSERT INTO public.access_grants
       (user_id, student_id, course_id, course, valid_from)
     VALUES
       ('aaaaaaaa-0000-0000-0000-0000000000e3',
        'aaaaaaaa-0000-0000-0000-0000000000e3',
        'access-grant-en-a1',
        'access-grant-en-a1',
        CURRENT_DATE) $$,
  '42501',
  NULL,
  'A student cannot grant themselves course access'
);

SELECT tests.course_access_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000e1'::UUID);

SELECT results_eq(
  $$ WITH updated AS (
       UPDATE public.access_grants
       SET valid_until = CURRENT_DATE - 1
       WHERE user_id = 'aaaaaaaa-0000-0000-0000-0000000000e2'
         AND course_id = 'access-grant-en-a1'
       RETURNING grant_id
     )
     SELECT COUNT(*)::int FROM updated $$,
  ARRAY[1],
  'Founder can close an access window'
);

SELECT tests.course_access_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000e2'::UUID);

SELECT is(
  public.has_active_course_grant('access-grant-en-a1'),
  false,
  'The active-grant predicate rejects an expired grant'
);

SELECT is(
  (SELECT COUNT(*)::int FROM public.list_my_active_course_grants()),
  0,
  'The student RPC excludes an expired grant'
);

SELECT is(
  (SELECT COUNT(*)::int FROM public.lesson_student_content WHERE lesson_id = 'access-grant-lesson'),
  0,
  'An expired grant no longer unlocks the lesson body'
);

SELECT tests.course_access_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000e1'::UUID);

SELECT results_eq(
  $$ WITH closed AS (
       UPDATE public.access_grants
       SET revoked_at = NOW()
       WHERE user_id = 'aaaaaaaa-0000-0000-0000-0000000000e2'
         AND course_id = 'access-grant-en-a1'
       RETURNING grant_id
     )
     SELECT COUNT(*)::int FROM closed $$,
  ARRAY[1],
  'Founder can revoke course access'
);

SELECT is(
  (SELECT revoked_by FROM public.access_grants
   WHERE user_id = 'aaaaaaaa-0000-0000-0000-0000000000e2'
     AND course_id = 'access-grant-en-a1'),
  'aaaaaaaa-0000-0000-0000-0000000000e1'::UUID,
  'The revocation trigger records the founder'
);

SELECT is(
  (SELECT COUNT(*)::int FROM public.access_grants
   WHERE user_id = 'aaaaaaaa-0000-0000-0000-0000000000e2'
     AND course_id = 'access-grant-en-a1'),
  1,
  'The revoked grant remains for audit'
);

SELECT throws_ok(
  $$ DELETE FROM public.access_grants
     WHERE user_id = 'aaaaaaaa-0000-0000-0000-0000000000e2'
       AND course_id = 'access-grant-en-a1' $$,
  '42501',
  NULL,
  'The browser cannot delete a grant and erase its audit trail'
);

SELECT tests.course_access_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000e2'::UUID);

SELECT is(
  public.has_active_course_grant('access-grant-en-a1'),
  false,
  'The active-grant predicate rejects a revoked grant'
);

SELECT is(
  (SELECT COUNT(*)::int FROM public.list_my_active_course_grants()),
  0,
  'The student RPC excludes a revoked grant'
);

SELECT is(
  (SELECT COUNT(*)::int FROM public.lesson_student_content WHERE lesson_id = 'access-grant-lesson'),
  0,
  'A revoked student loses the lesson body'
);

SELECT tests.course_access_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000e1'::UUID);

SELECT results_eq(
  $$ WITH reactivated AS (
       UPDATE public.access_grants
       SET revoked_at = NULL, valid_until = NULL
       WHERE user_id = 'aaaaaaaa-0000-0000-0000-0000000000e2'
         AND course_id = 'access-grant-en-a1'
       RETURNING grant_id
     )
     SELECT COUNT(*)::int FROM reactivated $$,
  ARRAY[1],
  'Founder can reactivate a revoked grant'
);

SELECT is(
  (SELECT revoked_by FROM public.access_grants
   WHERE user_id = 'aaaaaaaa-0000-0000-0000-0000000000e2'
     AND course_id = 'access-grant-en-a1'),
  NULL::UUID,
  'Reactivation clears the revoker'
);

SELECT tests.course_access_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000e2'::UUID);

SELECT is(
  public.has_active_course_grant('access-grant-en-a1'),
  true,
  'The active-grant predicate accepts a reactivated grant'
);

SELECT results_eq(
  $$ SELECT course_id FROM public.list_my_active_course_grants() ORDER BY course_id $$,
  ARRAY['access-grant-en-a1'],
  'The student RPC returns the reactivated grant'
);

SELECT * FROM finish();
ROLLBACK;
