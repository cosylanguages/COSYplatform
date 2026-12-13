-- pgTAP: marking many lessons at once (INSERT ... ON CONFLICT DO NOTHING) keeps every rule.
-- File: supabase/tests/taught_lessons_bulk.test.sql
BEGIN;

SELECT no_plan();

CREATE SCHEMA IF NOT EXISTS tests;
CREATE OR REPLACE FUNCTION tests.bulk_authenticate_as(p_user_id UUID)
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
  ('ffffffff-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'bulk-teacher@cosy.platform', '', NOW(), NOW(), NOW()),
  ('ffffffff-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'bulk-student-a@cosy.platform', '', NOW(), NOW(), NOW()),
  ('ffffffff-0000-0000-0000-0000000000a3', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'bulk-student-b@cosy.platform', '', NOW(), NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, role, display_name, language_access, course_level)
VALUES
  ('ffffffff-0000-0000-0000-0000000000a1', 'teacher', 'Bulk Teacher', '{"en"}', 'a1'),
  ('ffffffff-0000-0000-0000-0000000000a2', 'student', 'Bulk Student A', '{"en"}', 'a1'),
  ('ffffffff-0000-0000-0000-0000000000a3', 'student', 'Bulk Student B', '{"en"}', 'a1')
ON CONFLICT (id) DO UPDATE SET role = EXCLUDED.role, display_name = EXCLUDED.display_name;

-- The teacher teaches student A only.
INSERT INTO public.teacher_students (teacher_id, student_id, status)
VALUES ('ffffffff-0000-0000-0000-0000000000a1', 'ffffffff-0000-0000-0000-0000000000a2', 'active')
ON CONFLICT (teacher_id, student_id) DO UPDATE SET status = 'active';

SELECT tests.bulk_authenticate_as('ffffffff-0000-0000-0000-0000000000a1'::UUID);

SELECT is((SELECT COUNT(*)::INT FROM public.taught_lessons), 0, 'nothing is marked to start with');

INSERT INTO public.taught_lessons (student_id, teacher_id, course_id, lesson_id)
SELECT 'ffffffff-0000-0000-0000-0000000000a2'::UUID, 'ffffffff-0000-0000-0000-0000000000a1'::UUID, 'course-1', l
FROM unnest(ARRAY['l1', 'l2', 'l3']) AS l
ON CONFLICT (student_id, lesson_id) DO NOTHING;

SELECT is((SELECT COUNT(*)::INT FROM public.taught_lessons), 3, 'a teacher can mark several lessons for their own student in one statement');

-- Repeating the batch with one extra lesson: the three already marked are skipped, no error.
INSERT INTO public.taught_lessons (student_id, teacher_id, course_id, lesson_id)
SELECT 'ffffffff-0000-0000-0000-0000000000a2'::UUID, 'ffffffff-0000-0000-0000-0000000000a1'::UUID, 'course-1', l
FROM unnest(ARRAY['l1', 'l2', 'l3', 'l4']) AS l
ON CONFLICT (student_id, lesson_id) DO NOTHING;

SELECT is((SELECT COUNT(*)::INT FROM public.taught_lessons), 4, 'repeating it skips lessons already marked and adds only the new one, without an error');
SELECT is((SELECT COUNT(*)::INT FROM public.taught_lessons WHERE lesson_id = 'l4'), 1, 'the new lesson is there exactly once');

-- One bad row (a student this teacher does not teach) rejects the whole batch.
SELECT throws_ok(
  $$INSERT INTO public.taught_lessons (student_id, teacher_id, course_id, lesson_id)
    SELECT s, 'ffffffff-0000-0000-0000-0000000000a1'::UUID, 'course-1', 'l9'
    FROM unnest(ARRAY['ffffffff-0000-0000-0000-0000000000a2'::UUID, 'ffffffff-0000-0000-0000-0000000000a3'::UUID]) AS s
    ON CONFLICT (student_id, lesson_id) DO NOTHING$$,
  '42501', NULL, 'a batch that includes a student the teacher does not teach is refused'
);
SELECT is((SELECT COUNT(*)::INT FROM public.taught_lessons WHERE lesson_id = 'l9'), 0, 'and nothing from that batch was saved');

-- Undo a whole batch by its ids.
DELETE FROM public.taught_lessons WHERE lesson_id = ANY (ARRAY['l1', 'l2', 'l3']);
SELECT is((SELECT COUNT(*)::INT FROM public.taught_lessons), 1, 'a batch can be undone by id, leaving the rest');

SELECT tests.bulk_authenticate_as('ffffffff-0000-0000-0000-0000000000a2'::UUID);

SELECT throws_ok(
  $$INSERT INTO public.taught_lessons (student_id, teacher_id, course_id, lesson_id)
    SELECT 'ffffffff-0000-0000-0000-0000000000a2'::UUID, 'ffffffff-0000-0000-0000-0000000000a2'::UUID, 'course-1', l
    FROM unnest(ARRAY['x1', 'x2']) AS l ON CONFLICT (student_id, lesson_id) DO NOTHING$$,
  '42501', NULL, 'a student cannot mark lessons for themselves, in bulk either'
);

SELECT * FROM finish();
ROLLBACK;
