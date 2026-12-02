-- Persisted end-of-lesson recaps and the homework inbox.
--
-- The classroom recap is currently a live packet: the teacher sends it once
-- and the student's browser shows it until the tab closes. This migration
-- stores the same object so the student can open it later, and adds a separate
-- homework row so due/overdue/done is queryable instead of being prose inside
-- the recap.
--
-- Both tables carry enrollment_id. The existing fill_learning_record_enrollment
-- trigger fills course_id and rejects an enrollment that belongs to another
-- student or is no longer active, so a recap cannot cross learning products.

CREATE TABLE IF NOT EXISTS public.lesson_recaps (
  recap_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  teacher_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  enrollment_id UUID REFERENCES public.enrollments(enrollment_id) ON DELETE CASCADE,
  course_id TEXT REFERENCES public.courses(id) ON DELETE CASCADE,
  classroom_session_id UUID REFERENCES public.classroom_sessions(session_id) ON DELETE SET NULL,
  room_id TEXT,
  lesson_id TEXT NOT NULL,
  lesson_title TEXT,
  covered JSONB NOT NULL DEFAULT '[]'::jsonb,
  new_words JSONB NOT NULL DEFAULT '[]'::jsonb,
  corrections JSONB NOT NULL DEFAULT '[]'::jsonb,
  skills JSONB NOT NULL DEFAULT '{}'::jsonb,
  homework_note TEXT,
  next_lesson_id TEXT,
  next_lesson_title TEXT,
  teacher_note TEXT,
  shared_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT lesson_recaps_covered_array CHECK (jsonb_typeof(covered) = 'array'),
  CONSTRAINT lesson_recaps_new_words_array CHECK (jsonb_typeof(new_words) = 'array'),
  CONSTRAINT lesson_recaps_corrections_array CHECK (jsonb_typeof(corrections) = 'array'),
  CONSTRAINT lesson_recaps_skills_object CHECK (jsonb_typeof(skills) = 'object')
);

ALTER TABLE public.lesson_recaps ADD COLUMN IF NOT EXISTS teacher_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;
ALTER TABLE public.lesson_recaps ADD COLUMN IF NOT EXISTS enrollment_id UUID REFERENCES public.enrollments(enrollment_id) ON DELETE CASCADE;
ALTER TABLE public.lesson_recaps ADD COLUMN IF NOT EXISTS course_id TEXT REFERENCES public.courses(id) ON DELETE CASCADE;
ALTER TABLE public.lesson_recaps ADD COLUMN IF NOT EXISTS classroom_session_id UUID REFERENCES public.classroom_sessions(session_id) ON DELETE SET NULL;
ALTER TABLE public.lesson_recaps ADD COLUMN IF NOT EXISTS room_id TEXT;
ALTER TABLE public.lesson_recaps ADD COLUMN IF NOT EXISTS lesson_title TEXT;
ALTER TABLE public.lesson_recaps ADD COLUMN IF NOT EXISTS covered JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.lesson_recaps ADD COLUMN IF NOT EXISTS new_words JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.lesson_recaps ADD COLUMN IF NOT EXISTS corrections JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.lesson_recaps ADD COLUMN IF NOT EXISTS skills JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.lesson_recaps ADD COLUMN IF NOT EXISTS homework_note TEXT;
ALTER TABLE public.lesson_recaps ADD COLUMN IF NOT EXISTS next_lesson_id TEXT;
ALTER TABLE public.lesson_recaps ADD COLUMN IF NOT EXISTS next_lesson_title TEXT;
ALTER TABLE public.lesson_recaps ADD COLUMN IF NOT EXISTS teacher_note TEXT;
ALTER TABLE public.lesson_recaps ADD COLUMN IF NOT EXISTS shared_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.lesson_recaps ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.lesson_recaps ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS lesson_recaps_student_created_idx
  ON public.lesson_recaps (student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS lesson_recaps_enrollment_created_idx
  ON public.lesson_recaps (enrollment_id, created_at DESC);
CREATE INDEX IF NOT EXISTS lesson_recaps_teacher_created_idx
  ON public.lesson_recaps (teacher_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS lesson_recaps_session_uidx
  ON public.lesson_recaps (student_id, enrollment_id, lesson_id, classroom_session_id)
  WHERE classroom_session_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS lesson_recaps_standalone_uidx
  ON public.lesson_recaps (student_id, enrollment_id, lesson_id)
  WHERE classroom_session_id IS NULL;

CREATE TABLE IF NOT EXISTS public.homework_assignments (
  homework_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  teacher_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  enrollment_id UUID REFERENCES public.enrollments(enrollment_id) ON DELETE CASCADE,
  course_id TEXT REFERENCES public.courses(id) ON DELETE CASCADE,
  lesson_id TEXT,
  recap_id UUID REFERENCES public.lesson_recaps(recap_id) ON DELETE SET NULL,
  submission_id UUID REFERENCES public.lesson_submissions(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  instructions TEXT,
  skill TEXT CHECK (skill IN ('speaking', 'listening', 'reading', 'writing', 'vocabulary', 'grammar')),
  due_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'assigned'
    CHECK (status IN ('assigned', 'submitted', 'reviewed', 'done', 'cancelled')),
  student_note TEXT,
  feedback TEXT,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.homework_assignments ADD COLUMN IF NOT EXISTS teacher_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;
ALTER TABLE public.homework_assignments ADD COLUMN IF NOT EXISTS enrollment_id UUID REFERENCES public.enrollments(enrollment_id) ON DELETE CASCADE;
ALTER TABLE public.homework_assignments ADD COLUMN IF NOT EXISTS course_id TEXT REFERENCES public.courses(id) ON DELETE CASCADE;
ALTER TABLE public.homework_assignments ADD COLUMN IF NOT EXISTS lesson_id TEXT;
ALTER TABLE public.homework_assignments ADD COLUMN IF NOT EXISTS recap_id UUID REFERENCES public.lesson_recaps(recap_id) ON DELETE SET NULL;
ALTER TABLE public.homework_assignments ADD COLUMN IF NOT EXISTS submission_id UUID REFERENCES public.lesson_submissions(id) ON DELETE SET NULL;
ALTER TABLE public.homework_assignments ADD COLUMN IF NOT EXISTS instructions TEXT;
ALTER TABLE public.homework_assignments ADD COLUMN IF NOT EXISTS skill TEXT;
ALTER TABLE public.homework_assignments ADD COLUMN IF NOT EXISTS due_at TIMESTAMPTZ;
ALTER TABLE public.homework_assignments ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'assigned';
ALTER TABLE public.homework_assignments ADD COLUMN IF NOT EXISTS student_note TEXT;
ALTER TABLE public.homework_assignments ADD COLUMN IF NOT EXISTS feedback TEXT;
ALTER TABLE public.homework_assignments ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;
ALTER TABLE public.homework_assignments ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.homework_assignments ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS homework_assignments_student_status_idx
  ON public.homework_assignments (student_id, status, due_at);
CREATE INDEX IF NOT EXISTS homework_assignments_student_due_idx
  ON public.homework_assignments (student_id, due_at);
CREATE INDEX IF NOT EXISTS homework_assignments_enrollment_status_idx
  ON public.homework_assignments (enrollment_id, status);
CREATE INDEX IF NOT EXISTS homework_assignments_teacher_idx
  ON public.homework_assignments (teacher_id, created_at DESC);
CREATE INDEX IF NOT EXISTS homework_assignments_recap_idx
  ON public.homework_assignments (recap_id)
  WHERE recap_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.stamp_recap_author()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_founder() THEN
    NEW.teacher_id := auth.uid();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS stamp_recap_author ON public.lesson_recaps;
CREATE TRIGGER stamp_recap_author
  BEFORE INSERT OR UPDATE ON public.lesson_recaps
  FOR EACH ROW
  EXECUTE FUNCTION public.stamp_recap_author();

CREATE OR REPLACE FUNCTION public.touch_lesson_recap()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS touch_lesson_recap ON public.lesson_recaps;
CREATE TRIGGER touch_lesson_recap
  BEFORE UPDATE ON public.lesson_recaps
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_lesson_recap();

DROP TRIGGER IF EXISTS lesson_recaps_fill_enrollment ON public.lesson_recaps;
CREATE TRIGGER lesson_recaps_fill_enrollment
  BEFORE INSERT OR UPDATE ON public.lesson_recaps
  FOR EACH ROW
  EXECUTE FUNCTION public.fill_learning_record_enrollment();

CREATE OR REPLACE FUNCTION public.stamp_homework_author()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' AND auth.uid() IS NOT NULL AND NOT public.is_founder() THEN
    NEW.teacher_id := auth.uid();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS stamp_homework_author ON public.homework_assignments;
CREATE TRIGGER stamp_homework_author
  BEFORE INSERT ON public.homework_assignments
  FOR EACH ROW
  EXECUTE FUNCTION public.stamp_homework_author();

CREATE OR REPLACE FUNCTION public.protect_homework_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.is_founder() THEN
    NEW.updated_at := NOW();
    RETURN NEW;
  END IF;

  IF OLD.student_id = auth.uid() THEN
    IF NEW.student_id IS DISTINCT FROM OLD.student_id
       OR NEW.teacher_id IS DISTINCT FROM OLD.teacher_id
       OR NEW.enrollment_id IS DISTINCT FROM OLD.enrollment_id
       OR NEW.course_id IS DISTINCT FROM OLD.course_id
       OR NEW.lesson_id IS DISTINCT FROM OLD.lesson_id
       OR NEW.recap_id IS DISTINCT FROM OLD.recap_id
       OR NEW.submission_id IS DISTINCT FROM OLD.submission_id
       OR NEW.title IS DISTINCT FROM OLD.title
       OR NEW.instructions IS DISTINCT FROM OLD.instructions
       OR NEW.skill IS DISTINCT FROM OLD.skill
       OR NEW.due_at IS DISTINCT FROM OLD.due_at
       OR NEW.feedback IS DISTINCT FROM OLD.feedback
       OR NEW.created_at IS DISTINCT FROM OLD.created_at
    THEN
      RAISE EXCEPTION 'Students may only change status, their note and completion'
        USING ERRCODE = '42501';
    END IF;

    IF NEW.status NOT IN ('assigned', 'submitted', 'done') THEN
      RAISE EXCEPTION 'Students may only mark homework assigned, submitted or done'
        USING ERRCODE = '42501';
    END IF;

    IF NEW.status = 'done' THEN
      NEW.completed_at := COALESCE(OLD.completed_at, NOW());
    ELSE
      NEW.completed_at := NULL;
    END IF;
    NEW.updated_at := NOW();
    RETURN NEW;
  END IF;

  IF public.teacher_can_view_enrollment(OLD.enrollment_id)
     OR (OLD.enrollment_id IS NULL AND public.teaches_student(OLD.student_id)) THEN
    IF NEW.student_id IS DISTINCT FROM OLD.student_id
       OR NEW.teacher_id IS DISTINCT FROM OLD.teacher_id
       OR NEW.enrollment_id IS DISTINCT FROM OLD.enrollment_id
       OR NEW.course_id IS DISTINCT FROM OLD.course_id
       OR NEW.created_at IS DISTINCT FROM OLD.created_at
    THEN
      RAISE EXCEPTION 'Teachers may not change the student or enrollment'
        USING ERRCODE = '42501';
    END IF;

    IF NEW.status = 'done' THEN
      NEW.completed_at := COALESCE(OLD.completed_at, NOW());
    ELSIF NEW.status IN ('assigned', 'submitted') THEN
      NEW.completed_at := NULL;
    END IF;
    NEW.updated_at := NOW();
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'Not allowed to update this homework' USING ERRCODE = '42501';
END;
$$;

DROP TRIGGER IF EXISTS protect_homework_update ON public.homework_assignments;
CREATE TRIGGER protect_homework_update
  BEFORE UPDATE ON public.homework_assignments
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_homework_update();

DROP TRIGGER IF EXISTS homework_assignments_fill_enrollment ON public.homework_assignments;
CREATE TRIGGER homework_assignments_fill_enrollment
  BEFORE INSERT OR UPDATE ON public.homework_assignments
  FOR EACH ROW
  EXECUTE FUNCTION public.fill_learning_record_enrollment();

ALTER TABLE public.lesson_recaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.homework_assignments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students read own shared lesson recaps" ON public.lesson_recaps;
CREATE POLICY "Students read own shared lesson recaps"
  ON public.lesson_recaps FOR SELECT TO authenticated
  USING (student_id = auth.uid() AND shared_at IS NOT NULL);

DROP POLICY IF EXISTS "Teachers read lesson recaps in their enrollments" ON public.lesson_recaps;
CREATE POLICY "Teachers read lesson recaps in their enrollments"
  ON public.lesson_recaps FOR SELECT TO authenticated
  USING (
    public.teacher_can_view_enrollment(enrollment_id)
    OR (enrollment_id IS NULL AND public.teaches_student(student_id))
  );

DROP POLICY IF EXISTS "Teachers insert lesson recaps in their enrollments" ON public.lesson_recaps;
CREATE POLICY "Teachers insert lesson recaps in their enrollments"
  ON public.lesson_recaps FOR INSERT TO authenticated
  WITH CHECK (
    public.teacher_can_view_enrollment(enrollment_id)
    OR (enrollment_id IS NULL AND public.teaches_student(student_id))
  );

DROP POLICY IF EXISTS "Teachers update lesson recaps in their enrollments" ON public.lesson_recaps;
CREATE POLICY "Teachers update lesson recaps in their enrollments"
  ON public.lesson_recaps FOR UPDATE TO authenticated
  USING (
    public.teacher_can_view_enrollment(enrollment_id)
    OR (enrollment_id IS NULL AND public.teaches_student(student_id))
  )
  WITH CHECK (
    public.teacher_can_view_enrollment(enrollment_id)
    OR (enrollment_id IS NULL AND public.teaches_student(student_id))
  );

DROP POLICY IF EXISTS "Teachers delete lesson recaps in their enrollments" ON public.lesson_recaps;
CREATE POLICY "Teachers delete lesson recaps in their enrollments"
  ON public.lesson_recaps FOR DELETE TO authenticated
  USING (
    public.teacher_can_view_enrollment(enrollment_id)
    OR (enrollment_id IS NULL AND public.teaches_student(student_id))
  );

DROP POLICY IF EXISTS "Founder full access on lesson recaps" ON public.lesson_recaps;
CREATE POLICY "Founder full access on lesson recaps"
  ON public.lesson_recaps FOR ALL TO authenticated
  USING (public.is_founder())
  WITH CHECK (public.is_founder());

DROP POLICY IF EXISTS "Students read own homework" ON public.homework_assignments;
CREATE POLICY "Students read own homework"
  ON public.homework_assignments FOR SELECT TO authenticated
  USING (student_id = auth.uid());

DROP POLICY IF EXISTS "Students update own homework" ON public.homework_assignments;
CREATE POLICY "Students update own homework"
  ON public.homework_assignments FOR UPDATE TO authenticated
  USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid());

DROP POLICY IF EXISTS "Teachers read homework in their enrollments" ON public.homework_assignments;
CREATE POLICY "Teachers read homework in their enrollments"
  ON public.homework_assignments FOR SELECT TO authenticated
  USING (
    public.teacher_can_view_enrollment(enrollment_id)
    OR (enrollment_id IS NULL AND public.teaches_student(student_id))
  );

DROP POLICY IF EXISTS "Teachers insert homework in their enrollments" ON public.homework_assignments;
CREATE POLICY "Teachers insert homework in their enrollments"
  ON public.homework_assignments FOR INSERT TO authenticated
  WITH CHECK (
    public.teacher_can_view_enrollment(enrollment_id)
    OR (enrollment_id IS NULL AND public.teaches_student(student_id))
  );

DROP POLICY IF EXISTS "Teachers update homework in their enrollments" ON public.homework_assignments;
CREATE POLICY "Teachers update homework in their enrollments"
  ON public.homework_assignments FOR UPDATE TO authenticated
  USING (
    public.teacher_can_view_enrollment(enrollment_id)
    OR (enrollment_id IS NULL AND public.teaches_student(student_id))
  )
  WITH CHECK (
    public.teacher_can_view_enrollment(enrollment_id)
    OR (enrollment_id IS NULL AND public.teaches_student(student_id))
  );

DROP POLICY IF EXISTS "Teachers delete homework in their enrollments" ON public.homework_assignments;
CREATE POLICY "Teachers delete homework in their enrollments"
  ON public.homework_assignments FOR DELETE TO authenticated
  USING (
    public.teacher_can_view_enrollment(enrollment_id)
    OR (enrollment_id IS NULL AND public.teaches_student(student_id))
  );

DROP POLICY IF EXISTS "Founder full access on homework assignments" ON public.homework_assignments;
CREATE POLICY "Founder full access on homework assignments"
  ON public.homework_assignments FOR ALL TO authenticated
  USING (public.is_founder())
  WITH CHECK (public.is_founder());

CREATE OR REPLACE FUNCTION public.list_my_lesson_recaps(p_limit INT DEFAULT 20)
RETURNS TABLE (
  recap_id UUID,
  lesson_id TEXT,
  lesson_title TEXT,
  course_id TEXT,
  course_title TEXT,
  teacher_id UUID,
  teacher_name TEXT,
  covered JSONB,
  new_words JSONB,
  corrections JSONB,
  skills JSONB,
  homework_note TEXT,
  next_lesson_id TEXT,
  next_lesson_title TEXT,
  teacher_note TEXT,
  created_at TIMESTAMPTZ,
  shared_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    r.recap_id,
    r.lesson_id,
    r.lesson_title,
    r.course_id,
    COALESCE(c.title, r.course_id) AS course_title,
    r.teacher_id,
    p.display_name AS teacher_name,
    r.covered,
    r.new_words,
    r.corrections,
    r.skills,
    r.homework_note,
    r.next_lesson_id,
    r.next_lesson_title,
    r.teacher_note,
    r.created_at,
    r.shared_at
  FROM public.lesson_recaps r
  LEFT JOIN public.courses c ON c.id = r.course_id
  LEFT JOIN public.profiles p ON p.id = r.teacher_id
  WHERE r.student_id = auth.uid()
    AND r.shared_at IS NOT NULL
  ORDER BY r.created_at DESC
  LIMIT GREATEST(1, LEAST(COALESCE(p_limit, 20), 100));
$$;

CREATE OR REPLACE FUNCTION public.list_my_homework(p_status TEXT DEFAULT NULL)
RETURNS TABLE (
  homework_id UUID,
  title TEXT,
  instructions TEXT,
  skill TEXT,
  due_at TIMESTAMPTZ,
  status TEXT,
  student_note TEXT,
  feedback TEXT,
  completed_at TIMESTAMPTZ,
  course_id TEXT,
  course_title TEXT,
  lesson_id TEXT,
  teacher_name TEXT,
  created_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    h.homework_id,
    h.title,
    h.instructions,
    h.skill,
    h.due_at,
    h.status,
    h.student_note,
    h.feedback,
    h.completed_at,
    h.course_id,
    COALESCE(c.title, h.course_id) AS course_title,
    h.lesson_id,
    p.display_name AS teacher_name,
    h.created_at
  FROM public.homework_assignments h
  LEFT JOIN public.courses c ON c.id = h.course_id
  LEFT JOIN public.profiles p ON p.id = h.teacher_id
  WHERE h.student_id = auth.uid()
    AND (p_status IS NULL OR h.status = p_status)
  ORDER BY
    CASE h.status WHEN 'done' THEN 1 ELSE 0 END,
    h.due_at NULLS LAST,
    h.created_at DESC
  LIMIT 200;
$$;

CREATE OR REPLACE FUNCTION public.list_my_learning_path()
RETURNS TABLE (
  enrollment_id UUID,
  course_id TEXT,
  language TEXT,
  cefr TEXT,
  course_type TEXT,
  title TEXT,
  status TEXT,
  valid_until DATE
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    e.enrollment_id,
    e.course_id,
    c.language,
    c.cefr,
    c.course_type,
    c.title,
    e.status,
    e.valid_until
  FROM public.enrollments e
  JOIN public.courses c ON c.id = e.course_id
  WHERE e.student_id = auth.uid()
  ORDER BY
    c.language,
    CASE lower(c.cefr)
      WHEN 'a0' THEN 0
      WHEN 'a1' THEN 1
      WHEN 'a2' THEN 2
      WHEN 'b1' THEN 3
      WHEN 'b2' THEN 4
      WHEN 'c1' THEN 5
      WHEN 'c2' THEN 6
      ELSE 7
    END,
    c.course_type,
    c.title;
$$;

REVOKE ALL ON public.lesson_recaps FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.homework_assignments FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lesson_recaps TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.homework_assignments TO authenticated;

REVOKE ALL ON FUNCTION public.list_my_lesson_recaps(INT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.list_my_homework(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.list_my_learning_path() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.list_my_lesson_recaps(INT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_my_homework(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_my_learning_path() TO authenticated;
