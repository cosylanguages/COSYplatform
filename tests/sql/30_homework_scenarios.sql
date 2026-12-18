\set ON_ERROR_STOP on
BEGIN;

-- 1. The migration repaired the history it found: the graded submission's words are on the
-- student's homework row, and the row no longer says it is still with the teacher.
DO $$
DECLARE row record;
BEGIN
  SELECT status, feedback, reviewed_at INTO row
    FROM public.homework_assignments
   WHERE homework_id = 'aaaaaaaa-0000-4000-8000-000000000001';
  IF row.status <> 'reviewed' THEN
    RAISE EXCEPTION 'backfill left the homework as %, not reviewed', row.status;
  END IF;
  IF row.feedback IS DISTINCT FROM 'Ottimo uso del passato prossimo.' THEN
    RAISE EXCEPTION 'backfill did not carry the teacher''s words: %', row.feedback;
  END IF;
  IF row.reviewed_at IS NULL THEN
    RAISE EXCEPTION 'backfill left reviewed_at empty, so the queue cannot date the feedback';
  END IF;
END $$;

-- 2. The recap that was already written now names the homework it answers.
DO $$
DECLARE linked uuid;
BEGIN
  SELECT recap_id INTO linked
    FROM public.homework_assignments
   WHERE homework_id = 'aaaaaaaa-0000-4000-8000-000000000001';
  IF linked IS DISTINCT FROM 'cccccccc-0000-4000-8000-000000000001'::uuid THEN
    RAISE EXCEPTION 'backfill did not link the recap, got %', linked;
  END IF;
END $$;

-- 3. Grading now reaches the student without the backfill: a fresh submission and a fresh row.
INSERT INTO public.homework_assignments
  (homework_id, student_id, teacher_id, course_id, lesson_id, title, status)
VALUES
  ('aaaaaaaa-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111',
   '22222222-2222-4222-8222-222222222222', 'general-it-b1', 'lessons/it-b1/4.json',
   'Descrivi la foto', 'submitted');

INSERT INTO public.lesson_submissions
  (id, student_id, lesson_id, field_key, status)
VALUES
  ('bbbbbbbb-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111',
   'lessons/it-b1/4.json', 'homework:writing', 'submitted');

UPDATE public.lesson_submissions
   SET status = 'reviewed', feedback = 'Buona descrizione.', reviewed_at = NOW()
 WHERE id = 'bbbbbbbb-0000-4000-8000-000000000002';

DO $$
DECLARE row record;
BEGIN
  SELECT status, feedback, reviewed_at INTO row
    FROM public.homework_assignments
   WHERE homework_id = 'aaaaaaaa-0000-4000-8000-000000000002';
  IF row.status <> 'reviewed' OR row.feedback IS DISTINCT FROM 'Buona descrizione.' OR row.reviewed_at IS NULL THEN
    RAISE EXCEPTION 'grading did not reach the homework row: % / % / %', row.status, row.feedback, row.reviewed_at;
  END IF;
END $$;

-- 4. Grading again does not rewrite an answer the student may already have read.
UPDATE public.lesson_submissions
   SET feedback = 'Riscritto dopo.'
 WHERE id = 'bbbbbbbb-0000-4000-8000-000000000002';

DO $$
DECLARE word text;
BEGIN
  SELECT feedback INTO word FROM public.homework_assignments
   WHERE homework_id = 'aaaaaaaa-0000-4000-8000-000000000002';
  IF word IS DISTINCT FROM 'Buona descrizione.' THEN
    RAISE EXCEPTION 'a second edit overwrote the feedback the student was shown: %', word;
  END IF;
END $$;

-- 5. A row that was never handed in is not marked reviewed behind the student's back.
INSERT INTO public.homework_assignments
  (homework_id, student_id, teacher_id, course_id, lesson_id, title, status)
VALUES
  ('aaaaaaaa-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111',
   '22222222-2222-4222-8222-222222222222', 'general-it-b1', 'lessons/it-b1/5.json',
   'Ancora da fare', 'assigned');

INSERT INTO public.lesson_submissions
  (id, student_id, lesson_id, field_key, status)
VALUES
  ('bbbbbbbb-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111',
   'lessons/it-b1/5.json', 'homework:writing', 'submitted');

UPDATE public.lesson_submissions
   SET status = 'reviewed', feedback = 'Non richiesto.', reviewed_at = NOW()
 WHERE id = 'bbbbbbbb-0000-4000-8000-000000000003';

DO $$
DECLARE row record;
BEGIN
  SELECT status, feedback INTO row FROM public.homework_assignments
   WHERE homework_id = 'aaaaaaaa-0000-4000-8000-000000000003';
  IF row.status <> 'assigned' OR row.feedback IS NOT NULL THEN
    RAISE EXCEPTION 'unsubmitted work was marked reviewed (% / %)', row.status, row.feedback;
  END IF;
END $$;

-- 6. A recap written now links its lesson's homework, and only that homework.
INSERT INTO public.homework_assignments
  (homework_id, student_id, teacher_id, course_id, lesson_id, title, status)
VALUES
  ('aaaaaaaa-0000-4000-8000-000000000004', '11111111-1111-4111-8111-111111111111',
   '22222222-2222-4222-8222-222222222222', 'general-it-b1', 'lessons/it-b1/6.json',
  'Racconto nuovo', 'submitted');

INSERT INTO public.lesson_recaps
  (recap_id, student_id, teacher_id, course_id, lesson_id, lesson_title)
VALUES
  ('cccccccc-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111',
   '22222222-2222-4222-8222-222222222222', 'general-it-b1', 'lessons/it-b1/6.json',
   'Raccontare un episodio');

DO $$
DECLARE linked uuid; untouched uuid;
BEGIN
  SELECT recap_id INTO linked FROM public.homework_assignments
   WHERE homework_id = 'aaaaaaaa-0000-4000-8000-000000000004';
  IF linked IS DISTINCT FROM 'cccccccc-0000-4000-8000-000000000002'::uuid THEN
    RAISE EXCEPTION 'a new recap did not link its homework, got %', linked;
  END IF;
  SELECT recap_id INTO untouched FROM public.homework_assignments
   WHERE homework_id = 'aaaaaaaa-0000-4000-8000-000000000003';
  IF untouched IS NOT NULL THEN
    RAISE EXCEPTION 'a recap for one lesson linked homework from another';
  END IF;
END $$;

-- 7. Another student's homework is never touched by a recap, even for the same lesson.
INSERT INTO public.profiles (id, display_name, role) VALUES
  ('44444444-4444-4444-8444-444444444444', 'Other student', 'student');
INSERT INTO public.homework_assignments
  (homework_id, student_id, course_id, lesson_id, title, status)
VALUES
  ('aaaaaaaa-0000-4000-8000-000000000005', '44444444-4444-4444-8444-444444444444',
   'general-it-b1', 'lessons/it-b1/6.json', 'Altro compito', 'submitted');

INSERT INTO public.lesson_recaps
  (recap_id, student_id, course_id, lesson_id, lesson_title)
VALUES
  ('cccccccc-0000-4000-8000-000000000003', '11111111-1111-4111-8111-111111111111',
   'general-it-b1', 'lessons/it-b1/7.json', 'Lezione di un altro studente');

DO $$
DECLARE linked uuid;
BEGIN
  SELECT recap_id INTO linked FROM public.homework_assignments
   WHERE homework_id = 'aaaaaaaa-0000-4000-8000-000000000005';
  IF linked IS NOT NULL THEN
    RAISE EXCEPTION 'a recap reached another student''s homework';
  END IF;
END $$;

-- 8. Two recaps for one lesson: the newest is the one that answers the homework, because a
-- rewritten recap is a correction of the last one, not a second answer.
INSERT INTO public.lesson_recaps
  (recap_id, student_id, course_id, lesson_id, lesson_title)
VALUES
  ('cccccccc-0000-4000-8000-000000000004', '11111111-1111-4111-8111-111111111111',
   'general-it-b1', 'lessons/it-b1/6.json', 'Raccontare un episodio, riscritto');

DO $$
DECLARE linked uuid;
BEGIN
  SELECT recap_id INTO linked FROM public.homework_assignments
   WHERE homework_id = 'aaaaaaaa-0000-4000-8000-000000000004';
  IF linked IS DISTINCT FROM 'cccccccc-0000-4000-8000-000000000004'::uuid THEN
    RAISE EXCEPTION 'the newest recap did not take over the link, got %', linked;
  END IF;
END $$;

-- 9. The student's own list carries the link, and nobody else's rows.
INSERT INTO auth._current (uid) VALUES ('11111111-1111-4111-8111-111111111111');
SET LOCAL ROLE authenticated;

DO $$
DECLARE linked uuid; foreign_rows int;
BEGIN
  SELECT recap_id INTO linked
    FROM public.list_my_homework()
   WHERE title = 'Racconto nuovo';
  IF linked IS DISTINCT FROM 'cccccccc-0000-4000-8000-000000000004'::uuid THEN
    RAISE EXCEPTION 'list_my_homework did not hand back the recap link, got %', linked;
  END IF;

  SELECT COUNT(*) INTO foreign_rows FROM public.list_my_homework() WHERE title = 'Altro compito';
  IF foreign_rows <> 0 THEN
    RAISE EXCEPTION 'list_my_homework returned another student''s work';
  END IF;
END $$;

RESET ROLE;

SELECT 'homework checks passed' AS result;
ROLLBACK;
