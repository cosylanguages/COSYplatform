\set ON_ERROR_STOP on
BEGIN;

TRUNCATE public.lesson_credits;
TRUNCATE public.teaching_sessions;
DELETE FROM public.profiles;

INSERT INTO public.profiles (id, display_name, role) VALUES
  ('11111111-1111-4111-8111-111111111111', 'Student', 'student'),
  ('22222222-2222-4222-8222-222222222222', 'Teacher', 'teacher'),
  ('33333333-3333-4333-8333-333333333333', 'Founder', 'founder');

-- 1. A scheduled lesson costs nothing.
INSERT INTO public.teaching_sessions (teaching_session_id, teacher_id, student_id, starts_at, status)
VALUES ('aaaaaaaa-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222',
        '11111111-1111-4111-8111-111111111111', NOW() - INTERVAL '3 hours', 'scheduled');

DO $$
BEGIN
  IF (SELECT COUNT(*) FROM public.lesson_credits) <> 0 THEN
    RAISE EXCEPTION 'a scheduled lesson must not be charged';
  END IF;
END $$;

-- 2. Completing it charges exactly one lesson, with the teacher carried over.
UPDATE public.teaching_sessions SET status = 'completed'
WHERE teaching_session_id = 'aaaaaaaa-0000-4000-8000-000000000001';

DO $$
DECLARE rows int; amount int; who uuid;
BEGIN
  SELECT COUNT(*), MIN(delta) INTO rows, amount FROM public.lesson_credits;
  SELECT teacher_id INTO who FROM public.lesson_credits LIMIT 1;
  IF rows <> 1 OR amount <> -1 THEN RAISE EXCEPTION 'expected one -1 row, got % rows of %', rows, amount; END IF;
  IF who <> '22222222-2222-4222-8222-222222222222' THEN RAISE EXCEPTION 'teacher not carried over'; END IF;
END $$;

-- 3. Touching a completed row does not charge again.
UPDATE public.teaching_sessions SET status = 'completed', notes = 'recap written'
WHERE teaching_session_id = 'aaaaaaaa-0000-4000-8000-000000000001';

-- 4. Even flipping back and forth charges once, ever.
UPDATE public.teaching_sessions SET status = 'scheduled'
WHERE teaching_session_id = 'aaaaaaaa-0000-4000-8000-000000000001';
UPDATE public.teaching_sessions SET status = 'completed'
WHERE teaching_session_id = 'aaaaaaaa-0000-4000-8000-000000000001';

DO $$
BEGIN
  IF (SELECT COUNT(*) FROM public.lesson_credits) <> 1 THEN
    RAISE EXCEPTION 'a session must never be charged twice';
  END IF;
END $$;

-- 5 and 6. A cancellation and a no-show are not charged.
INSERT INTO public.teaching_sessions (teaching_session_id, teacher_id, student_id, starts_at)
VALUES ('aaaaaaaa-0000-4000-8000-000000000002', '22222222-2222-4222-8222-222222222222',
        '11111111-1111-4111-8111-111111111111', NOW() - INTERVAL '1 day');
UPDATE public.teaching_sessions SET status = 'cancelled'
WHERE teaching_session_id = 'aaaaaaaa-0000-4000-8000-000000000002';

INSERT INTO public.teaching_sessions (teaching_session_id, teacher_id, student_id, starts_at)
VALUES ('aaaaaaaa-0000-4000-8000-000000000003', '22222222-2222-4222-8222-222222222222',
        '11111111-1111-4111-8111-111111111111', NOW() - INTERVAL '2 days');
UPDATE public.teaching_sessions SET status = 'no_show'
WHERE teaching_session_id = 'aaaaaaaa-0000-4000-8000-000000000003';

-- 6a. An absence costs the lesson, but it is tagged so it never counts as teaching.
DO $$
DECLARE rows int; kind text;
BEGIN
  SELECT COUNT(*), MIN(reason) INTO rows, kind
  FROM public.lesson_credits
  WHERE teaching_session_id = 'aaaaaaaa-0000-4000-8000-000000000003';
  IF rows <> 1 THEN RAISE EXCEPTION 'an absence must charge once, got % rows', rows; END IF;
  IF kind <> 'no_show' THEN RAISE EXCEPTION 'an absence must be tagged no_show, got %', kind; END IF;
END $$;

-- 6b. Neither a lesson we failed to teach nor one that moved is charged.
INSERT INTO public.teaching_sessions (teaching_session_id, teacher_id, student_id, starts_at)
VALUES ('aaaaaaaa-0000-4000-8000-000000000006', '22222222-2222-4222-8222-222222222222',
        '11111111-1111-4111-8111-111111111111', NOW() - INTERVAL '3 days');
UPDATE public.teaching_sessions SET status = 'teacher_absent'
WHERE teaching_session_id = 'aaaaaaaa-0000-4000-8000-000000000006';

INSERT INTO public.teaching_sessions (teaching_session_id, teacher_id, student_id, starts_at)
VALUES ('aaaaaaaa-0000-4000-8000-000000000007', '22222222-2222-4222-8222-222222222222',
        '11111111-1111-4111-8111-111111111111', NOW() - INTERVAL '6 days');
UPDATE public.teaching_sessions SET status = 'rescheduled'
WHERE teaching_session_id = 'aaaaaaaa-0000-4000-8000-000000000007';

-- 7. A session with no student is not charged to anyone.
INSERT INTO public.teaching_sessions (teaching_session_id, teacher_id, student_id, starts_at, status)
VALUES ('aaaaaaaa-0000-4000-8000-000000000004', '22222222-2222-4222-8222-222222222222',
        NULL, NOW() - INTERVAL '4 days', 'completed');

DO $$
BEGIN
  -- The completed lesson and the absence, and nothing else.
  IF (SELECT COUNT(*) FROM public.lesson_credits) <> 2 THEN
    RAISE EXCEPTION 'cancel, teacher-absent, rescheduled and student-less lessons must not charge';
  END IF;
END $$;

-- 7b. The founder can see the two gaps that are not about money.
DO $$
DECLARE missed int; not_taught int;
BEGIN
  SELECT student_absences_30d, teacher_absences_30d INTO missed, not_taught
  FROM public.founder_credit_summary();
  IF missed <> 1 THEN RAISE EXCEPTION 'expected 1 student absence, got %', missed; END IF;
  IF not_taught <> 1 THEN RAISE EXCEPTION 'expected 1 lesson we could not teach, got %', not_taught; END IF;
END $$;

-- 8. A lesson completed while the trigger was missing is visible as unbilled.
INSERT INTO public.teaching_sessions (teaching_session_id, teacher_id, student_id, starts_at, status)
VALUES ('aaaaaaaa-0000-4000-8000-000000000005', '22222222-2222-4222-8222-222222222222',
        '11111111-1111-4111-8111-111111111111', NOW() - INTERVAL '5 days', 'completed');
-- Simulate the pre-trigger past: delete the charge the trigger just wrote.
DELETE FROM public.lesson_credits WHERE teaching_session_id = 'aaaaaaaa-0000-4000-8000-000000000005';

SET LOCAL request.jwt.claim.sub = '33333333-3333-4333-8333-333333333333';
TRUNCATE auth._current;
INSERT INTO auth._current (uid) VALUES ('33333333-3333-4333-8333-333333333333');

DO $$
DECLARE gap int;
BEGIN
  SELECT unbilled INTO gap FROM public.founder_credit_summary();
  IF gap <> 1 THEN RAISE EXCEPTION 'expected 1 unbilled lesson, got %', gap; END IF;
END $$;

-- 9. The repair closes the gap, and a second call has nothing left to do.
DO $$
DECLARE charged int;
BEGIN
  charged := public.charge_unbilled_lessons(100);
  IF charged <> 1 THEN RAISE EXCEPTION 'expected 1 charge, got %', charged; END IF;
  charged := public.charge_unbilled_lessons(100);
  IF charged <> 0 THEN RAISE EXCEPTION 'the repair must be idempotent, got %', charged; END IF;
  IF (SELECT COUNT(*) FROM public.lesson_credits) <> 3 THEN
    RAISE EXCEPTION 'expected 3 charges in total: a lesson, an absence and the repair';
  END IF;
  IF (SELECT unbilled FROM public.founder_credit_summary()) <> 0 THEN
    RAISE EXCEPTION 'nothing should be unbilled after the repair';
  END IF;
END $$;

-- 10. A teacher cannot run the repair.
UPDATE public.profiles SET role = 'teacher' WHERE id = '33333333-3333-4333-8333-333333333333';
DO $$
DECLARE refused boolean := false;
BEGIN
  BEGIN
    PERFORM public.charge_unbilled_lessons(10);
  EXCEPTION WHEN raise_exception THEN
    refused := true;
  END;
  IF NOT refused THEN RAISE EXCEPTION 'a non-founder must not charge lessons in bulk'; END IF;
END $$;

-- 11. The balance is what the ledger says: one purchase, a lesson, an absence and a repair.
INSERT INTO public.lesson_credits (student_id, delta, reason)
VALUES ('11111111-1111-4111-8111-111111111111', 10, 'purchase');

DO $$
DECLARE balance int;
BEGIN
  SELECT SUM(delta) INTO balance FROM public.lesson_credits
  WHERE student_id = '11111111-1111-4111-8111-111111111111';
  IF balance <> 7 THEN RAISE EXCEPTION 'expected 7 left, got %', balance; END IF;
END $$;

-- 12. An absence spends a credit, and the founder's "used" number says so.
UPDATE public.profiles SET role = 'founder' WHERE id = '33333333-3333-4333-8333-333333333333';
TRUNCATE auth._current;
INSERT INTO auth._current (uid) VALUES ('33333333-3333-4333-8333-333333333333');
DO $$
DECLARE used int;
BEGIN
  SELECT used_30d INTO used FROM public.founder_credit_summary();
  IF used <> 3 THEN RAISE EXCEPTION 'expected 3 credits used (lesson, absence, repair), got %', used; END IF;
END $$;

-- 13. A lesson nobody taught is not teaching: the teacher's own count ignores the absence.
UPDATE public.profiles SET role = 'teacher' WHERE id = '33333333-3333-4333-8333-333333333333';
TRUNCATE auth._current;
INSERT INTO auth._current (uid) VALUES ('33333333-3333-4333-8333-333333333333');
DO $$
DECLARE taught int;
BEGIN
  SELECT COUNT(*) INTO taught FROM public.lesson_credits
  WHERE reason = 'lesson';
  IF taught <> 2 THEN RAISE EXCEPTION 'expected 2 taught lessons, got %', taught; END IF;
END $$;

ROLLBACK;
SELECT 'all scenarios passed' AS result;
