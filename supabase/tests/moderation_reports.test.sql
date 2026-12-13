-- pgTAP: a reporter can open a report and read it; only a founder can review it.
-- File: supabase/tests/moderation_reports.test.sql
BEGIN;

SELECT no_plan();

CREATE SCHEMA IF NOT EXISTS tests;
CREATE OR REPLACE FUNCTION tests.moderation_authenticate_as(p_user_id UUID)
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
  ('aaaaaaaa-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'report-founder@cosy.platform', '', NOW(), NOW(), NOW()),
  ('aaaaaaaa-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'report-student@cosy.platform', '', NOW(), NOW(), NOW()),
  ('aaaaaaaa-0000-0000-0000-0000000000e3', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'report-teacher@cosy.platform', '', NOW(), NOW(), NOW()),
  ('aaaaaaaa-0000-0000-0000-0000000000e4', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'report-other@cosy.platform', '', NOW(), NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, role, display_name, language_access, course_level)
VALUES
  ('aaaaaaaa-0000-0000-0000-0000000000e1', 'founder', 'Report Founder', '{"*"}', '*'),
  ('aaaaaaaa-0000-0000-0000-0000000000e2', 'student', 'Report Student', '{"en"}', 'a1'),
  ('aaaaaaaa-0000-0000-0000-0000000000e3', 'teacher', 'Report Teacher', '{"en"}', '*'),
  ('aaaaaaaa-0000-0000-0000-0000000000e4', 'student', 'Report Other', '{"en"}', 'a1')
ON CONFLICT (id) DO UPDATE
SET role = EXCLUDED.role,
    display_name = EXCLUDED.display_name,
    language_access = EXCLUDED.language_access,
    course_level = EXCLUDED.course_level;

DELETE FROM public.moderation_reports
WHERE reporter_id IN (
  'aaaaaaaa-0000-0000-0000-0000000000e2',
  'aaaaaaaa-0000-0000-0000-0000000000e4'
);
DELETE FROM public.admin_audit_log
WHERE target_type = 'moderation_report';

SELECT tests.moderation_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000e2'::UUID);

INSERT INTO public.moderation_reports
  (reporter_id, category, target_type, target_id, target_user_id, note, evidence, status, resolved_by, resolved_at)
VALUES (
  'aaaaaaaa-0000-0000-0000-0000000000e2',
  'boundary_violation',
  'profile',
  'aaaaaaaa-0000-0000-0000-0000000000e3',
  'aaaaaaaa-0000-0000-0000-0000000000e3',
  'A concern about the teacher',
  '{"surface":"student_teacher_card"}'::jsonb,
  'resolved',
  'aaaaaaaa-0000-0000-0000-0000000000e1',
  NOW()
);

SELECT is(
  (SELECT status FROM public.moderation_reports WHERE reporter_id = 'aaaaaaaa-0000-0000-0000-0000000000e2'),
  'open',
  'A reporter insert is forced back to open'
);

SELECT is(
  (SELECT priority FROM public.moderation_reports WHERE reporter_id = 'aaaaaaaa-0000-0000-0000-0000000000e2'),
  'urgent',
  'A boundary violation report is urgent'
);

SELECT is(
  (SELECT resolved_by FROM public.moderation_reports WHERE reporter_id = 'aaaaaaaa-0000-0000-0000-0000000000e2'),
  NULL::UUID,
  'A reporter cannot set the resolver'
);

SELECT is(
  (SELECT COUNT(*)::int FROM public.moderation_reports),
  1,
  'A reporter can read their own report'
);

UPDATE public.moderation_reports
SET status = 'resolved', resolution_note = 'self-resolved'
WHERE reporter_id = 'aaaaaaaa-0000-0000-0000-0000000000e2';

SELECT is(
  (SELECT status FROM public.moderation_reports WHERE reporter_id = 'aaaaaaaa-0000-0000-0000-0000000000e2'),
  'open',
  'A reporter cannot resolve their own report'
);

SELECT throws_ok(
  $$ INSERT INTO public.moderation_reports
       (reporter_id, category, target_type, target_id, target_user_id)
     VALUES (
       'aaaaaaaa-0000-0000-0000-0000000000e2',
       'harassment',
       'profile',
       'aaaaaaaa-0000-0000-0000-0000000000e2',
       'aaaaaaaa-0000-0000-0000-0000000000e2'
     ) $$,
  '42501',
  NULL,
  'A reporter cannot report themselves'
);

SELECT tests.moderation_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000e4'::UUID);

SELECT is(
  (SELECT COUNT(*)::int FROM public.moderation_reports),
  0,
  'Another student cannot read the report'
);

SELECT tests.moderation_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000e1'::UUID);

SELECT is(
  (SELECT COUNT(*)::int FROM public.moderation_reports),
  1,
  'A founder can read all reports'
);

UPDATE public.moderation_reports
SET status = 'triaged'
WHERE reporter_id = 'aaaaaaaa-0000-0000-0000-0000000000e2';

SELECT is(
  (SELECT acknowledged_at IS NOT NULL FROM public.moderation_reports WHERE reporter_id = 'aaaaaaaa-0000-0000-0000-0000000000e2'),
  true,
  'A founder triage stamps the acknowledgement time'
);

UPDATE public.moderation_reports
SET status = 'resolved', resolution_note = 'Handled'
WHERE reporter_id = 'aaaaaaaa-0000-0000-0000-0000000000e2';

SELECT is(
  (SELECT resolved_by FROM public.moderation_reports WHERE reporter_id = 'aaaaaaaa-0000-0000-0000-0000000000e2'),
  'aaaaaaaa-0000-0000-0000-0000000000e1'::UUID,
  'A founder resolution stamps the resolver'
);

SELECT is(
  (SELECT resolved_at IS NOT NULL FROM public.moderation_reports WHERE reporter_id = 'aaaaaaaa-0000-0000-0000-0000000000e2'),
  true,
  'A founder resolution stamps the time'
);

UPDATE public.moderation_reports
SET status = 'open'
WHERE reporter_id = 'aaaaaaaa-0000-0000-0000-0000000000e2';

SELECT is(
  (SELECT resolved_by FROM public.moderation_reports WHERE reporter_id = 'aaaaaaaa-0000-0000-0000-0000000000e2'),
  NULL::UUID,
  'Reopening a report clears the resolver'
);

SELECT is(
  (SELECT resolved_at FROM public.moderation_reports WHERE reporter_id = 'aaaaaaaa-0000-0000-0000-0000000000e2'),
  NULL::TIMESTAMPTZ,
  'Reopening a report clears the resolution time'
);

SELECT is(
  (SELECT COUNT(*)::int FROM public.admin_audit_log WHERE target_type = 'moderation_report'),
  4,
  'Create, triage, resolve and reopen all leave audit rows'
);

SELECT is(
  (SELECT action FROM public.admin_audit_log WHERE target_type = 'moderation_report' ORDER BY id DESC LIMIT 1),
  'moderation_report.open',
  'The last audit row is the reopen'
);

SELECT * FROM finish();
ROLLBACK;
