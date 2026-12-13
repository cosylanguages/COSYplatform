-- Scheduled teaching sessions.
--
-- The teacher dashboard's next-lesson hero and the student's upcoming-session
-- strip need a real schedule. The page currently renders a demo events list,
-- so the hero refuses to present it as real. This table is the durable source:
-- one row per scheduled lesson, with the teacher, student, enrollment, course,
-- lesson, room and time. A live classroom_sessions row is the room that was
-- actually opened; this table is the plan.

CREATE TABLE IF NOT EXISTS public.teaching_sessions (
  teaching_session_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  student_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  enrollment_id UUID REFERENCES public.enrollments(enrollment_id) ON DELETE SET NULL,
  course_id TEXT REFERENCES public.courses(id) ON DELETE SET NULL,
  lesson_id TEXT,
  lesson_title TEXT,
  room_id TEXT,
  starts_at TIMESTAMPTZ NOT NULL,
  duration_minutes INT NOT NULL DEFAULT 60 CHECK (duration_minutes BETWEEN 5 AND 480),
  status TEXT NOT NULL DEFAULT 'scheduled'
    CHECK (status IN ('scheduled', 'completed', 'cancelled', 'no_show')),
  source TEXT NOT NULL DEFAULT 'manual',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.teaching_sessions ADD COLUMN IF NOT EXISTS student_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;
ALTER TABLE public.teaching_sessions ADD COLUMN IF NOT EXISTS enrollment_id UUID REFERENCES public.enrollments(enrollment_id) ON DELETE SET NULL;
ALTER TABLE public.teaching_sessions ADD COLUMN IF NOT EXISTS course_id TEXT REFERENCES public.courses(id) ON DELETE SET NULL;
ALTER TABLE public.teaching_sessions ADD COLUMN IF NOT EXISTS lesson_id TEXT;
ALTER TABLE public.teaching_sessions ADD COLUMN IF NOT EXISTS lesson_title TEXT;
ALTER TABLE public.teaching_sessions ADD COLUMN IF NOT EXISTS room_id TEXT;
ALTER TABLE public.teaching_sessions ADD COLUMN IF NOT EXISTS starts_at TIMESTAMPTZ;
ALTER TABLE public.teaching_sessions ADD COLUMN IF NOT EXISTS duration_minutes INT DEFAULT 60;
ALTER TABLE public.teaching_sessions ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'scheduled';
ALTER TABLE public.teaching_sessions ADD COLUMN IF NOT EXISTS source TEXT DEFAULT 'manual';
ALTER TABLE public.teaching_sessions ADD COLUMN IF NOT EXISTS notes TEXT;
ALTER TABLE public.teaching_sessions ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.teaching_sessions ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS teaching_sessions_teacher_start_idx
  ON public.teaching_sessions (teacher_id, starts_at);
CREATE INDEX IF NOT EXISTS teaching_sessions_student_start_idx
  ON public.teaching_sessions (student_id, starts_at);
CREATE INDEX IF NOT EXISTS teaching_sessions_enrollment_start_idx
  ON public.teaching_sessions (enrollment_id, starts_at);
CREATE INDEX IF NOT EXISTS teaching_sessions_upcoming_idx
  ON public.teaching_sessions (starts_at)
  WHERE status = 'scheduled';

CREATE OR REPLACE FUNCTION public.student_owns_enrollment(
  p_enrollment_id UUID,
  p_student_id UUID DEFAULT auth.uid()
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.enrollments
    WHERE enrollment_id = p_enrollment_id
      AND student_id = p_student_id
  );
$$;

CREATE OR REPLACE FUNCTION public.stamp_teaching_session_teacher()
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

DROP TRIGGER IF EXISTS stamp_teaching_session_teacher ON public.teaching_sessions;
CREATE TRIGGER stamp_teaching_session_teacher
  BEFORE INSERT ON public.teaching_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.stamp_teaching_session_teacher();

CREATE OR REPLACE FUNCTION public.touch_teaching_session()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS touch_teaching_session ON public.teaching_sessions;
CREATE TRIGGER touch_teaching_session
  BEFORE UPDATE ON public.teaching_sessions
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_teaching_session();

ALTER TABLE public.teaching_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Teachers read own teaching sessions" ON public.teaching_sessions;
CREATE POLICY "Teachers read own teaching sessions"
  ON public.teaching_sessions FOR SELECT TO authenticated
  USING (teacher_id = auth.uid());

DROP POLICY IF EXISTS "Teachers insert own teaching sessions" ON public.teaching_sessions;
CREATE POLICY "Teachers insert own teaching sessions"
  ON public.teaching_sessions FOR INSERT TO authenticated
  WITH CHECK (
    teacher_id = auth.uid()
    AND (
      student_id IS NULL
      OR public.teaches_student(student_id)
      OR public.teacher_can_view_enrollment(enrollment_id)
    )
  );

DROP POLICY IF EXISTS "Teachers update own teaching sessions" ON public.teaching_sessions;
CREATE POLICY "Teachers update own teaching sessions"
  ON public.teaching_sessions FOR UPDATE TO authenticated
  USING (teacher_id = auth.uid())
  WITH CHECK (
    teacher_id = auth.uid()
    AND (
      student_id IS NULL
      OR public.teaches_student(student_id)
      OR public.teacher_can_view_enrollment(enrollment_id)
    )
  );

DROP POLICY IF EXISTS "Teachers delete own teaching sessions" ON public.teaching_sessions;
CREATE POLICY "Teachers delete own teaching sessions"
  ON public.teaching_sessions FOR DELETE TO authenticated
  USING (teacher_id = auth.uid());

DROP POLICY IF EXISTS "Students read own teaching sessions" ON public.teaching_sessions;
CREATE POLICY "Students read own teaching sessions"
  ON public.teaching_sessions FOR SELECT TO authenticated
  USING (
    student_id = auth.uid()
    OR (enrollment_id IS NOT NULL AND public.student_owns_enrollment(enrollment_id))
  );

DROP POLICY IF EXISTS "Founder full access on teaching sessions" ON public.teaching_sessions;
CREATE POLICY "Founder full access on teaching sessions"
  ON public.teaching_sessions FOR ALL TO authenticated
  USING (public.is_founder())
  WITH CHECK (public.is_founder());

CREATE OR REPLACE FUNCTION public.list_my_teaching_sessions(
  p_from TIMESTAMPTZ DEFAULT NOW(),
  p_to TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '14 days')
)
RETURNS TABLE (
  teaching_session_id UUID,
  student_id UUID,
  student_name TEXT,
  enrollment_id UUID,
  course_id TEXT,
  course_title TEXT,
  lesson_id TEXT,
  lesson_title TEXT,
  room_id TEXT,
  starts_at TIMESTAMPTZ,
  duration_minutes INT,
  status TEXT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    ts.teaching_session_id,
    ts.student_id,
    p.display_name AS student_name,
    ts.enrollment_id,
    ts.course_id,
    COALESCE(c.title, ts.course_id) AS course_title,
    ts.lesson_id,
    ts.lesson_title,
    ts.room_id,
    ts.starts_at,
    ts.duration_minutes,
    ts.status
  FROM public.teaching_sessions ts
  LEFT JOIN public.profiles p ON p.id = ts.student_id
  LEFT JOIN public.courses c ON c.id = ts.course_id
  WHERE ts.teacher_id = auth.uid()
    AND ts.starts_at >= p_from
    AND ts.starts_at < p_to
  ORDER BY ts.starts_at, p.display_name;
$$;

CREATE OR REPLACE FUNCTION public.next_teaching_session()
RETURNS TABLE (
  teaching_session_id UUID,
  student_id UUID,
  student_name TEXT,
  enrollment_id UUID,
  course_id TEXT,
  course_title TEXT,
  lesson_id TEXT,
  lesson_title TEXT,
  room_id TEXT,
  starts_at TIMESTAMPTZ,
  duration_minutes INT,
  status TEXT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    ts.teaching_session_id,
    ts.student_id,
    p.display_name AS student_name,
    ts.enrollment_id,
    ts.course_id,
    COALESCE(c.title, ts.course_id) AS course_title,
    ts.lesson_id,
    ts.lesson_title,
    ts.room_id,
    ts.starts_at,
    ts.duration_minutes,
    ts.status
  FROM public.teaching_sessions ts
  LEFT JOIN public.profiles p ON p.id = ts.student_id
  LEFT JOIN public.courses c ON c.id = ts.course_id
  WHERE ts.teacher_id = auth.uid()
    AND ts.status = 'scheduled'
    AND ts.starts_at >= NOW() - INTERVAL '5 minutes'
  ORDER BY ts.starts_at
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.list_my_scheduled_sessions(p_limit INT DEFAULT 10)
RETURNS TABLE (
  teaching_session_id UUID,
  teacher_id UUID,
  teacher_name TEXT,
  course_id TEXT,
  course_title TEXT,
  lesson_id TEXT,
  lesson_title TEXT,
  room_id TEXT,
  starts_at TIMESTAMPTZ,
  duration_minutes INT,
  status TEXT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    ts.teaching_session_id,
    ts.teacher_id,
    tp.display_name AS teacher_name,
    ts.course_id,
    COALESCE(c.title, ts.course_id) AS course_title,
    ts.lesson_id,
    ts.lesson_title,
    ts.room_id,
    ts.starts_at,
    ts.duration_minutes,
    ts.status
  FROM public.teaching_sessions ts
  LEFT JOIN public.profiles tp ON tp.id = ts.teacher_id
  LEFT JOIN public.courses c ON c.id = ts.course_id
  WHERE (
      ts.student_id = auth.uid()
      OR (ts.enrollment_id IS NOT NULL AND public.student_owns_enrollment(ts.enrollment_id))
    )
    AND ts.status = 'scheduled'
    AND ts.starts_at >= NOW()
  ORDER BY ts.starts_at
  LIMIT GREATEST(1, LEAST(COALESCE(p_limit, 10), 100));
$$;

REVOKE ALL ON public.teaching_sessions FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.teaching_sessions TO authenticated;

REVOKE ALL ON FUNCTION public.student_owns_enrollment(UUID, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.list_my_teaching_sessions(TIMESTAMPTZ, TIMESTAMPTZ) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.next_teaching_session() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.list_my_scheduled_sessions(INT) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.student_owns_enrollment(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_my_teaching_sessions(TIMESTAMPTZ, TIMESTAMPTZ) TO authenticated;
GRANT EXECUTE ON FUNCTION public.next_teaching_session() TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_my_scheduled_sessions(INT) TO authenticated;
