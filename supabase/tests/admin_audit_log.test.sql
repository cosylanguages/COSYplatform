-- pgTAP: founder-visible audit log for profile access and teacher links.
-- File: supabase/tests/admin_audit_log.test.sql
BEGIN;

SELECT no_plan();

CREATE SCHEMA IF NOT EXISTS tests;
CREATE OR REPLACE FUNCTION tests.admin_audit_authenticate_as(p_user_id UUID)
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
  ('aaaaaaaa-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'audit-founder@cosy.platform', '', NOW(), NOW(), NOW()),
  ('aaaaaaaa-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'audit-teacher@cosy.platform', '', NOW(), NOW(), NOW()),
  ('aaaaaaaa-0000-0000-0000-0000000000f3', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'audit-student@cosy.platform', '', NOW(), NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, role, display_name, language_access, course_level)
VALUES
  ('aaaaaaaa-0000-0000-0000-0000000000f1', 'founder', 'Audit Founder', '{"*"}', '*'),
  ('aaaaaaaa-0000-0000-0000-0000000000f2', 'teacher', 'Audit Teacher', '{"en"}', 'a1'),
  ('aaaaaaaa-0000-0000-0000-0000000000f3', 'student', 'Audit Student', '{"en"}', 'a1')
ON CONFLICT (id) DO UPDATE
SET role = EXCLUDED.role,
    display_name = EXCLUDED.display_name,
    language_access = EXCLUDED.language_access,
    course_level = EXCLUDED.course_level;

DELETE FROM public.teacher_students
WHERE teacher_id = 'aaaaaaaa-0000-0000-0000-0000000000f2'
  AND student_id = 'aaaaaaaa-0000-0000-0000-0000000000f3';
DELETE FROM public.admin_audit_log;

SELECT tests.admin_audit_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000f1'::UUID);

UPDATE public.profiles
SET language_access = '{"fr"}', course_level = 'b1'
WHERE id = 'aaaaaaaa-0000-0000-0000-0000000000f3';

SELECT is(
  (SELECT COUNT(*)::int FROM public.admin_audit_log WHERE action = 'profile.access_changed'),
  1,
  'A profile access change is logged'
);

SELECT is(
  (SELECT actor_id FROM public.admin_audit_log WHERE action = 'profile.access_changed'),
  'aaaaaaaa-0000-0000-0000-0000000000f1'::UUID,
  'The profile log records the founder'
);

SELECT is(
  (SELECT before_state->>'course_level' FROM public.admin_audit_log WHERE action = 'profile.access_changed'),
  'a1',
  'The profile log keeps the old course level'
);

SELECT is(
  (SELECT after_state->>'course_level' FROM public.admin_audit_log WHERE action = 'profile.access_changed'),
  'b1',
  'The profile log keeps the new course level'
);

UPDATE public.profiles
SET display_name = 'Audit Student Renamed'
WHERE id = 'aaaaaaaa-0000-0000-0000-0000000000f3';

SELECT is(
  (SELECT COUNT(*)::int FROM public.admin_audit_log WHERE action = 'profile.access_changed'),
  1,
  'A display-name-only edit does not add an access log row'
);

INSERT INTO public.teacher_students (teacher_id, student_id, status)
VALUES ('aaaaaaaa-0000-0000-0000-0000000000f2', 'aaaaaaaa-0000-0000-0000-0000000000f3', 'active');

SELECT is(
  (SELECT action FROM public.admin_audit_log WHERE target_type = 'teacher_link' ORDER BY id DESC LIMIT 1),
  'teacher_link.created',
  'A teacher link is logged'
);

SELECT is(
  (SELECT target_label FROM public.admin_audit_log WHERE action = 'teacher_link.created' ORDER BY id DESC LIMIT 1),
  'Audit Student Renamed with Audit Teacher',
  'The teacher link log carries readable names'
);

UPDATE public.teacher_students
SET status = 'paused'
WHERE teacher_id = 'aaaaaaaa-0000-0000-0000-0000000000f2'
  AND student_id = 'aaaaaaaa-0000-0000-0000-0000000000f3';

SELECT is(
  (SELECT action FROM public.admin_audit_log WHERE target_type = 'teacher_link' ORDER BY id DESC LIMIT 1),
  'teacher_link.status_changed',
  'A teacher link status change is logged'
);

SELECT is(
  (SELECT after_state->>'status' FROM public.admin_audit_log WHERE action = 'teacher_link.status_changed' ORDER BY id DESC LIMIT 1),
  'paused',
  'The teacher link log keeps the new status'
);

DELETE FROM public.teacher_students
WHERE teacher_id = 'aaaaaaaa-0000-0000-0000-0000000000f2'
  AND student_id = 'aaaaaaaa-0000-0000-0000-0000000000f3';

SELECT is(
  (SELECT action FROM public.admin_audit_log WHERE target_type = 'teacher_link' ORDER BY id DESC LIMIT 1),
  'teacher_link.deleted',
  'A teacher unlink is logged'
);

SELECT is(
  (SELECT COUNT(*)::int FROM public.admin_audit_log),
  4,
  'The founder sees the profile and three teacher-link events'
);

SELECT tests.admin_audit_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000f3'::UUID);

SELECT is(
  (SELECT COUNT(*)::int FROM public.admin_audit_log),
  0,
  'A student cannot read the admin audit log'
);

SELECT throws_ok(
  $$ INSERT INTO public.admin_audit_log (action, target_type, target_id)
     VALUES ('forged', 'profile', 'x') $$,
  '42501',
  NULL,
  'A student cannot write the admin audit log'
);

SELECT * FROM finish();
ROLLBACK;
