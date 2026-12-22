-- Lesson Studio: a lesson is slides with stages, not one slide per block.
--
-- The Studio sends `blocks` with the grouping attached to every block:
--   slideId     the slide the block belongs to (stable id)
--   slideStart  true on the first block of a slide
--   slideTitle  the slide title, up to 120 characters (may be empty)
--   slideStage  one of the journey stages ('warm-up', 'input', 'grammar', ...), may be empty
-- Blocks without slideStart keep the old behaviour (one slide per block, 'Part N'), so every
-- draft written before this migration publishes exactly as it did.
-- Everything else is unchanged from 20261123000000.

-- Grammar focus block for Lesson Studio:
--   grammar_focus { id, type, grammarId, title?, display? }
--     grammarId  a COSYmanuals grammar point id like 'en-a2-used-to' (<lang>-<level>-<slug>), 1-100 characters
--     title      optional heading shown above the explanation, up to 120 characters
--     display    optional 'embed' (default) or 'link'
-- Students get { type:'grammar-focus', grammarId, title?, display } which student.html and teacher.html
-- already render (shared/js/grammar-focus.js). The lesson stores only the id, never the manual's text.
-- Everything else is unchanged from 20261117000000.

-- Teacher notes for Lesson Studio, and a teacher view of a published Studio lesson.
--
-- Block: teacher_note { id, type, text }  1-2000 characters. It is not a slide. It is stored
-- (never in the student body) in lesson_protected as kind 'teacher-notes':
--   { schemaVersion: 1, notes: [ { slide: <0-based slide index>, texts: [ ... ] } ] }
-- and attaches to the next visible block; notes after the last block go with the last slide.
-- A lesson that has only notes is refused.
--
-- public.get_studio_lesson_teacher_view(lesson_id): for founders and teachers who may read the
-- lesson (same gate as the student body: public.can_read_published_studio_lesson). Returns
--   { body, answerKey, notes }
-- so the live classroom can show the lesson with its answer key and notes. Students get an error.
-- The teacher RLS policy on lesson_protected compares language names with codes ('English' vs
-- 'en'), so this function is the reliable way to read these rows.
-- publish_lesson_studio_draft is otherwise unchanged from 20261117000000.

CREATE OR REPLACE FUNCTION public.publish_lesson_studio_draft(
  p_draft_id TEXT, p_course_id TEXT, p_lesson_number INTEGER
) RETURNS TEXT
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_draft public.lesson_studio_drafts%ROWTYPE;
  v_course public.courses%ROWTYPE;
  v_lesson_id TEXT;
  v_student_body JSONB;
  v_protected_answers JSONB;
  v_slides JSONB := '[]'::JSONB;
  v_block JSONB;
  v_elements JSONB;
  v_block_index INTEGER := 0;
  v_slug TEXT;
  v_pending JSONB := '[]'::JSONB;
  v_grouped BOOLEAN;
  v_notes JSONB := '[]'::JSONB;
BEGIN
  IF v_user_id IS NULL OR NOT public.can_author_lessons_for_user(v_user_id) THEN
    RAISE EXCEPTION 'You are not authorized to publish lessons.';
  END IF;
  IF p_lesson_number IS NULL OR p_lesson_number < 1 THEN
    RAISE EXCEPTION 'Lesson number must be a positive integer.';
  END IF;
  SELECT * INTO v_draft FROM public.lesson_studio_drafts
    WHERE id = p_draft_id AND (owner_id = v_user_id OR public.is_founder(v_user_id));
  IF NOT FOUND THEN RAISE EXCEPTION 'Draft not found or access denied.'; END IF;
  IF jsonb_typeof(v_draft.document) IS DISTINCT FROM 'object'
     OR v_draft.document->>'schemaVersion' IS DISTINCT FROM '1'
     OR jsonb_typeof(v_draft.document->'blocks') IS DISTINCT FROM 'array'
     OR NULLIF(trim(v_draft.document->>'title'), '') IS NULL THEN
    RAISE EXCEPTION 'Draft document is not a valid COSY Studio lesson.';
  END IF;
  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(v_draft.document->'blocks') AS block_rows(block_doc)
    WHERE jsonb_typeof(block_doc) IS DISTINCT FROM 'object'
       OR NULLIF(block_doc->>'id', '') IS NULL
       OR block_doc->>'type' NOT IN ('text', 'fill_blank', 'vocab_list', 'quiz', 'discussion', 'essay', 'correction', 'matching',
                                'true_false', 'word_order', 'sort_columns', 'put_in_order',
                                'image', 'audio', 'video', 'pdf',
                                'flashcards', 'memory_match',
                                'hangman', 'anagram', 'word_search', 'crossword',
                                'heading', 'teacher_note', 'grammar_focus')
       OR (block_doc->>'type' = 'text' AND jsonb_typeof(block_doc->'content') IS DISTINCT FROM 'string')
       OR (block_doc->>'type' = 'teacher_note' AND CASE
         WHEN jsonb_typeof(block_doc->'text') = 'string'
           THEN NULLIF(trim(block_doc->>'text'), '') IS NULL OR char_length(trim(block_doc->>'text')) > 2000
         ELSE TRUE
       END)
       OR (block_doc->>'type' = 'grammar_focus' AND (
         jsonb_typeof(block_doc->'grammarId') IS DISTINCT FROM 'string'
         OR char_length(block_doc->>'grammarId') > 100
         OR trim(block_doc->>'grammarId') !~ '^[a-z]{2,3}-[a-z0-9]+-[a-z0-9][a-z0-9-]*$'
         OR (block_doc->'title' IS NOT NULL AND (jsonb_typeof(block_doc->'title') IS DISTINCT FROM 'string'
             OR char_length(trim(block_doc->>'title')) > 120))
         OR (block_doc->'display' IS NOT NULL AND (jsonb_typeof(block_doc->'display') IS DISTINCT FROM 'string'
             OR block_doc->>'display' NOT IN ('embed', 'link')))
       ))
       OR (block_doc->>'type' = 'heading' AND CASE
         WHEN jsonb_typeof(block_doc->'text') = 'string'
           THEN NULLIF(trim(block_doc->>'text'), '') IS NULL OR char_length(trim(block_doc->>'text')) > 120
         ELSE TRUE
       END)
       OR (block_doc->>'type' = 'heading' AND block_doc->'subtitle' IS NOT NULL AND CASE
         WHEN jsonb_typeof(block_doc->'subtitle') = 'string' THEN char_length(trim(block_doc->>'subtitle')) > 200
         ELSE TRUE
       END)
       OR (block_doc->>'type' = 'fill_blank' AND (
         jsonb_typeof(block_doc->'prompt') IS DISTINCT FROM 'string'
         OR jsonb_typeof(block_doc->'answers') IS DISTINCT FROM 'array'
         OR EXISTS (
           SELECT 1 FROM jsonb_array_elements(block_doc->'answers') AS answer_rows(answer_doc)
           WHERE jsonb_typeof(answer_doc) IS DISTINCT FROM 'string'
         )
       ))
       OR (block_doc->>'type' = 'vocab_list' AND (
         jsonb_typeof(block_doc->'items') IS DISTINCT FROM 'array'
         OR EXISTS (
           SELECT 1 FROM jsonb_array_elements(block_doc->'items') AS item_rows(item_doc)
           WHERE jsonb_typeof(item_doc) IS DISTINCT FROM 'object'
              OR jsonb_typeof(item_doc->'word') IS DISTINCT FROM 'string'
         )
       ))
       OR (block_doc->>'type' = 'quiz' AND (
         jsonb_typeof(block_doc->'question') IS DISTINCT FROM 'string'
         OR jsonb_typeof(block_doc->'options') IS DISTINCT FROM 'array'
         OR jsonb_typeof(block_doc->'answer') IS DISTINCT FROM 'string'
         OR EXISTS (
           SELECT 1 FROM jsonb_array_elements(block_doc->'options') AS option_rows(option_doc)
           WHERE jsonb_typeof(option_doc) IS DISTINCT FROM 'string'
         )
         OR NOT ((block_doc->'options') @> jsonb_build_array(block_doc->>'answer'))
       ))
       OR (block_doc->>'type' = 'discussion' AND (
         jsonb_typeof(block_doc->'prompts') IS DISTINCT FROM 'array'
         OR EXISTS (
           SELECT 1 FROM jsonb_array_elements(block_doc->'prompts') AS prompt_rows(prompt_doc)
           WHERE jsonb_typeof(prompt_doc) IS DISTINCT FROM 'string'
         )
       ))
       OR (block_doc->>'type' = 'essay' AND jsonb_typeof(block_doc->'prompt') IS DISTINCT FROM 'string')
       OR (block_doc->>'type' = 'fill_blank' AND block_doc->'bank' IS NOT NULL AND (
         jsonb_typeof(block_doc->'bank') IS DISTINCT FROM 'array'
         OR EXISTS (
           SELECT 1 FROM jsonb_array_elements(block_doc->'bank') AS bank_rows(bank_doc)
           WHERE jsonb_typeof(bank_doc) IS DISTINCT FROM 'string'
         )
       ))
       OR (block_doc->>'type' = 'true_false' AND CASE
         WHEN jsonb_typeof(block_doc->'statements') = 'array' THEN (
           jsonb_array_length(block_doc->'statements') < 1
           OR EXISTS (
             SELECT 1 FROM jsonb_array_elements(block_doc->'statements') AS st_rows(st)
             WHERE jsonb_typeof(st) IS DISTINCT FROM 'object'
                OR jsonb_typeof(st->'text') IS DISTINCT FROM 'string'
                OR NULLIF(trim(st->>'text'), '') IS NULL
                OR jsonb_typeof(st->'answer') IS DISTINCT FROM 'boolean'
           )
         )
         ELSE TRUE
       END)
       OR (block_doc->>'type' = 'word_order' AND CASE
         WHEN jsonb_typeof(block_doc->'sentences') = 'array' THEN (
           jsonb_array_length(block_doc->'sentences') < 1
           OR EXISTS (
             SELECT 1 FROM jsonb_array_elements(block_doc->'sentences') AS s_rows(s)
             WHERE jsonb_typeof(s) IS DISTINCT FROM 'string'
                OR array_length(regexp_split_to_array(trim(s #>> '{}'), '\s+'), 1) < 3
           )
         )
         ELSE TRUE
       END)
       OR (block_doc->>'type' = 'sort_columns' AND CASE
         WHEN jsonb_typeof(block_doc->'columns') = 'array' AND jsonb_typeof(block_doc->'items') = 'array' THEN (
           jsonb_array_length(block_doc->'columns') < 2
           OR jsonb_array_length(block_doc->'items') < 2
           OR EXISTS (
             SELECT 1 FROM jsonb_array_elements(block_doc->'columns') AS c_rows(c)
             WHERE jsonb_typeof(c) IS DISTINCT FROM 'string' OR NULLIF(trim(c #>> '{}'), '') IS NULL
           )
           OR (SELECT count(DISTINCT lower(trim(c #>> '{}'))) FROM jsonb_array_elements(block_doc->'columns') AS c)
              <> jsonb_array_length(block_doc->'columns')
           OR EXISTS (
             SELECT 1 FROM jsonb_array_elements(block_doc->'items') AS i_rows(it)
             WHERE jsonb_typeof(it) IS DISTINCT FROM 'object'
                OR jsonb_typeof(it->'text') IS DISTINCT FROM 'string'
                OR NULLIF(trim(it->>'text'), '') IS NULL
                OR jsonb_typeof(it->'column') IS DISTINCT FROM 'string'
                OR NOT ((block_doc->'columns') @> jsonb_build_array(it->>'column'))
           )
         )
         ELSE TRUE
       END)
       OR (block_doc->>'type' = 'put_in_order' AND CASE
         WHEN jsonb_typeof(block_doc->'items') = 'array' THEN (
           jsonb_array_length(block_doc->'items') < 3
           OR EXISTS (
             SELECT 1 FROM jsonb_array_elements(block_doc->'items') AS o_rows(o)
             WHERE jsonb_typeof(o) IS DISTINCT FROM 'string' OR NULLIF(trim(o #>> '{}'), '') IS NULL
           )
           OR (SELECT count(DISTINCT lower(trim(o #>> '{}'))) FROM jsonb_array_elements(block_doc->'items') AS o)
              <> jsonb_array_length(block_doc->'items')
         )
         ELSE TRUE
       END)
       OR (block_doc->>'type' IN ('image', 'audio', 'video', 'pdf') AND NOT public.studio_media_block_ok(block_doc))
       OR (block_doc->>'type' = 'flashcards' AND CASE
         WHEN jsonb_typeof(block_doc->'cards') = 'array' THEN (
           jsonb_array_length(block_doc->'cards') < 1
           OR jsonb_array_length(block_doc->'cards') > 60
           OR EXISTS (
             SELECT 1 FROM jsonb_array_elements(block_doc->'cards') AS card_rows(card)
             WHERE jsonb_typeof(card) IS DISTINCT FROM 'object'
                OR jsonb_typeof(card->'front') IS DISTINCT FROM 'string'
                OR jsonb_typeof(card->'back') IS DISTINCT FROM 'string'
                OR NULLIF(trim(card->>'front'), '') IS NULL
                OR NULLIF(trim(card->>'back'), '') IS NULL
                OR char_length(trim(card->>'front')) > 200
                OR char_length(trim(card->>'back')) > 200
           )
         )
         ELSE TRUE
       END)
       OR (block_doc->>'type' = 'memory_match' AND CASE
         WHEN jsonb_typeof(block_doc->'pairs') = 'array' THEN (
           jsonb_array_length(block_doc->'pairs') < 3
           OR jsonb_array_length(block_doc->'pairs') > 12
           OR EXISTS (
             SELECT 1 FROM jsonb_array_elements(block_doc->'pairs') AS pair_rows(pair_doc)
             WHERE jsonb_typeof(pair_doc) IS DISTINCT FROM 'object'
                OR jsonb_typeof(pair_doc->'a') IS DISTINCT FROM 'string'
                OR jsonb_typeof(pair_doc->'b') IS DISTINCT FROM 'string'
                OR NULLIF(trim(pair_doc->>'a'), '') IS NULL
                OR NULLIF(trim(pair_doc->>'b'), '') IS NULL
                OR char_length(trim(pair_doc->>'a')) > 60
                OR char_length(trim(pair_doc->>'b')) > 60
           )
           -- Every one of the 2n sides must be different, or "a match" is ambiguous.
           OR (SELECT count(DISTINCT lower(trim(side)))
                 FROM jsonb_array_elements(block_doc->'pairs') AS p,
                      LATERAL unnest(ARRAY[p->>'a', p->>'b']) AS side)
              <> 2 * jsonb_array_length(block_doc->'pairs')
         )
         ELSE TRUE
       END)
       OR (block_doc->>'type' = 'hangman' AND CASE
         WHEN jsonb_typeof(block_doc->'words') = 'array' THEN (
           jsonb_array_length(block_doc->'words') < 1
           OR jsonb_array_length(block_doc->'words') > 20
           OR EXISTS (
             SELECT 1 FROM jsonb_array_elements(block_doc->'words') AS word_rows(w)
             WHERE jsonb_typeof(w) IS DISTINCT FROM 'object'
                OR jsonb_typeof(w->'word') IS DISTINCT FROM 'string'
                OR NULLIF(trim(w->>'word'), '') IS NULL
                OR char_length(trim(w->>'word')) < 2
                OR char_length(trim(w->>'word')) > 30
                OR (w->'hint' IS NOT NULL AND (
                      jsonb_typeof(w->'hint') IS DISTINCT FROM 'string'
                      OR char_length(trim(w->>'hint')) > 120))
                OR trim(w->>'word') !~ '[^[:space:][:digit:][:punct:]]'
           )
           OR (SELECT count(DISTINCT lower(trim(w->>'word'))) FROM jsonb_array_elements(block_doc->'words') AS d(w))
              <> jsonb_array_length(block_doc->'words')
         )
         ELSE TRUE
       END)
       OR (block_doc->>'type' = 'anagram' AND CASE
         WHEN jsonb_typeof(block_doc->'words') = 'array' THEN (
           jsonb_array_length(block_doc->'words') < 1
           OR jsonb_array_length(block_doc->'words') > 20
           OR EXISTS (
             SELECT 1 FROM jsonb_array_elements(block_doc->'words') AS word_rows(w)
             WHERE jsonb_typeof(w) IS DISTINCT FROM 'object'
                OR jsonb_typeof(w->'word') IS DISTINCT FROM 'string'
                OR NULLIF(trim(w->>'word'), '') IS NULL
                OR char_length(trim(w->>'word')) < 3
                OR char_length(trim(w->>'word')) > 30
                OR (w->'hint' IS NOT NULL AND (
                      jsonb_typeof(w->'hint') IS DISTINCT FROM 'string'
                      OR char_length(trim(w->>'hint')) > 120))
                OR trim(w->>'word') ~ '\s'
           )
           OR (SELECT count(DISTINCT lower(trim(w->>'word'))) FROM jsonb_array_elements(block_doc->'words') AS d(w))
              <> jsonb_array_length(block_doc->'words')
         )
         ELSE TRUE
       END)
       OR (block_doc->>'type' = 'word_search' AND CASE
         WHEN jsonb_typeof(block_doc->'words') = 'array' THEN (
           jsonb_array_length(block_doc->'words') < 3
           OR jsonb_array_length(block_doc->'words') > 12
           OR EXISTS (
             SELECT 1 FROM jsonb_array_elements(block_doc->'words') AS word_rows(w)
             WHERE jsonb_typeof(w) IS DISTINCT FROM 'string'
                OR NULLIF(trim(w #>> '{}'), '') IS NULL
                OR char_length(trim(w #>> '{}')) < 3
                OR char_length(trim(w #>> '{}')) > 12
                OR trim(w #>> '{}') ~ '\s'
           )
           OR (SELECT count(DISTINCT lower(trim(w #>> '{}'))) FROM jsonb_array_elements(block_doc->'words') AS d(w))
              <> jsonb_array_length(block_doc->'words')
           OR (block_doc->'directions' IS NOT NULL AND (
                 jsonb_typeof(block_doc->'directions') IS DISTINCT FROM 'string'
                 OR block_doc->>'directions' NOT IN ('basic', 'all')))
         )
         ELSE TRUE
       END)
       OR (block_doc->>'type' = 'crossword' AND CASE
         WHEN jsonb_typeof(block_doc->'entries') = 'array' THEN (
           jsonb_array_length(block_doc->'entries') < 3
           OR jsonb_array_length(block_doc->'entries') > 15
           OR EXISTS (
             SELECT 1 FROM jsonb_array_elements(block_doc->'entries') AS entry_rows(e)
             WHERE jsonb_typeof(e) IS DISTINCT FROM 'object'
                OR jsonb_typeof(e->'word') IS DISTINCT FROM 'string'
                OR jsonb_typeof(e->'clue') IS DISTINCT FROM 'string'
                OR NULLIF(trim(e->>'word'), '') IS NULL
                OR NULLIF(trim(e->>'clue'), '') IS NULL
                OR char_length(trim(e->>'word')) < 2
                OR char_length(trim(e->>'word')) > 15
                OR char_length(trim(e->>'clue')) > 120
                OR trim(e->>'word') ~ '\s'
           )
           OR (SELECT count(DISTINCT lower(trim(e->>'word'))) FROM jsonb_array_elements(block_doc->'entries') AS d(e))
              <> jsonb_array_length(block_doc->'entries')
         )
         ELSE TRUE
       END)
       OR (block_doc->>'type' = 'matching' AND CASE
         WHEN jsonb_typeof(block_doc->'pairs') = 'array' THEN (
           jsonb_array_length(block_doc->'pairs') < 2
           OR EXISTS (
             SELECT 1 FROM jsonb_array_elements(block_doc->'pairs') AS pair_rows(pair_doc)
             WHERE jsonb_typeof(pair_doc) IS DISTINCT FROM 'object'
                OR jsonb_typeof(pair_doc->'left') IS DISTINCT FROM 'string'
                OR jsonb_typeof(pair_doc->'right') IS DISTINCT FROM 'string'
                OR NULLIF(trim(pair_doc->>'left'), '') IS NULL
                OR NULLIF(trim(pair_doc->>'right'), '') IS NULL
           )
           -- Right-hand items must be distinct, or the pairing is ambiguous.
           OR (SELECT count(DISTINCT lower(trim(p->>'right'))) FROM jsonb_array_elements(block_doc->'pairs') AS p)
              <> jsonb_array_length(block_doc->'pairs')
         )
         ELSE TRUE
       END)
       OR (block_doc->>'type' = 'correction' AND (
         jsonb_typeof(block_doc->'pairs') IS DISTINCT FROM 'array'
         OR EXISTS (
           SELECT 1 FROM jsonb_array_elements(block_doc->'pairs') AS pair_rows(pair_doc)
           WHERE jsonb_typeof(pair_doc) IS DISTINCT FROM 'object'
              OR jsonb_typeof(pair_doc->'incorrect') IS DISTINCT FROM 'string'
              OR jsonb_typeof(pair_doc->'correct') IS DISTINCT FROM 'string'
         )
       ))
  ) THEN
    RAISE EXCEPTION 'Draft contains an invalid or unsupported lesson block.';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements(v_draft.document->'blocks') AS b(block_doc)
    WHERE block_doc->>'type' <> 'teacher_note'
  ) THEN
    RAISE EXCEPTION 'A lesson needs at least one block students can see.';
  END IF;
  SELECT * INTO v_course FROM public.courses WHERE id = p_course_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Course not found.'; END IF;
  IF lower(CASE lower(v_course.language)
       WHEN 'english' THEN 'en' WHEN 'french' THEN 'fr'
       WHEN 'italian' THEN 'it' WHEN 'russian' THEN 'ru'
       WHEN 'greek' THEN 'el' WHEN 'spanish' THEN 'es'
       ELSE v_course.language END)
     <> lower(CASE lower(v_draft.language)
       WHEN 'english' THEN 'en' WHEN 'french' THEN 'fr'
       WHEN 'italian' THEN 'it' WHEN 'russian' THEN 'ru'
       WHEN 'greek' THEN 'el' WHEN 'spanish' THEN 'es'
       ELSE v_draft.language END)
     OR upper(v_course.cefr) <> upper(v_draft.level) THEN
    RAISE EXCEPTION 'Course language and level must match the lesson.';
  END IF;
  IF NOT public.is_founder(v_user_id) AND NOT EXISTS (
    SELECT 1 FROM public.teacher_languages tl
    WHERE (tl.user_id = v_user_id OR tl.teacher_id = v_user_id)
      AND lower(tl.language) = lower(CASE lower(v_course.language)
        WHEN 'english' THEN 'en' WHEN 'french' THEN 'fr'
        WHEN 'italian' THEN 'it' WHEN 'russian' THEN 'ru'
        WHEN 'greek' THEN 'el' WHEN 'spanish' THEN 'es'
        ELSE v_course.language END)
  ) THEN RAISE EXCEPTION 'You are not authorized to publish to this course.'; END IF;

  v_lesson_id := 'studio:' || regexp_replace(p_draft_id, '^studio:', '');
  v_slug := trim(both '-' from regexp_replace(lower(v_draft.title), '[^a-z0-9]+', '-', 'g'));
  IF v_slug = '' THEN v_slug := 'studio-lesson'; END IF;

  -- A document written before slides existed carries none of the slide keys, and it must
  -- keep publishing one slide per block. Reading the flag once, before the loop, is what
  -- keeps that true: keying off each block alone made every legacy draft collapse to a
  -- single slide (found by studio_publish_blocks STUDIO-3 and studio_teacher_notes NOTES-6).
  SELECT EXISTS (
    SELECT 1 FROM jsonb_array_elements(v_draft.document->'blocks') AS g(block_doc)
     WHERE g.block_doc ? 'slideId' OR g.block_doc ? 'slideStart'
        OR g.block_doc ? 'slideTitle' OR g.block_doc ? 'slideStage'
  ) INTO v_grouped;

  FOR v_block IN SELECT value FROM jsonb_array_elements(v_draft.document->'blocks')
  LOOP
    -- A teacher note is not a slide: it is shown to the teacher on the next slide.
    IF v_block->>'type' = 'teacher_note' THEN
      v_pending := v_pending || to_jsonb(trim(v_block->>'text'));
      CONTINUE;
    END IF;
    v_block_index := v_block_index + 1;
    IF v_block->>'type' = 'heading' THEN
      v_elements := jsonb_build_array(jsonb_build_object('type','studio-heading','content',trim(v_block->>'text'),
        'subtitle',COALESCE(trim(v_block->>'subtitle'),'')));
    ELSIF v_block->>'type' = 'grammar_focus' THEN
      v_elements := jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('type','grammar-focus',
        'grammarId',trim(v_block->>'grammarId'),
        'title',NULLIF(trim(COALESCE(v_block->>'title','')),''),
        'display',COALESCE(v_block->>'display','embed'))));
    ELSIF v_block->>'type' = 'text' THEN
      v_elements := jsonb_build_array(jsonb_build_object('type','studio-text','content',v_block->>'content'));
    ELSIF v_block->>'type' = 'fill_blank' THEN
      v_elements := jsonb_build_array(
        jsonb_build_object('type','studio-prompt','content',
          (v_block->>'prompt') || COALESCE(
            (SELECT E'\n\nWord box: ' || string_agg(w #>> '{}', ' · ' ORDER BY md5((v_block->>'id') || (w #>> '{}')))
               FROM jsonb_array_elements(CASE WHEN jsonb_typeof(v_block->'bank') = 'array' THEN v_block->'bank' ELSE '[]'::JSONB END) AS w
              HAVING count(*) > 0), '')),
        jsonb_build_object('type','studio-input','fieldKey',v_block->>'id',
          'placeholder','Type your answer...','label','Answer ' || v_block_index));
    ELSIF v_block->>'type' = 'vocab_list' THEN
      -- Only whitelisted fields reach students; any extra field stays in the draft.
      v_elements := jsonb_build_array(jsonb_build_object('type','vocab-cards','items',
        COALESCE((SELECT jsonb_agg(jsonb_build_object(
            'word', i->>'word', 'definition', COALESCE(i->>'definition',''), 'example', COALESCE(i->>'example','')))
          FROM jsonb_array_elements(v_block->'items') AS items(i)), '[]'::JSONB)));
    ELSIF v_block->>'type' = 'quiz' THEN
      -- Options only. The correct answer goes to lesson_protected, never to students.
      v_elements := jsonb_build_array(jsonb_build_object('type','quiz','fieldKey',v_block->>'id',
        'question',v_block->>'question','options',v_block->'options'));
    ELSIF v_block->>'type' = 'discussion' THEN
      v_elements := jsonb_build_array(jsonb_build_object('type','discussion-prompts','prompts',v_block->'prompts'));
    ELSIF v_block->>'type' = 'essay' THEN
      v_elements := jsonb_build_array(
        jsonb_build_object('type','studio-prompt','content',v_block->>'prompt'),
        jsonb_build_object('type','essay'));
    ELSIF v_block->>'type' = 'correction' THEN
      -- Students see the incorrect sentence and type the fix; the fix is protected.
      v_elements := COALESCE((SELECT jsonb_agg(el ORDER BY ord, sub)
        FROM jsonb_array_elements(v_block->'pairs') WITH ORDINALITY AS pairs(pair, ord),
        LATERAL (VALUES
          (1, jsonb_build_object('type','studio-prompt','content',pair->>'incorrect')),
          (2, jsonb_build_object('type','studio-input','fieldKey',(v_block->>'id') || '-' || ord,
              'placeholder','Type the corrected sentence...','label','Correction ' || ord))
        ) AS parts(sub, el)), '[]'::JSONB);
    ELSIF v_block->>'type' = 'matching' THEN
      -- Instructions plus a deterministic shuffled bank of the right-hand items,
      -- then one prompt + input per left item. Pairings stay in the draft/protected key.
      v_elements := jsonb_build_array(jsonb_build_object('type','studio-prompt','content',
        COALESCE(NULLIF(trim(v_block->>'instructions'),''), 'Match each item with its pair.')
        || E'\n\nChoose from: '
        || (SELECT string_agg(p->>'right', ' · ' ORDER BY md5((v_block->>'id') || (p->>'right')))
              FROM jsonb_array_elements(v_block->'pairs') AS p)))
        || COALESCE((SELECT jsonb_agg(el ORDER BY ord, sub)
          FROM jsonb_array_elements(v_block->'pairs') WITH ORDINALITY AS pairs(pair, ord),
          LATERAL (VALUES
            (1, jsonb_build_object('type','studio-prompt','content',pair->>'left')),
            (2, jsonb_build_object('type','studio-input','fieldKey',(v_block->>'id') || '-' || ord,
                'placeholder','Type the matching item...','label','Match ' || ord))
          ) AS parts(sub, el)), '[]'::JSONB);
    ELSIF v_block->>'type' = 'true_false' THEN
      v_elements := COALESCE((SELECT jsonb_agg(jsonb_build_object('type','quiz','fieldKey',(v_block->>'id') || '-' || ord,
          'question',st->>'text','options',jsonb_build_array('True','False')) ORDER BY ord)
        FROM jsonb_array_elements(v_block->'statements') WITH ORDINALITY AS sts(st, ord)), '[]'::JSONB);
    ELSIF v_block->>'type' = 'word_order' THEN
      v_elements := COALESCE((SELECT jsonb_agg(el ORDER BY ord, sub)
        FROM jsonb_array_elements(v_block->'sentences') WITH ORDINALITY AS sents(s, ord),
        LATERAL (VALUES
          (1, jsonb_build_object('type','studio-prompt','content',
              'Put the words in order: ' || public.studio_shuffle_words((v_block->>'id') || ord::text, s #>> '{}'))),
          (2, jsonb_build_object('type','studio-input','fieldKey',(v_block->>'id') || '-' || ord,
              'placeholder','Type the sentence...','label','Sentence ' || ord))
        ) AS parts(sub, el)), '[]'::JSONB);
    ELSIF v_block->>'type' = 'sort_columns' THEN
      v_elements := jsonb_build_array(jsonb_build_object('type','studio-prompt','content',
          COALESCE(NULLIF(trim(v_block->>'instructions'),''), 'Sort each item into the right group.')))
        || COALESCE((SELECT jsonb_agg(jsonb_build_object('type','quiz','fieldKey',(v_block->>'id') || '-' || ord,
            'question',it->>'text','options',v_block->'columns') ORDER BY ord)
          FROM jsonb_array_elements(v_block->'items') WITH ORDINALITY AS its(it, ord)), '[]'::JSONB);
    ELSIF v_block->>'type' = 'put_in_order' THEN
      v_elements := jsonb_build_array(jsonb_build_object('type','studio-prompt','content',
          COALESCE(NULLIF(trim(v_block->>'instructions'),''), 'Put these in the correct order.')))
        || COALESCE((SELECT jsonb_agg(jsonb_build_object('type','quiz','fieldKey',(v_block->>'id') || '-' || n,
            'question','Position ' || n,
            'options',public.studio_shuffle_items(v_block->>'id', v_block->'items')) ORDER BY n)
          FROM generate_series(1, jsonb_array_length(v_block->'items')) AS g(n)), '[]'::JSONB);
    ELSIF v_block->>'type' IN ('image', 'audio', 'pdf')
          OR (v_block->>'type' = 'video' AND v_block->'path' IS NOT NULL) THEN
      v_elements := jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('type','media','kind',v_block->>'type',
        'path',v_block->>'path','alt',NULLIF(trim(v_block->>'alt'),''),'caption',NULLIF(trim(v_block->>'caption'),''))));
    ELSIF v_block->>'type' = 'video' THEN
      v_elements := jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('type','video-embed',
        'provider',v_block #>> '{embed,provider}','id',v_block #>> '{embed,id}','caption',NULLIF(trim(v_block->>'caption'),''))));
    ELSIF v_block->>'type' = 'flashcards' THEN
      v_elements := jsonb_build_array(jsonb_build_object('type','flashcards','cards',
        (SELECT jsonb_agg(jsonb_build_object('front',trim(c->>'front'),'back',trim(c->>'back')) ORDER BY ord)
           FROM jsonb_array_elements(v_block->'cards') WITH ORDINALITY AS cs(c, ord))));
    ELSIF v_block->>'type' = 'memory_match' THEN
      v_elements := jsonb_build_array(jsonb_build_object('type','memory-match','pairs',
        (SELECT jsonb_agg(jsonb_build_object('a',trim(p->>'a'),'b',trim(p->>'b')) ORDER BY ord)
           FROM jsonb_array_elements(v_block->'pairs') WITH ORDINALITY AS ps(p, ord))));
    ELSIF v_block->>'type' IN ('hangman', 'anagram') THEN
      v_elements := jsonb_build_array(jsonb_build_object('type',v_block->>'type','words',
        (SELECT jsonb_agg(jsonb_build_object('word',trim(w->>'word'),'hint',COALESCE(trim(w->>'hint'),'')) ORDER BY ord)
           FROM jsonb_array_elements(v_block->'words') WITH ORDINALITY AS ws(w, ord))));
    ELSIF v_block->>'type' = 'word_search' THEN
      v_elements := jsonb_build_array(jsonb_build_object('type','word-search',
        'directions',COALESCE(v_block->>'directions','basic'),'words',
        (SELECT jsonb_agg(trim(w #>> '{}') ORDER BY ord)
           FROM jsonb_array_elements(v_block->'words') WITH ORDINALITY AS ws(w, ord))));
    ELSIF v_block->>'type' = 'crossword' THEN
      v_elements := jsonb_build_array(jsonb_build_object('type','crossword','entries',
        (SELECT jsonb_agg(jsonb_build_object('word',trim(e->>'word'),'clue',trim(e->>'clue')) ORDER BY ord)
           FROM jsonb_array_elements(v_block->'entries') WITH ORDINALITY AS es(e, ord))));
    ELSE RAISE EXCEPTION 'Unsupported lesson block type: %', v_block->>'type'; END IF;
    -- A block either opens a slide or continues the one the author put it on. A document
    -- written before slides existed carries neither key, so it keeps one slide per block.
    IF NOT v_grouped OR v_block->>'slideStart' = 'true' OR jsonb_array_length(v_slides) = 0 THEN
      v_slides := v_slides || jsonb_build_array(jsonb_build_object(
        'id', COALESCE(NULLIF(v_block->>'slideId',''), 'slide-' || v_block_index),
        'title', COALESCE(NULLIF(trim(v_block->>'slideTitle'), ''),
                          CASE WHEN v_grouped THEN 'Part ' || (jsonb_array_length(v_slides) + 1)
                               ELSE 'Part ' || v_block_index END),
        'stage', COALESCE(v_block->>'slideStage',''),
        'elements', v_elements));
    ELSE
      v_slides := jsonb_set(v_slides,
        ARRAY[(jsonb_array_length(v_slides) - 1)::TEXT, 'elements'],
        (v_slides->(jsonb_array_length(v_slides) - 1)->'elements') || v_elements);
    END IF;
    IF jsonb_array_length(v_pending) > 0 THEN
      v_notes := v_notes || jsonb_build_array(jsonb_build_object('slide',jsonb_array_length(v_slides) - 1,'texts',v_pending));
      v_pending := '[]'::JSONB;
    END IF;
  END LOOP;
  -- Notes written after the last visible block go with the last slide.
  IF jsonb_array_length(v_pending) > 0 THEN
    v_notes := v_notes || jsonb_build_array(jsonb_build_object('slide',jsonb_array_length(v_slides) - 1,'texts',v_pending));
  END IF;

  v_student_body := jsonb_build_object('schemaVersion',1,'title',v_draft.title,'slides',v_slides);
  SELECT jsonb_build_object('schemaVersion',1,'answers',COALESCE(jsonb_agg(entry),'[]'::JSONB))
    INTO v_protected_answers
    FROM (
      SELECT jsonb_build_object('blockId',b->>'id','acceptedAnswers',b->'answers') AS entry
        FROM jsonb_array_elements(v_draft.document->'blocks') AS items(b)
        WHERE b->>'type' = 'fill_blank'
      UNION ALL
      SELECT jsonb_build_object('blockId',b->>'id','acceptedAnswers',jsonb_build_array(b->>'answer'))
        FROM jsonb_array_elements(v_draft.document->'blocks') AS items(b)
        WHERE b->>'type' = 'quiz'
      UNION ALL
      SELECT jsonb_build_object('blockId',(b->>'id') || '-' || ord,'acceptedAnswers',jsonb_build_array(pair->>'correct'))
        FROM jsonb_array_elements(v_draft.document->'blocks') AS items(b),
             jsonb_array_elements(b->'pairs') WITH ORDINALITY AS pairs(pair, ord)
        WHERE b->>'type' = 'correction'
      UNION ALL
      SELECT jsonb_build_object('blockId',(b->>'id') || '-' || ord,'acceptedAnswers',jsonb_build_array(pair->>'right'))
        FROM jsonb_array_elements(v_draft.document->'blocks') AS items(b),
             jsonb_array_elements(b->'pairs') WITH ORDINALITY AS pairs(pair, ord)
        WHERE b->>'type' = 'matching'
      UNION ALL
      SELECT jsonb_build_object('blockId',(b->>'id') || '-' || ord,
               'acceptedAnswers',jsonb_build_array(CASE WHEN (st->>'answer')::boolean THEN 'True' ELSE 'False' END))
        FROM jsonb_array_elements(v_draft.document->'blocks') AS items(b),
             jsonb_array_elements(b->'statements') WITH ORDINALITY AS sts(st, ord)
        WHERE b->>'type' = 'true_false'
      UNION ALL
      SELECT jsonb_build_object('blockId',(b->>'id') || '-' || ord,'acceptedAnswers',jsonb_build_array(trim(s #>> '{}')))
        FROM jsonb_array_elements(v_draft.document->'blocks') AS items(b),
             jsonb_array_elements(b->'sentences') WITH ORDINALITY AS sents(s, ord)
        WHERE b->>'type' = 'word_order'
      UNION ALL
      SELECT jsonb_build_object('blockId',(b->>'id') || '-' || ord,'acceptedAnswers',jsonb_build_array(it->>'column'))
        FROM jsonb_array_elements(v_draft.document->'blocks') AS items(b),
             jsonb_array_elements(b->'items') WITH ORDINALITY AS its(it, ord)
        WHERE b->>'type' = 'sort_columns'
      UNION ALL
      SELECT jsonb_build_object('blockId',(b->>'id') || '-' || ord,'acceptedAnswers',jsonb_build_array(o #>> '{}'))
        FROM jsonb_array_elements(v_draft.document->'blocks') AS items(b),
             jsonb_array_elements(b->'items') WITH ORDINALITY AS ords(o, ord)
        WHERE b->>'type' = 'put_in_order'
    ) AS answer_entries;

  INSERT INTO public.lessons (id,language,cefr,kind,slug,title,summary)
  VALUES (v_lesson_id,v_draft.language,v_draft.level,'lesson',v_slug,v_draft.title,'Created in COSY Lesson Studio')
  ON CONFLICT (id) DO UPDATE SET language=EXCLUDED.language,cefr=EXCLUDED.cefr,
    kind=EXCLUDED.kind,slug=EXCLUDED.slug,title=EXCLUDED.title,summary=EXCLUDED.summary,updated_at=NOW();

  INSERT INTO public.lesson_student_content (lesson_id,body,updated_at)
  VALUES (v_lesson_id,v_student_body::TEXT,NOW())
  ON CONFLICT (lesson_id) DO UPDATE SET body=EXCLUDED.body,updated_at=NOW();

  DELETE FROM public.lesson_protected WHERE lesson_id=v_lesson_id AND kind='answer-key';
  INSERT INTO public.lesson_protected (lesson_id,kind,content)
  VALUES (v_lesson_id,'answer-key',v_protected_answers::TEXT);

  DELETE FROM public.lesson_protected WHERE lesson_id=v_lesson_id AND kind='teacher-notes';
  IF jsonb_array_length(v_notes) > 0 THEN
    INSERT INTO public.lesson_protected (lesson_id,kind,content)
    VALUES (v_lesson_id,'teacher-notes',jsonb_build_object('schemaVersion',1,'notes',v_notes)::TEXT);
  END IF;

  INSERT INTO public.course_lessons (course_id,lesson_id,placement_id,unit,section_number,lesson_number,
    is_optional,is_milestone,is_exam,teacher_led,status)
  VALUES (p_course_id,v_lesson_id,'studio:' || p_draft_id,'COSY Lesson Studio',0,p_lesson_number,
    false,false,false,false,'published')
  ON CONFLICT (course_id,placement_id) DO UPDATE SET lesson_id=EXCLUDED.lesson_id,
    unit=EXCLUDED.unit,section_number=EXCLUDED.section_number,lesson_number=EXCLUDED.lesson_number,status='published';

  -- Remember which files this lesson uses so students can read exactly those.
  DELETE FROM public.lesson_media_refs WHERE lesson_id = v_lesson_id;
  INSERT INTO public.lesson_media_refs (lesson_id, path)
  SELECT DISTINCT v_lesson_id, b->>'path'
    FROM jsonb_array_elements(v_draft.document->'blocks') AS items(b)
   WHERE b->>'type' IN ('image', 'audio', 'video', 'pdf') AND b->>'path' IS NOT NULL;

  UPDATE public.lesson_studio_drafts SET published_lesson_id=v_lesson_id,published_at=NOW(),updated_at=NOW()
    WHERE id=p_draft_id;
  RETURN v_lesson_id;
END;
$$;


REVOKE ALL ON FUNCTION public.publish_lesson_studio_draft(TEXT,TEXT,INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.publish_lesson_studio_draft(TEXT,TEXT,INTEGER) TO authenticated;


CREATE OR REPLACE FUNCTION public.get_studio_lesson_teacher_view(p_lesson_id TEXT)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_body TEXT;
  v_key JSONB;
  v_notes JSONB;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sign in to view this lesson.' USING ERRCODE = '28000';
  END IF;
  IF p_lesson_id IS NULL OR left(p_lesson_id, 7) <> 'studio:' THEN
    RAISE EXCEPTION 'This view is only for studio lessons.' USING ERRCODE = '22023';
  END IF;
  IF NOT (public.is_founder() OR public.is_teacher()) THEN
    RAISE EXCEPTION 'Only teachers can view the teacher version of a lesson.' USING ERRCODE = '42501';
  END IF;
  IF NOT public.can_read_published_studio_lesson(p_lesson_id) THEN
    RAISE EXCEPTION 'You do not have access to this lesson.' USING ERRCODE = '42501';
  END IF;

  SELECT body INTO v_body FROM public.lesson_student_content WHERE lesson_id = p_lesson_id;
  IF v_body IS NULL THEN
    RAISE EXCEPTION 'Lesson content is unavailable.' USING ERRCODE = 'P0002';
  END IF;
  SELECT content::jsonb->'answers' INTO v_key
    FROM public.lesson_protected WHERE lesson_id = p_lesson_id AND kind = 'answer-key' LIMIT 1;
  SELECT content::jsonb->'notes' INTO v_notes
    FROM public.lesson_protected WHERE lesson_id = p_lesson_id AND kind = 'teacher-notes' LIMIT 1;

  RETURN jsonb_build_object(
    'body', v_body::jsonb,
    'answerKey', COALESCE(v_key, '[]'::JSONB),
    'notes', COALESCE(v_notes, '[]'::JSONB));
END;
$$;

REVOKE ALL ON FUNCTION public.get_studio_lesson_teacher_view(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_studio_lesson_teacher_view(TEXT) TO authenticated;
