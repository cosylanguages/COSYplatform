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
VALUES
  ('access-grant-en-a1', 'en', 'a1', 'general', 'Access grant test', 'Test', 1, false),
  ('access-grant-en-a2', 'en', 'a2', 'general', 'Access request decline test', 'Test', 1, false)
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

-- A student can ask for a course without gaining access. The request is a
-- separate record, and only a founder can turn it into a grant.
SELECT tests.course_access_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000e3'::UUID);

SELECT results_eq(
  $$ INSERT INTO public.course_access_requests (student_id, course_id, note)
     VALUES ('aaaaaaaa-0000-0000-0000-0000000000e3', 'access-grant-en-a1', 'I would like to join.')
     RETURNING course_id $$,
  ARRAY['access-grant-en-a1'],
  'A student can request access to a course'
);

SELECT throws_ok(
  $$ INSERT INTO public.course_access_requests (student_id, course_id)
     VALUES ('aaaaaaaa-0000-0000-0000-0000000000e3', 'access-grant-en-a1') $$,
  '23505',
  NULL,
  'A student cannot open two pending requests for the same course'
);

SELECT throws_ok(
  $$ INSERT INTO public.course_access_requests (student_id, course_id)
     VALUES ('aaaaaaaa-0000-0000-0000-0000000000e2', 'access-grant-en-a1') $$,
  '42501',
  NULL,
  'A student cannot request access for another student'
);

SELECT throws_ok(
  $$ UPDATE public.course_access_requests
     SET status = 'approved'
     WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000e3'
       AND course_id = 'access-grant-en-a1'
       AND status = 'pending' $$,
  '42501',
  NULL,
  'A student cannot approve their own request'
);

SELECT throws_ok(
  $$ SELECT public.approve_course_access_request(
       (SELECT request_id FROM public.course_access_requests
        WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000e3'
          AND course_id = 'access-grant-en-a1'
          AND status = 'pending'),
       NULL) $$,
  '42501',
  NULL,
  'A student cannot call the founder approval RPC'
);

SELECT tests.course_access_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000e1'::UUID);

SELECT is(
  (SELECT COUNT(*)::int FROM public.course_access_requests
   WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000e3'
     AND status = 'pending'),
  1,
  'The founder can see the pending request'
);

SELECT ok(
  public.approve_course_access_request(
    (SELECT request_id FROM public.course_access_requests
     WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000e3'
       AND course_id = 'access-grant-en-a1'
       AND status = 'pending'),
    NULL) IS NOT NULL,
  'The founder can approve a request and receive the grant id'
);

SELECT is(
  (SELECT status FROM public.course_access_requests
   WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000e3'
     AND course_id = 'access-grant-en-a1'),
  'approved',
  'Approval closes the request'
);

SELECT is(
  (SELECT reviewed_by FROM public.course_access_requests
   WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000e3'
     AND course_id = 'access-grant-en-a1'),
  'aaaaaaaa-0000-0000-0000-0000000000e1'::UUID,
  'The review trigger records the founder'
);

SELECT tests.course_access_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000e3'::UUID);

SELECT is(
  public.has_active_course_grant('access-grant-en-a1'),
  true,
  'Approval creates an active grant'
);

SELECT is(
  (SELECT COUNT(*)::int FROM public.course_access_requests
   WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000e3'
     AND course_id = 'access-grant-en-a2'
     AND status = 'pending'),
  0,
  'No request exists for the decline test yet'
);

SELECT results_eq(
  $$ INSERT INTO public.course_access_requests (student_id, course_id, note)
     VALUES ('aaaaaaaa-0000-0000-0000-0000000000e3', 'access-grant-en-a2', 'Maybe this one.')
     RETURNING course_id $$,
  ARRAY['access-grant-en-a2'],
  'A student can open a second request for another course'
);

SELECT tests.course_access_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000e1'::UUID);

SELECT lives_ok(
  $$ SELECT public.decline_course_access_request(
       (SELECT request_id FROM public.course_access_requests
        WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000e3'
          AND course_id = 'access-grant-en-a2'
          AND status = 'pending'),
       'Not the right level yet.') $$,
  'The founder can decline a pending request'
);

SELECT is(
  (SELECT status FROM public.course_access_requests
   WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000e3'
     AND course_id = 'access-grant-en-a2'),
  'declined',
  'Decline closes the request'
);

SELECT is(
  (SELECT review_note FROM public.course_access_requests
   WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000e3'
     AND course_id = 'access-grant-en-a2'),
  'Not the right level yet.',
  'The decline reason is stored'
);

SELECT tests.course_access_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000e3'::UUID);

SELECT is(
  public.has_active_course_grant('access-grant-en-a2'),
  false,
  'A declined request does not create a grant'
);

SELECT results_eq(
  $$ INSERT INTO public.course_access_requests (student_id, course_id)
     VALUES ('aaaaaaaa-0000-0000-0000-0000000000e3', 'access-grant-en-a2')
     RETURNING course_id $$,
  ARRAY['access-grant-en-a2'],
  'A declined request can be followed by a new pending request'
);

SELECT results_eq(
  $$ WITH cancelled AS (
       UPDATE public.course_access_requests
       SET status = 'cancelled'
       WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000e3'
         AND course_id = 'access-grant-en-a2'
         AND status = 'pending'
       RETURNING request_id
     )
     SELECT COUNT(*)::int FROM cancelled $$,
  ARRAY[1],
  'A student can cancel their own pending request'
);

SELECT is(
  (SELECT status FROM public.course_access_requests
   WHERE student_id = 'aaaaaaaa-0000-0000-0000-0000000000e3'
     AND course_id = 'access-grant-en-a2'
     AND status = 'cancelled'),
  'cancelled',
  'The cancelled request is closed without a grant'
);

SELECT * FROM finish();
ROLLBACK;
