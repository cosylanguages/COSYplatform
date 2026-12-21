-- pgTAP: publishing a catalog lesson.
-- File: supabase/tests/publish_lesson_draft.test.sql
--
-- The catalog edits a repository deck in the browser, so the edit becomes a row:
-- publish_lesson_draft writes the staff copy (lesson_content) and the learner body
-- (student_lesson_content) together, and get_published_lesson is how a learner's page finds it before
-- the repository file. These assertions pin who may publish, what a body must be, and what a
-- learner reads back.
BEGIN;

SELECT set_config('request.jwt.claim.sub', '', true);
SELECT set_config('request.jwt.claims', '', true);

SELECT no_plan();

SELECT has_function('public', 'publish_lesson_draft', ARRAY['text', 'text', 'text', 'text'], 'publish_lesson_draft exists');
SELECT has_function('public', 'get_published_lesson', ARRAY['text'], 'get_published_lesson exists');

CREATE SCHEMA IF NOT EXISTS tests;

CREATE OR REPLACE FUNCTION tests.publish_authenticate_as(p_user_id UUID)
RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('role', 'authenticated', true);
  PERFORM set_config('request.jwt.claim.sub', p_user_id::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', p_user_id, 'role', 'authenticated')::text, true);
END;
$$;

CREATE OR REPLACE FUNCTION tests.publish_clear_authentication()
RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('role', 'anon', true);
  PERFORM set_config('request.jwt.claim.sub', '', true);
  PERFORM set_config('request.jwt.claims', '', true);
END;
$$;

GRANT USAGE ON SCHEMA tests TO anon, authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA tests TO anon, authenticated;

INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at)
VALUES
  ('bbbbbbbb-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'publish-founder@cosy.platform', '', NOW(), NOW(), NOW()),
  ('bbbbbbbb-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'publish-teacher@cosy.platform', '', NOW(), NOW(), NOW()),
  ('bbbbbbbb-0000-0000-0000-0000000000f3', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'publish-teacher-no-grant@cosy.platform', '', NOW(), NOW(), NOW()),
  ('bbbbbbbb-0000-0000-0000-0000000000f4', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'publish-student@cosy.platform', '', NOW(), NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, role, display_name, language_access, course_level)
VALUES
  ('bbbbbbbb-0000-0000-0000-0000000000f1', 'founder', 'Publish Founder', '{"*"}', '*'),
  ('bbbbbbbb-0000-0000-0000-0000000000f2', 'teacher', 'Publish Teacher', '{"en"}', 'a1'),
  ('bbbbbbbb-0000-0000-0000-0000000000f3', 'teacher', 'Teacher Without Grant', '{"en"}', 'a1'),
  ('bbbbbbbb-0000-0000-0000-0000000000f4', 'student', 'Publish Student', '{"en"}', 'a1')
ON CONFLICT (id) DO UPDATE
SET role = EXCLUDED.role,
    display_name = EXCLUDED.display_name,
    language_access = EXCLUDED.language_access,
    course_level = EXCLUDED.course_level;

INSERT INTO public.lesson_authors (user_id) VALUES ('bbbbbbbb-0000-0000-0000-0000000000f2')
ON CONFLICT (user_id) DO NOTHING;

-- A student may not publish, and neither may a teacher without a lesson_authors grant.
SELECT tests.publish_authenticate_as('bbbbbbbb-0000-0000-0000-0000000000f4'::UUID);
SELECT throws_ok(
  $$ SELECT public.publish_lesson_draft('lessons/general-english-a1/en-a1-w1-l1-hello.xml',
       '<cosy-lesson id="en-a1-w1-l1"><cosy-slide id="s1"/></cosy-lesson>', 'en', 'a1') $$,
  'P0001',
  'You are not authorized to publish lessons.',
  'A student cannot publish a lesson'
);

SELECT tests.publish_authenticate_as('bbbbbbbb-0000-0000-0000-0000000000f3'::UUID);
SELECT throws_ok(
  $$ SELECT public.publish_lesson_draft('lessons/general-english-a1/en-a1-w1-l1-hello.xml',
       '<cosy-lesson id="en-a1-w1-l1"><cosy-slide id="s1"/></cosy-lesson>', 'en', 'a1') $$,
  'P0001',
  'You are not authorized to publish lessons.',
  'A teacher without an author grant cannot publish'
);

-- The founder publishes; both copies are written, with the labels the deck carries.
SELECT tests.publish_authenticate_as('bbbbbbbb-0000-0000-0000-0000000000f1'::UUID);
SELECT is(
  public.publish_lesson_draft(
    'lessons/general-english-a1/en-a1-w1-l1-hello.xml',
    '<cosy-lesson id="en-a1-w1-l1" language="en" level="A1"><cosy-slide id="s1"><cosy-text>Hello, my name is Maria.</cosy-text></cosy-slide></cosy-lesson>',
    'en', 'A1'
  )->>'lesson_id',
  'lessons/general-english-a1/en-a1-w1-l1-hello.xml',
  'The founder publishes a lesson and gets its id back'
);

SELECT results_eq(
  $$ SELECT xml_content LIKE '%Maria%' FROM public.lesson_content
      WHERE lesson_id = 'lessons/general-english-a1/en-a1-w1-l1-hello.xml' $$,
  ARRAY[true],
  'The staff copy carries the published words'
);

SELECT results_eq(
  $$ SELECT content LIKE '%Maria%', language, level FROM public.student_lesson_content
      WHERE lesson_id = 'lessons/general-english-a1/en-a1-w1-l1-hello.xml' $$,
  $$ VALUES (true, 'en', 'A1') $$,
  'The learner body carries the same words and its labels'
);

-- Publishing again updates the one row instead of adding a second.
SELECT public.publish_lesson_draft(
  'lessons/general-english-a1/en-a1-w1-l1-hello.xml',
  '<cosy-lesson id="en-a1-w1-l1"><cosy-slide id="s1"><cosy-text>Hello, my name is Sam.</cosy-text></cosy-slide></cosy-lesson>',
  'en', 'A1'
);
SELECT results_eq(
  $$ SELECT COUNT(*)::int FROM public.student_lesson_content
      WHERE lesson_id = 'lessons/general-english-a1/en-a1-w1-l1-hello.xml' $$,
  ARRAY[1],
  'A second publish replaces the row'
);
SELECT results_eq(
  $$ SELECT content LIKE '%Sam%' FROM public.student_lesson_content
      WHERE lesson_id = 'lessons/general-english-a1/en-a1-w1-l1-hello.xml' $$,
  ARRAY[true],
  'and the row holds the newest body'
);

-- What a body must be.
SELECT throws_ok(
  $$ SELECT public.publish_lesson_draft('curriculums/en/general/A1.json', '<cosy-lesson/>', 'en', 'a1') $$,
  'P0001',
  'Lesson id must be a path under lessons/.',
  'A lesson id outside lessons/ is refused'
);
SELECT throws_ok(
  $$ SELECT public.publish_lesson_draft('lessons/../secrets.xml', '<cosy-lesson/>', 'en', 'a1') $$,
  'P0001',
  'Lesson id must be a path under lessons/.',
  'A path that walks up the tree is refused'
);
SELECT throws_ok(
  $$ SELECT public.publish_lesson_draft('lessons/general-english-a1/en-a1-w1-l1-hello.xml', '{"slides":[]}', 'en', 'a1') $$,
  'P0001',
  'A published lesson body must be lesson XML.',
  'A JSON body is refused'
);
SELECT throws_ok(
  $$ SELECT public.publish_lesson_draft('lessons/general-english-a1/en-a1-w1-l1-hello.xml', '<html><body>nope</body></html>', 'en', 'a1') $$,
  'P0001',
  'A published lesson body must carry a <cosy-lesson> or <lesson> root.',
  'A body without a lesson root is refused'
);
SELECT throws_ok(
  $$ SELECT public.publish_lesson_draft('lessons/general-english-a1/en-a1-w1-l1-hello.xml',
       '<cosy-lesson id="x"><cosy-teacher-notes>Answer: Maria</cosy-teacher-notes></cosy-lesson>', 'en', 'a1') $$,
  'P0001',
  'A published lesson cannot carry teacher notes.',
  'Teacher notes never reach the learner body'
);
SELECT throws_ok(
  $$ SELECT public.publish_lesson_draft('lessons/general-english-a1/en-a1-w1-l1-hello.xml', '   ', 'en', 'a1') $$,
  'P0001',
  'A published lesson needs a body.',
  'An empty body is refused'
);

-- A learner reads the published body; a visitor cannot call the function at all.
SELECT tests.publish_authenticate_as('bbbbbbbb-0000-0000-0000-0000000000f4'::UUID);
SELECT results_eq(
  $$ SELECT public.get_published_lesson('lessons/general-english-a1/en-a1-w1-l1-hello.xml') LIKE '%Sam%' $$,
  ARRAY[true],
  'A signed-in learner reads the published body'
);
SELECT results_eq(
  $$ SELECT public.get_published_lesson('lessons/general-english-a1/en-a1-w1-l1-nowhere.xml') IS NULL $$,
  ARRAY[true],
  'A lesson that was never published reads as null, so the page falls back to the file'
);

SELECT tests.publish_clear_authentication();
SELECT throws_ok(
  $$ SELECT public.get_published_lesson('lessons/general-english-a1/en-a1-w1-l1-hello.xml') $$,
  '42501',
  NULL,
  'A visitor has no execute privilege on the published-body function'
);

-- A teacher who authors may publish too.
SELECT tests.publish_authenticate_as('bbbbbbbb-0000-0000-0000-0000000000f2'::UUID);
SELECT lives_ok(
  $$ SELECT public.publish_lesson_draft('lessons/general-english-a1/en-a1-w1-l2-how-are-you.xml',
       '<cosy-lesson id="en-a1-w1-l2"><cosy-slide id="s1"><cosy-text>How are you?</cosy-text></cosy-slide></cosy-lesson>',
       'en', 'A1') $$,
  'A teacher with an author grant publishes'
);

RESET ROLE;
SELECT * FROM finish();
ROLLBACK;
