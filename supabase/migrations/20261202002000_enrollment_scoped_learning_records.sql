-- Progress, answers and submissions belong to a learning product.
--
-- The old keys were (student_id, lesson_id). That is enough for one course,
-- but two enrollments can share a lesson id, and a teacher linked to a person
-- could see every language that person studied. Add the enrollment and course
-- columns now, backfill what is unambiguous, and keep the old rows readable
-- during the transition.
--
-- The old unique keys stay in place in this migration. New writes may carry an
-- enrollment; a later migration will replace the unique keys once every writer
-- sends one.

ALTER TABLE public.lesson_answers
  ADD COLUMN IF NOT EXISTS enrollment_id UUID REFERENCES public.enrollments(enrollment_id) ON DELETE CASCADE;
ALTER TABLE public.lesson_answers
  ADD COLUMN IF NOT EXISTS course_id TEXT REFERENCES public.courses(id) ON DELETE CASCADE;

ALTER TABLE public.lesson_progress
  ADD COLUMN IF NOT EXISTS enrollment_id UUID REFERENCES public.enrollments(enrollment_id) ON DELETE CASCADE;
ALTER TABLE public.lesson_progress
  ADD COLUMN IF NOT EXISTS course_id TEXT REFERENCES public.courses(id) ON DELETE CASCADE;

ALTER TABLE public.lesson_submissions
  ADD COLUMN IF NOT EXISTS enrollment_id UUID REFERENCES public.enrollments(enrollment_id) ON DELETE CASCADE;
ALTER TABLE public.lesson_submissions
  ADD COLUMN IF NOT EXISTS course_id TEXT REFERENCES public.courses(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS lesson_answers_student_enrollment_idx
  ON public.lesson_answers (student_id, enrollment_id, lesson_id);
CREATE INDEX IF NOT EXISTS lesson_progress_student_enrollment_idx
  ON public.lesson_progress (student_id, enrollment_id, lesson_id);
CREATE INDEX IF NOT EXISTS lesson_submissions_student_enrollment_idx
  ON public.lesson_submissions (student_id, enrollment_id, lesson_id);
CREATE INDEX IF NOT EXISTS lesson_submissions_enrollment_status_idx
  ON public.lesson_submissions (enrollment_id, status)
  WHERE enrollment_id IS NOT NULL;

-- Backfill only when the student has exactly one matching enrollment for the
-- lesson. Ambiguous legacy rows stay null rather than being assigned to the
-- wrong product.
WITH matches AS (
  SELECT DISTINCT
    la.student_id,
    la.lesson_id,
    e.enrollment_id,
    e.course_id
  FROM public.lesson_answers la
  JOIN public.course_lessons cl ON cl.lesson_id = la.lesson_id
  JOIN public.enrollments e
    ON e.student_id = la.student_id
   AND e.course_id = cl.course_id
  WHERE e.status = 'active'
),
counted AS (
  SELECT
    student_id,
    lesson_id,
    COUNT(*) AS match_count,
    MIN(enrollment_id::text)::UUID AS enrollment_id,
    MIN(course_id) AS course_id
  FROM matches
  GROUP BY student_id, lesson_id
)
UPDATE public.lesson_answers la
SET enrollment_id = counted.enrollment_id,
    course_id = counted.course_id
FROM counted
WHERE counted.match_count = 1
  AND la.student_id = counted.student_id
  AND la.lesson_id = counted.lesson_id
  AND la.enrollment_id IS NULL;

WITH matches AS (
  SELECT DISTINCT
    lp.student_id,
    lp.lesson_id,
    e.enrollment_id,
    e.course_id
  FROM public.lesson_progress lp
  JOIN public.course_lessons cl ON cl.lesson_id = lp.lesson_id
  JOIN public.enrollments e
    ON e.student_id = lp.student_id
   AND e.course_id = cl.course_id
  WHERE e.status = 'active'
),
counted AS (
  SELECT
    student_id,
    lesson_id,
    COUNT(*) AS match_count,
    MIN(enrollment_id::text)::UUID AS enrollment_id,
    MIN(course_id) AS course_id
  FROM matches
  GROUP BY student_id, lesson_id
)
UPDATE public.lesson_progress lp
SET enrollment_id = counted.enrollment_id,
    course_id = counted.course_id
FROM counted
WHERE counted.match_count = 1
  AND lp.student_id = counted.student_id
  AND lp.lesson_id = counted.lesson_id
  AND lp.enrollment_id IS NULL;

WITH matches AS (
  SELECT DISTINCT
    ls.student_id,
    ls.lesson_id,
    e.enrollment_id,
    e.course_id
  FROM public.lesson_submissions ls
  JOIN public.course_lessons cl ON cl.lesson_id = ls.lesson_id
  JOIN public.enrollments e
    ON e.student_id = ls.student_id
   AND e.course_id = cl.course_id
  WHERE e.status = 'active'
),
counted AS (
  SELECT
    student_id,
    lesson_id,
    COUNT(*) AS match_count,
    MIN(enrollment_id::text)::UUID AS enrollment_id,
    MIN(course_id) AS course_id
  FROM matches
  GROUP BY student_id, lesson_id
)
UPDATE public.lesson_submissions ls
SET enrollment_id = counted.enrollment_id,
    course_id = counted.course_id
FROM counted
WHERE counted.match_count = 1
  AND ls.student_id = counted.student_id
  AND ls.lesson_id = counted.lesson_id
  AND ls.enrollment_id IS NULL;

-- A writer only needs to send enrollment_id. The trigger fills course_id and
-- rejects an enrollment that belongs to another student or is no longer active.
CREATE OR REPLACE FUNCTION public.fill_learning_record_enrollment()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_course_id TEXT;
BEGIN
  IF NEW.enrollment_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT e.course_id
    INTO v_course_id
  FROM public.enrollments e
  WHERE e.enrollment_id = NEW.enrollment_id
    AND e.student_id = NEW.student_id
    AND e.status = 'active';

  IF v_course_id IS NULL THEN
    RAISE EXCEPTION 'Enrollment does not belong to this student or is not active'
      USING ERRCODE = '42501';
  END IF;

  NEW.course_id := v_course_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS lesson_answers_fill_enrollment ON public.lesson_answers;
CREATE TRIGGER lesson_answers_fill_enrollment
BEFORE INSERT OR UPDATE ON public.lesson_answers
FOR EACH ROW
EXECUTE FUNCTION public.fill_learning_record_enrollment();

DROP TRIGGER IF EXISTS lesson_progress_fill_enrollment ON public.lesson_progress;
CREATE TRIGGER lesson_progress_fill_enrollment
BEFORE INSERT OR UPDATE ON public.lesson_progress
FOR EACH ROW
EXECUTE FUNCTION public.fill_learning_record_enrollment();

DROP TRIGGER IF EXISTS lesson_submissions_fill_enrollment ON public.lesson_submissions;
CREATE TRIGGER lesson_submissions_fill_enrollment
BEFORE INSERT OR UPDATE ON public.lesson_submissions
FOR EACH ROW
EXECUTE FUNCTION public.fill_learning_record_enrollment();

-- Transitional teacher policy: scoped rows are isolated by enrollment; legacy
-- rows with no enrollment keep the old person-level link until they are
-- backfilled. Student and founder policies are unchanged.
DROP POLICY IF EXISTS "Teachers read linked student progress" ON public.lesson_progress;
CREATE POLICY "Teachers read linked student progress"
  ON public.lesson_progress FOR SELECT TO authenticated
  USING (
    public.teacher_can_view_enrollment(enrollment_id)
    OR (enrollment_id IS NULL AND public.teaches_student(student_id))
  );

DROP POLICY IF EXISTS "Teachers read linked student submissions" ON public.lesson_submissions;
CREATE POLICY "Teachers read linked student submissions"
  ON public.lesson_submissions FOR SELECT TO authenticated
  USING (
    public.teacher_can_view_enrollment(enrollment_id)
    OR (enrollment_id IS NULL AND public.teaches_student(student_id))
  );

DROP POLICY IF EXISTS "Teachers update linked student submissions" ON public.lesson_submissions;
CREATE POLICY "Teachers update linked student submissions"
  ON public.lesson_submissions FOR UPDATE TO authenticated
  USING (
    public.teacher_can_view_enrollment(enrollment_id)
    OR (enrollment_id IS NULL AND public.teaches_student(student_id))
  )
  WITH CHECK (
    public.teacher_can_view_enrollment(enrollment_id)
    OR (enrollment_id IS NULL AND public.teaches_student(student_id))
  );

-- The aggregate trigger must carry the enrollment from the answers it counts.
-- If a legacy lesson has answers from more than one enrollment, leave the
-- aggregate unscoped rather than picking one product arbitrarily.
CREATE OR REPLACE FUNCTION public.sync_lesson_progress()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_student UUID;
  v_lesson TEXT;
  v_answered BIGINT;
  v_correct BIGINT;
  v_incorrect BIGINT;
  v_last TIMESTAMPTZ;
  v_enrollment UUID;
  v_course TEXT;
  v_enrollment_count INT;
  v_unscoped_count INT;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_student := OLD.student_id;
    v_lesson := OLD.lesson_id;
  ELSE
    v_student := NEW.student_id;
    v_lesson := NEW.lesson_id;
  END IF;

  SELECT COUNT(*),
         COUNT(*) FILTER (WHERE is_correct),
         COUNT(*) FILTER (WHERE is_correct IS FALSE),
         MAX(updated_at),
         COUNT(DISTINCT enrollment_id) FILTER (WHERE enrollment_id IS NOT NULL),
         COUNT(*) FILTER (WHERE enrollment_id IS NULL),
         MIN(enrollment_id::text)::UUID,
         MIN(course_id)
    INTO v_answered, v_correct, v_incorrect, v_last,
         v_enrollment_count, v_unscoped_count, v_enrollment, v_course
  FROM public.lesson_answers
  WHERE student_id = v_student AND lesson_id = v_lesson;

  IF v_enrollment_count <> 1 OR v_unscoped_count <> 0 THEN
    v_enrollment := NULL;
    v_course := NULL;
  END IF;

  IF v_answered = 0 THEN
    DELETE FROM public.lesson_progress
    WHERE student_id = v_student AND lesson_id = v_lesson;
  ELSE
    INSERT INTO public.lesson_progress (
      student_id,
      lesson_id,
      answered,
      correct,
      incorrect,
      last_activity,
      enrollment_id,
      course_id
    )
    VALUES (
      v_student,
      v_lesson,
      v_answered,
      v_correct,
      v_incorrect,
      COALESCE(v_last, NOW()),
      v_enrollment,
      v_course
    )
    ON CONFLICT (student_id, lesson_id) DO UPDATE
      SET answered = EXCLUDED.answered,
          correct = EXCLUDED.correct,
          incorrect = EXCLUDED.incorrect,
          last_activity = EXCLUDED.last_activity,
          enrollment_id = EXCLUDED.enrollment_id,
          course_id = EXCLUDED.course_id;
  END IF;

  RETURN NULL;
END;
$$;
