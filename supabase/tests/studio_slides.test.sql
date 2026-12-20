-- pgTAP: a Studio lesson publishes the author's slides and stages, and an old draft
-- (one slide per block) publishes exactly as before.
-- File: supabase/tests/studio_slides.test.sql
BEGIN;

SELECT plan(8);

CREATE SCHEMA IF NOT EXISTS tests;
CREATE OR REPLACE FUNCTION tests.studio_authenticate_as(p_user_id UUID)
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
VALUES ('aaaaaaaa-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
        'studio-slides-founder@cosy.platform', '', NOW(), NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, role, language_access, course_level)
VALUES ('aaaaaaaa-0000-0000-0000-0000000000d1', 'founder', '{"*"}', '*')
ON CONFLICT (id) DO UPDATE SET role = EXCLUDED.role, language_access = EXCLUDED.language_access, course_level = EXCLUDED.course_level;

INSERT INTO public.courses (id, language, cefr, course_type, title, description, total_lessons, is_public_preview)
VALUES ('studio-slides-en-a2', 'en', 'a2', 'general', 'Studio slides course', 'Test', 3, false)
ON CONFLICT (id) DO NOTHING;

-- Grouped: two slides, the second with a note in the middle.
INSERT INTO public.lesson_studio_drafts (id, owner_id, title, language, level, document) VALUES
('slides-grouped', 'aaaaaaaa-0000-0000-0000-0000000000d1', 'Grouped', 'English', 'A2', $json$
{"schemaVersion":1,"title":"Grouped","language":"English","level":"A2","slides":[
  {"id":"s1","title":"Warm-up","stage":"warm-up"},
  {"id":"s2","title":"Practice","stage":"practice"}],
 "blocks":[
  {"id":"b1","type":"text","content":"Hello","slideId":"s1","slideStart":true,"slideTitle":"Warm-up","slideStage":"warm-up"},
  {"id":"b2","type":"text","content":"Again","slideId":"s1","slideStart":false,"slideTitle":"Warm-up","slideStage":"warm-up"},
  {"id":"b3","type":"text","content":"Practice one","slideId":"s2","slideStart":true,"slideTitle":"Practice","slideStage":"practice"},
  {"id":"b4","type":"teacher_note","text":"Elicit the rule"},
  {"id":"b5","type":"text","content":"Practice two","slideId":"s2","slideStart":false,"slideTitle":"Practice","slideStage":"practice"}
]}$json$::jsonb),
-- Legacy: no grouping keys, so one slide per block with its old id and title.
('slides-legacy', 'aaaaaaaa-0000-0000-0000-0000000000d1', 'Legacy', 'English', 'A2', $json$
{"schemaVersion":1,"title":"Legacy","language":"English","level":"A2","blocks":[
  {"id":"l1","type":"text","content":"One","slideStart":true},
  {"id":"l2","type":"text","content":"Two","slideStart":true}
]}$json$::jsonb);

SELECT tests.studio_authenticate_as('aaaaaaaa-0000-0000-0000-0000000000d1');

SELECT lives_ok($$SELECT public.publish_lesson_studio_draft('slides-grouped', 'studio-slides-en-a2', 1)$$,
  'SLIDES-1: a grouped lesson publishes');

SELECT is(
  (SELECT jsonb_array_length(body::jsonb->'slides') FROM public.lesson_student_content WHERE lesson_id = 'studio:slides-grouped'),
  2,
  'SLIDES-2: two slides, not one slide per block'
);

SELECT is(
  (SELECT body::jsonb->'slides'->0->>'title' FROM public.lesson_student_content WHERE lesson_id = 'studio:slides-grouped'),
  'Warm-up',
  'SLIDES-3: the author''s slide title is kept'
);

SELECT is(
  (SELECT body::jsonb->'slides'->1->>'stage' FROM public.lesson_student_content WHERE lesson_id = 'studio:slides-grouped'),
  'practice',
  'SLIDES-4: the author''s stage is kept'
);

SELECT is(
  (SELECT jsonb_array_length(body::jsonb->'slides'->0->'elements') FROM public.lesson_student_content WHERE lesson_id = 'studio:slides-grouped'),
  2,
  'SLIDES-5: the first slide holds both of its blocks'
);

SELECT is(
  (SELECT body::jsonb->'slides'->1->>'id' FROM public.lesson_student_content WHERE lesson_id = 'studio:slides-grouped'),
  's2',
  'SLIDES-6: the slide keeps the id the author gave it'
);

SELECT lives_ok($$SELECT public.publish_lesson_studio_draft('slides-legacy', 'studio-slides-en-a2', 2)$$,
  'SLIDES-7: an old draft still publishes');

SELECT ok(
  (SELECT jsonb_array_length(body::jsonb->'slides') = 2
      AND body::jsonb->'slides'->0->>'id' = 'slide-1'
      AND body::jsonb->'slides'->0->>'title' = 'Part 1'
      AND body::jsonb->'slides'->0->>'stage' = ''
   FROM public.lesson_student_content WHERE lesson_id = 'studio:slides-legacy'),
  'SLIDES-8: an old draft keeps one slide per block, its old id, title and empty stage'
);

RESET role;

SELECT * FROM finish();
ROLLBACK;
