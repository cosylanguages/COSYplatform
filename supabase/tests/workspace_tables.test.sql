-- pgTAP coverage for the workspace tables and policies added in
-- 20261201000000_workspace_tables.sql.
--
-- The suite runs in a disposable Supabase test database. It creates the
-- auth.users rows and public.profiles rows it needs, then exercises each
-- policy as the real role. It uses no_plan() so a new assertion does not
-- silently shift the plan count.

BEGIN;

-- Seed as the database owner, not as a JWT-bearing user, so the profile
-- column guard treats the fixture writes as administrative.
SELECT set_config('request.jwt.claim.sub', '', true);
SELECT set_config('request.jwt.claims', '', true);

SELECT no_plan();

-- The migration must create the objects the pages already use, not only the
-- policies that happen to be exercised below.
SELECT has_table('public', 'teacher_students', 'teacher_students exists');
SELECT has_table('public', 'lesson_progress', 'lesson_progress exists');
SELECT has_table('public', 'lesson_submissions', 'lesson_submissions exists');
SELECT has_table('public', 'lesson_authors', 'lesson_authors exists');
SELECT has_table('public', 'lesson_notes', 'lesson_notes exists');
SELECT has_table('public', 'cms_page_overrides', 'cms_page_overrides exists');
SELECT has_table('public', 'session_content', 'session_content exists');
SELECT has_table('public', 'lesson_content', 'lesson_content exists');
SELECT has_table('public', 'student_lesson_content', 'student_lesson_content exists');
SELECT has_column('public', 'lesson_content', 'xml_content', 'lesson_content.xml_content exists');
SELECT has_column('public', 'student_lesson_content', 'content', 'student_lesson_content.content exists');
SELECT has_column('public', 'profiles', 'hosted_sessions', 'profiles.hosted_sessions exists');
SELECT has_column('public', 'profiles', 'enrolled_sessions', 'profiles.enrolled_sessions exists');
SELECT has_trigger('public', 'profiles', 'protect_profile_columns', 'profile column guard exists');
SELECT has_trigger('public', 'lesson_answers', 'lesson_answers_sync_progress', 'lesson progress trigger exists');
SELECT has_trigger('public', 'lesson_submissions', 'protect_submission_review', 'submission review guard exists');

CREATE SCHEMA IF NOT EXISTS tests;

CREATE OR REPLACE FUNCTION tests.authenticate_as(p_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
AS $$
BEGIN
  PERFORM set_config('role', 'authenticated', true);
  PERFORM set_config('request.jwt.claim.sub', p_user_id::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', p_user_id, 'role', 'authenticated')::text, true);
END;
$$;

CREATE OR REPLACE FUNCTION tests.clear_authentication()
RETURNS VOID
LANGUAGE plpgsql
AS $$
BEGIN
  PERFORM set_config('role', 'anon', true);
  PERFORM set_config('request.jwt.claim.sub', '', true);
  PERFORM set_config('request.jwt.claims', '', true);
END;
$$;

GRANT USAGE ON SCHEMA tests TO anon, authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA tests TO anon, authenticated;

-- Fixed ids keep the assertions readable.
-- founder  aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa
-- teacher  bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb
-- studentA cccccccc-cccc-cccc-cccc-cccccccccccc
-- studentB dddddddd-dddd-dddd-dddd-dddddddddddd
-- studentC eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee
-- teacherF ffffffff-ffff-ffff-ffff-ffffffffffff (teacher without an author grant)

INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at)
VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'founder@workspace.test', '', NOW(), NOW(), NOW()),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'teacher@workspace.test', '', NOW(), NOW(), NOW()),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'student-a@workspace.test', '', NOW(), NOW(), NOW()),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'student-b@workspace.test', '', NOW(), NOW(), NOW()),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'student-c@workspace.test', '', NOW(), NOW(), NOW()),
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'teacher-f@workspace.test', '', NOW(), NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, role, display_name, language_access, course_level, hosted_sessions, enrolled_sessions)
VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'founder', 'Founder', '{"*"}', '*', '{}', '{}'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'teacher', 'Teacher', '{"en"}', '*', '{"session-1","session-4"}', '{}'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'student', 'Student A', '{"en"}', 'a1', '{}', '{"session-2"}'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'student', 'Student B', '{"en"}', 'a1', '{}', '{}'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'student', 'Student C', '{"en"}', 'a1', '{}', '{}'),
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', 'teacher', 'Teacher F', '{"en"}', '*', '{}', '{}')
ON CONFLICT (id) DO UPDATE
SET role = EXCLUDED.role,
    display_name = EXCLUDED.display_name,
    language_access = EXCLUDED.language_access,
    course_level = EXCLUDED.course_level,
    hosted_sessions = EXCLUDED.hosted_sessions,
    enrolled_sessions = EXCLUDED.enrolled_sessions;

INSERT INTO public.teacher_languages (user_id, language)
VALUES ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'en')
ON CONFLICT DO NOTHING;

INSERT INTO public.teacher_students (teacher_id, student_id)
VALUES ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'cccccccc-cccc-cccc-cccc-cccccccccccc')
ON CONFLICT DO NOTHING;

INSERT INTO public.lesson_authors (user_id, granted_by)
VALUES ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO public.lesson_content (lesson_id, level, language, xml_content)
VALUES ('lessons/en/a1/legacy.xml', 'a1', 'en', '<cosy-lesson><cosy-slide><p>Legacy</p></cosy-slide></cosy-lesson>')
ON CONFLICT (lesson_id) DO UPDATE SET xml_content = EXCLUDED.xml_content;

INSERT INTO public.student_lesson_content (lesson_id, level, language, content)
VALUES ('lessons/en/a1/legacy.xml', 'a1', 'en', '<cosy-lesson><cosy-slide><p>Legacy</p></cosy-slide></cosy-lesson>')
ON CONFLICT (lesson_id) DO UPDATE SET content = EXCLUDED.content;

SELECT ok(
  public.can_author_lessons_for_user('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'::UUID),
  'A teacher with an author grant can author'
);
SELECT ok(
  NOT public.can_author_lessons_for_user('ffffffff-ffff-ffff-ffff-ffffffffffff'::UUID),
  'A teacher without an author grant cannot author'
);

-- Two answers for A (one correct, one incorrect), one for B. The AFTER INSERT
-- trigger on lesson_answers must build the lesson_progress aggregates.
INSERT INTO public.lesson_answers (student_id, lesson_id, field_key, value, is_correct)
VALUES
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'en:a1:workspace-test', 'q1', 'hello', true),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'en:a1:workspace-test', 'q2', 'wrong', false),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'en:a1:workspace-test', 'q1', 'hello', true)
ON CONFLICT (student_id, lesson_id, field_key) DO UPDATE
SET value = EXCLUDED.value, is_correct = EXCLUDED.is_correct;

INSERT INTO public.lesson_submissions (student_id, lesson_id, field_key, kind, text_content, status)
VALUES
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'en:a1:workspace-test', 'q3_essay', 'essay', 'A essay', 'submitted'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'en:a1:workspace-test', 'q3_essay', 'essay', 'B essay', 'submitted')
ON CONFLICT (student_id, lesson_id, field_key) DO UPDATE
SET text_content = EXCLUDED.text_content, status = EXCLUDED.status;

INSERT INTO public.cms_page_overrides (page_path, overrides)
VALUES ('/workspace-test.html', '{"title": "Workspace test"}'::jsonb)
ON CONFLICT (page_path) DO UPDATE SET overrides = EXCLUDED.overrides;

INSERT INTO public.session_content (session_id, full_notes)
VALUES
  ('session-1', 'Hosted by teacher'),
  ('session-2', 'Enrolled by student A'),
  ('session-3', 'Nobody'),
  ('session-4', 'Hosted and deletable')
ON CONFLICT (session_id) DO UPDATE SET full_notes = EXCLUDED.full_notes;

-- Anonymous visitors read CMS overrides before any authenticated role switch.
SELECT tests.clear_authentication();

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.cms_page_overrides $$,
  ARRAY[1],
  'Anonymous visitors can read CMS overrides'
);

SELECT throws_ok(
  $$ SELECT COUNT(*)::INTEGER FROM public.lesson_content $$,
  '42501',
  NULL,
  'Anonymous visitors cannot read the full legacy lesson content'
);

SELECT throws_ok(
  $$ SELECT COUNT(*)::INTEGER FROM public.student_lesson_content $$,
  '42501',
  NULL,
  'Anonymous visitors cannot read student-safe legacy content'
);

RESET ROLE;

-- ---------------------------------------------------------------------------
-- Profiles: linked teachers/students, safe self-service, protected columns
-- ---------------------------------------------------------------------------

SELECT tests.authenticate_as('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'::UUID);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.profiles WHERE id = 'cccccccc-cccc-cccc-cccc-cccccccccccc' $$,
  ARRAY[1],
  'Teacher can read a linked student profile'
);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.profiles WHERE id = 'dddddddd-dddd-dddd-dddd-dddddddddddd' $$,
  ARRAY[0],
  'Teacher cannot read an unlinked student profile'
);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.lesson_content $$,
  ARRAY[1],
  'Teacher can read entitled legacy lesson content'
);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.student_lesson_content $$,
  ARRAY[1],
  'Teacher can read student-safe legacy content'
);

SELECT results_eq(
  $$ WITH updated AS (
       UPDATE public.lesson_content
       SET xml_content = '<cosy-lesson><cosy-slide><p>Updated</p></cosy-slide></cosy-lesson>'
       WHERE lesson_id = 'lessons/en/a1/legacy.xml'
       RETURNING lesson_id
     )
     SELECT COUNT(*)::INTEGER FROM updated $$,
  ARRAY[1],
  'Author can update legacy lesson content'
);

SELECT tests.authenticate_as('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::UUID);

SELECT results_eq(
  $$ INSERT INTO public.teacher_languages (user_id, language)
     VALUES ('ffffffff-ffff-ffff-ffff-ffffffffffff', 'fr')
     RETURNING language $$,
  ARRAY['fr'],
  'Founder can assign a teacher language'
);

SELECT tests.authenticate_as('ffffffff-ffff-ffff-ffff-ffffffffffff'::UUID);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.teacher_languages $$,
  ARRAY[1],
  'Teacher reads their own assigned languages'
);

SELECT tests.authenticate_as('cccccccc-cccc-cccc-cccc-cccccccccccc'::UUID);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.teacher_languages WHERE user_id = 'ffffffff-ffff-ffff-ffff-ffffffffffff' $$,
  ARRAY[0],
  'Student cannot read another user''s teacher languages'
);

SELECT tests.authenticate_as('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::UUID);

SELECT results_eq(
  $$ DELETE FROM public.teacher_languages
     WHERE user_id = 'ffffffff-ffff-ffff-ffff-ffffffffffff' AND language = 'fr'
     RETURNING language $$,
  ARRAY['fr'],
  'Founder can remove a teacher language'
);

SELECT tests.authenticate_as('cccccccc-cccc-cccc-cccc-cccccccccccc'::UUID);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.profiles WHERE id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' $$,
  ARRAY[1],
  'Student can read a linked teacher profile'
);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.profiles WHERE id = 'dddddddd-dddd-dddd-dddd-dddddddddddd' $$,
  ARRAY[0],
  'Student cannot read another student profile'
);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.student_lesson_content $$,
  ARRAY[1],
  'Student can read entitled student-safe legacy content'
);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.lesson_content $$,
  ARRAY[0],
  'Student cannot read the full legacy lesson content'
);

SELECT tests.authenticate_as('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::UUID);

SELECT results_eq(
  $$ INSERT INTO public.lesson_authors (user_id)
     VALUES ('cccccccc-cccc-cccc-cccc-cccccccccccc')
     ON CONFLICT (user_id) DO NOTHING
     RETURNING user_id $$,
  ARRAY['cccccccc-cccc-cccc-cccc-cccccccccccc'::UUID],
  'Founder can grant lesson authorship'
);

SELECT tests.authenticate_as('cccccccc-cccc-cccc-cccc-cccccccccccc'::UUID);

SELECT results_eq(
  $$ WITH updated AS (
       UPDATE public.lesson_content
       SET xml_content = '<cosy-lesson><cosy-slide><p>Stale student author</p></cosy-slide></cosy-lesson>'
       WHERE lesson_id = 'lessons/en/a1/legacy.xml'
       RETURNING lesson_id
     )
     SELECT COUNT(*)::INTEGER FROM updated $$,
  ARRAY[0],
  'A student with a stale lesson_authors grant still cannot author'
);

SELECT tests.authenticate_as('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::UUID);

DELETE FROM public.lesson_authors
WHERE user_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc';

SELECT tests.authenticate_as('cccccccc-cccc-cccc-cccc-cccccccccccc'::UUID);

SELECT results_eq(
  $$ UPDATE public.profiles SET display_name = 'Student A updated' WHERE id = 'cccccccc-cccc-cccc-cccc-cccccccccccc' RETURNING display_name $$,
  ARRAY['Student A updated'],
  'Student can update their own display name'
);

SELECT throws_ok(
  $$ UPDATE public.profiles SET role = 'founder' WHERE id = 'cccccccc-cccc-cccc-cccc-cccccccccccc' $$,
  'P0001',
  NULL,
  'Student cannot promote themselves to founder'
);

SELECT tests.authenticate_as('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'::UUID);

SELECT throws_ok(
  $$ UPDATE public.profiles SET course_level = 'b1' WHERE id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb' $$,
  'P0001',
  NULL,
  'Teacher cannot change their own course level'
);

SELECT tests.authenticate_as('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::UUID);

SELECT results_eq(
  $$ UPDATE public.profiles SET role = 'teacher' WHERE id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee' RETURNING role $$,
  ARRAY['teacher'],
  'Founder can change another profile role'
);

-- ---------------------------------------------------------------------------
-- Teacher <-> student links
-- ---------------------------------------------------------------------------

SELECT tests.authenticate_as('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'::UUID);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.teacher_students $$,
  ARRAY[1],
  'Teacher sees their own student links'
);

SELECT tests.authenticate_as('cccccccc-cccc-cccc-cccc-cccccccccccc'::UUID);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.teacher_students $$,
  ARRAY[1],
  'Student sees their own teacher links'
);

SELECT tests.authenticate_as('dddddddd-dddd-dddd-dddd-dddddddddddd'::UUID);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.teacher_students $$,
  ARRAY[0],
  'Unlinked student sees no teacher links'
);

SELECT throws_ok(
  $$ INSERT INTO public.teacher_students (teacher_id, student_id) VALUES ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'dddddddd-dddd-dddd-dddd-dddddddddddd') $$,
  '42501',
  NULL,
  'Student cannot create a teacher link'
);

-- ---------------------------------------------------------------------------
-- Lesson progress
-- ---------------------------------------------------------------------------

SELECT tests.authenticate_as('cccccccc-cccc-cccc-cccc-cccccccccccc'::UUID);

SELECT row_eq(
  $$ SELECT answered::INTEGER, correct::INTEGER, incorrect::INTEGER FROM public.lesson_progress WHERE student_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc' $$,
  ROW(2, 1, 1),
  'Student sees their own progress aggregates'
);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.lesson_progress WHERE student_id = 'dddddddd-dddd-dddd-dddd-dddddddddddd' $$,
  ARRAY[0],
  'Student cannot see another student progress'
);

SELECT tests.authenticate_as('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'::UUID);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.lesson_progress WHERE student_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc' $$,
  ARRAY[1],
  'Teacher sees a linked student progress'
);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.lesson_progress WHERE student_id = 'dddddddd-dddd-dddd-dddd-dddddddddddd' $$,
  ARRAY[0],
  'Teacher cannot see an unlinked student progress'
);

SELECT tests.authenticate_as('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::UUID);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.lesson_progress $$,
  ARRAY[2],
  'Founder sees all student progress'
);

-- The trigger must keep the aggregate in step with new and deleted answers.
SELECT tests.authenticate_as('cccccccc-cccc-cccc-cccc-cccccccccccc'::UUID);

INSERT INTO public.lesson_answers (student_id, lesson_id, field_key, value, is_correct)
VALUES ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'en:a1:workspace-test', 'q4', 'right', true);

SELECT results_eq(
  $$ SELECT answered::INTEGER FROM public.lesson_progress WHERE student_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc' $$,
  ARRAY[3],
  'Inserting an answer updates the progress aggregate'
);

DELETE FROM public.lesson_answers
WHERE student_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'
  AND lesson_id = 'en:a1:workspace-test'
  AND field_key = 'q4';

SELECT results_eq(
  $$ SELECT answered::INTEGER FROM public.lesson_progress WHERE student_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc' $$,
  ARRAY[2],
  'Deleting an answer updates the progress aggregate'
);

-- ---------------------------------------------------------------------------
-- Lesson submissions
-- ---------------------------------------------------------------------------

SELECT tests.authenticate_as('cccccccc-cccc-cccc-cccc-cccccccccccc'::UUID);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.lesson_submissions WHERE student_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc' $$,
  ARRAY[1],
  'Student sees their own submission'
);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.lesson_submissions WHERE student_id = 'dddddddd-dddd-dddd-dddd-dddddddddddd' $$,
  ARRAY[0],
  'Student cannot see another student submission'
);

SELECT throws_ok(
  $$ INSERT INTO public.lesson_submissions (student_id, lesson_id, field_key, kind, text_content, status, feedback, reviewed_at)
     VALUES ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'en:a1:workspace-test', 'q5_essay', 'essay', 'self review', 'reviewed', 'good', NOW()) $$,
  '42501',
  NULL,
  'Student cannot insert a self-reviewed submission'
);

SELECT throws_ok(
  $$ UPDATE public.lesson_submissions SET feedback = 'self review'
     WHERE student_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc' AND field_key = 'q3_essay' $$,
  'P0001',
  NULL,
  'Student cannot write teacher feedback'
);

SELECT tests.authenticate_as('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'::UUID);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.lesson_submissions WHERE student_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc' $$,
  ARRAY[1],
  'Teacher sees a linked student submission'
);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.lesson_submissions WHERE student_id = 'dddddddd-dddd-dddd-dddd-dddddddddddd' $$,
  ARRAY[0],
  'Teacher cannot see an unlinked student submission'
);

SELECT results_eq(
  $$ UPDATE public.lesson_submissions
     SET status = 'reviewed', feedback = 'Nice work', reviewed_by = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', reviewed_at = NOW()
     WHERE student_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc' AND field_key = 'q3_essay'
     RETURNING status $$,
  ARRAY['reviewed'],
  'Teacher can review a linked student submission'
);

SELECT tests.authenticate_as('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::UUID);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.lesson_submissions $$,
  ARRAY[2],
  'Founder sees all submissions'
);

-- ---------------------------------------------------------------------------
-- Shared lesson notes
-- ---------------------------------------------------------------------------

SELECT tests.authenticate_as('cccccccc-cccc-cccc-cccc-cccccccccccc'::UUID);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.join_lesson_note('room-1', 'lesson-1') $$,
  ARRAY[1],
  'Student can join a lesson note'
);

SELECT is(
  public.save_lesson_note('room-1', 'lesson-1', 'first note', 0) ->> 'ok',
  'true',
  'Participant can save a lesson note'
);

SELECT tests.authenticate_as('dddddddd-dddd-dddd-dddd-dddddddddddd'::UUID);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.lesson_notes $$,
  ARRAY[0],
  'Non-participant cannot read a lesson note directly'
);

SELECT throws_ok(
  $$ SELECT public.save_lesson_note('room-1', 'lesson-1', 'intrusion', NULL) $$,
  'P0001',
  NULL,
  'Non-participant cannot save a lesson note'
);

SELECT tests.authenticate_as('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::UUID);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.lesson_notes $$,
  ARRAY[1],
  'Founder can read lesson notes'
);

-- ---------------------------------------------------------------------------
-- CMS overrides
-- ---------------------------------------------------------------------------

SELECT tests.authenticate_as('cccccccc-cccc-cccc-cccc-cccccccccccc'::UUID);

SELECT throws_ok(
  $$ INSERT INTO public.cms_page_overrides (page_path, overrides) VALUES ('/blocked.html', '{}'::jsonb) $$,
  '42501',
  NULL,
  'Student cannot write CMS overrides'
);

SELECT tests.authenticate_as('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::UUID);

SELECT results_eq(
  $$ INSERT INTO public.cms_page_overrides (page_path, overrides) VALUES ('/founder.html', '{}'::jsonb)
     ON CONFLICT (page_path) DO UPDATE SET overrides = EXCLUDED.overrides
     RETURNING page_path $$,
  ARRAY['/founder.html'],
  'Founder can write CMS overrides'
);

-- ---------------------------------------------------------------------------
-- COSYevents session content
-- ---------------------------------------------------------------------------

SELECT tests.authenticate_as('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'::UUID);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.session_content WHERE session_id = 'session-1' $$,
  ARRAY[1],
  'Teacher can read a hosted session'
);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.session_content WHERE session_id = 'session-3' $$,
  ARRAY[0],
  'Teacher cannot read a session they do not host'
);

SELECT results_eq(
  $$ DELETE FROM public.session_content WHERE session_id = 'session-4' RETURNING session_id $$,
  ARRAY['session-4'],
  'Teacher can delete a hosted session'
);

SELECT results_eq(
  $$ WITH deleted AS (
       DELETE FROM public.session_content WHERE session_id = 'session-3' RETURNING 1
     )
     SELECT COUNT(*)::INTEGER FROM deleted $$,
  ARRAY[0],
  'Teacher cannot delete a session they do not host'
);

SELECT tests.authenticate_as('cccccccc-cccc-cccc-cccc-cccccccccccc'::UUID);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.session_content WHERE session_id = 'session-2' $$,
  ARRAY[1],
  'Student can read an enrolled session'
);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.session_content $$,
  ARRAY[1],
  'Student cannot read other sessions'
);

-- ---------------------------------------------------------------------------
-- Lesson author grants
-- ---------------------------------------------------------------------------

SELECT tests.authenticate_as('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'::UUID);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.lesson_authors $$,
  ARRAY[1],
  'Author can read their own author grant'
);

SELECT tests.authenticate_as('cccccccc-cccc-cccc-cccc-cccccccccccc'::UUID);

SELECT results_eq(
  $$ SELECT COUNT(*)::INTEGER FROM public.lesson_authors $$,
  ARRAY[0],
  'Non-author cannot read author grants'
);

SELECT tests.authenticate_as('ffffffff-ffff-ffff-ffff-ffffffffffff'::UUID);

SELECT throws_ok(
  $$ INSERT INTO public.lesson_studio_drafts (id, owner_id, title, language, level, document)
     VALUES ('draft-denied', 'ffffffff-ffff-ffff-ffff-ffffffffffff', 'Denied', 'en', 'a1', '{}'::jsonb) $$,
  '42501',
  NULL,
  'A teacher without an author grant cannot create a Studio draft'
);

SELECT results_eq(
  $$ WITH updated AS (
       UPDATE public.lesson_content
       SET xml_content = '<cosy-lesson/>'
       WHERE lesson_id = 'lessons/en/a1/legacy.xml'
       RETURNING lesson_id
     )
     SELECT COUNT(*)::INTEGER FROM updated $$,
  ARRAY[0],
  'A teacher without an author grant cannot update legacy lesson content'
);

SELECT tests.authenticate_as('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'::UUID);

SELECT results_eq(
  $$ INSERT INTO public.lesson_studio_drafts (id, owner_id, title, language, level, document)
     VALUES ('draft-allowed', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Allowed', 'en', 'a1', '{}'::jsonb)
     RETURNING id $$,
  ARRAY['draft-allowed'],
  'A teacher with an author grant can create a Studio draft'
);

-- ---------------------------------------------------------------------------
-- Submission storage helper
-- ---------------------------------------------------------------------------

SELECT tests.authenticate_as('cccccccc-cccc-cccc-cccc-cccccccccccc'::UUID);

SELECT is(
  public.can_read_student_submission('cccccccc-cccc-cccc-cccc-cccccccccccc/1-audio.webm'),
  TRUE,
  'Student can read their own submission path'
);

SELECT tests.authenticate_as('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'::UUID);

SELECT is(
  public.can_read_student_submission('cccccccc-cccc-cccc-cccc-cccccccccccc/1-audio.webm'),
  TRUE,
  'Teacher can read a linked student submission path'
);

SELECT tests.authenticate_as('dddddddd-dddd-dddd-dddd-dddddddddddd'::UUID);

SELECT is(
  public.can_read_student_submission('cccccccc-cccc-cccc-cccc-cccccccccccc/1-audio.webm'),
  FALSE,
  'Unlinked student cannot read another student submission path'
);

SELECT tests.authenticate_as('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::UUID);

SELECT is(
  public.can_read_student_submission('cccccccc-cccc-cccc-cccc-cccccccccccc/1-audio.webm'),
  TRUE,
  'Founder can read any submission path'
);

SELECT is(
  public.can_read_student_submission('not-a-uuid/1-audio.webm'),
  FALSE,
  'Malformed submission path is rejected without raising'
);

SELECT * FROM finish();

ROLLBACK;
