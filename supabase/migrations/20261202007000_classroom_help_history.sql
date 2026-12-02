-- Persisted classroom help requests.
--
-- The classroom already sends a live help packet. This migration records the
-- same request so the teacher can see what happened after the lesson and the
-- founder can review the history. A request is owned by the student, moved
-- forward by the host or a teacher who can see the enrollment, and never
-- deleted by the browser.

CREATE TABLE IF NOT EXISTS public.classroom_help_requests (
  help_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.classroom_sessions(session_id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  teacher_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  enrollment_id UUID REFERENCES public.enrollments(enrollment_id) ON DELETE SET NULL,
  course_id TEXT REFERENCES public.courses(id) ON DELETE SET NULL,
  room_id TEXT,
  message TEXT,
  context JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'acknowledged', 'resolved', 'cancelled')),
  requested_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  acknowledged_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.classroom_help_requests ADD COLUMN IF NOT EXISTS teacher_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL;
ALTER TABLE public.classroom_help_requests ADD COLUMN IF NOT EXISTS enrollment_id UUID REFERENCES public.enrollments(enrollment_id) ON DELETE SET NULL;
ALTER TABLE public.classroom_help_requests ADD COLUMN IF NOT EXISTS course_id TEXT REFERENCES public.courses(id) ON DELETE SET NULL;
ALTER TABLE public.classroom_help_requests ADD COLUMN IF NOT EXISTS room_id TEXT;
ALTER TABLE public.classroom_help_requests ADD COLUMN IF NOT EXISTS message TEXT;
ALTER TABLE public.classroom_help_requests ADD COLUMN IF NOT EXISTS context JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.classroom_help_requests ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'pending';
ALTER TABLE public.classroom_help_requests ADD COLUMN IF NOT EXISTS requested_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.classroom_help_requests ADD COLUMN IF NOT EXISTS acknowledged_at TIMESTAMPTZ;
ALTER TABLE public.classroom_help_requests ADD COLUMN IF NOT EXISTS resolved_at TIMESTAMPTZ;
ALTER TABLE public.classroom_help_requests ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.classroom_help_requests ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS classroom_help_requests_session_status_idx
  ON public.classroom_help_requests (session_id, status, requested_at DESC);
CREATE INDEX IF NOT EXISTS classroom_help_requests_student_idx
  ON public.classroom_help_requests (student_id, requested_at DESC);
CREATE INDEX IF NOT EXISTS classroom_help_requests_teacher_idx
  ON public.classroom_help_requests (teacher_id, requested_at DESC);
CREATE INDEX IF NOT EXISTS classroom_help_requests_pending_idx
  ON public.classroom_help_requests (session_id, requested_at)
  WHERE status = 'pending';

DROP TRIGGER IF EXISTS classroom_help_fill_enrollment ON public.classroom_help_requests;
CREATE TRIGGER classroom_help_fill_enrollment
  BEFORE INSERT OR UPDATE ON public.classroom_help_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.fill_learning_record_enrollment();

CREATE OR REPLACE FUNCTION public.protect_help_request_update()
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
    IF NEW.session_id IS DISTINCT FROM OLD.session_id
       OR NEW.student_id IS DISTINCT FROM OLD.student_id
       OR NEW.teacher_id IS DISTINCT FROM OLD.teacher_id
       OR NEW.enrollment_id IS DISTINCT FROM OLD.enrollment_id
       OR NEW.course_id IS DISTINCT FROM OLD.course_id
       OR NEW.room_id IS DISTINCT FROM OLD.room_id
       OR NEW.message IS DISTINCT FROM OLD.message
       OR NEW.context IS DISTINCT FROM OLD.context
       OR NEW.requested_at IS DISTINCT FROM OLD.requested_at
       OR NEW.acknowledged_at IS DISTINCT FROM OLD.acknowledged_at
       OR NEW.resolved_at IS DISTINCT FROM OLD.resolved_at
       OR NEW.created_at IS DISTINCT FROM OLD.created_at
    THEN
      RAISE EXCEPTION 'Students may only cancel their own pending request'
        USING ERRCODE = '42501';
    END IF;

    IF OLD.status <> 'pending' OR NEW.status NOT IN ('pending', 'cancelled') THEN
      RAISE EXCEPTION 'A help request can only be cancelled while it is pending'
        USING ERRCODE = '42501';
    END IF;

    NEW.updated_at := NOW();
    RETURN NEW;
  END IF;

  IF public.is_classroom_session_host(OLD.session_id)
     OR public.teacher_can_view_enrollment(OLD.enrollment_id)
     OR (OLD.enrollment_id IS NULL AND public.teaches_student(OLD.student_id)) THEN
    IF NEW.session_id IS DISTINCT FROM OLD.session_id
       OR NEW.student_id IS DISTINCT FROM OLD.student_id
       OR NEW.enrollment_id IS DISTINCT FROM OLD.enrollment_id
       OR NEW.course_id IS DISTINCT FROM OLD.course_id
       OR NEW.room_id IS DISTINCT FROM OLD.room_id
       OR NEW.message IS DISTINCT FROM OLD.message
       OR NEW.context IS DISTINCT FROM OLD.context
       OR NEW.requested_at IS DISTINCT FROM OLD.requested_at
       OR NEW.created_at IS DISTINCT FROM OLD.created_at
    THEN
      RAISE EXCEPTION 'Teachers may only move a help request forward'
        USING ERRCODE = '42501';
    END IF;

    IF NEW.status NOT IN ('pending', 'acknowledged', 'resolved') THEN
      RAISE EXCEPTION 'A teacher may only acknowledge or resolve a help request'
        USING ERRCODE = '42501';
    END IF;

    IF NEW.status = 'acknowledged' THEN
      NEW.teacher_id := COALESCE(OLD.teacher_id, auth.uid());
      NEW.acknowledged_at := COALESCE(OLD.acknowledged_at, NOW());
      NEW.resolved_at := OLD.resolved_at;
    ELSIF NEW.status = 'resolved' THEN
      NEW.teacher_id := COALESCE(OLD.teacher_id, auth.uid());
      NEW.acknowledged_at := COALESCE(OLD.acknowledged_at, NOW());
      NEW.resolved_at := COALESCE(OLD.resolved_at, NOW());
    ELSE
      NEW.teacher_id := OLD.teacher_id;
      NEW.acknowledged_at := OLD.acknowledged_at;
      NEW.resolved_at := OLD.resolved_at;
    END IF;

    NEW.updated_at := NOW();
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'Not allowed to update this help request' USING ERRCODE = '42501';
END;
$$;

DROP TRIGGER IF EXISTS protect_help_request_update ON public.classroom_help_requests;
CREATE TRIGGER protect_help_request_update
  BEFORE UPDATE ON public.classroom_help_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_help_request_update();

CREATE OR REPLACE FUNCTION public.request_classroom_help(
  p_session_id UUID,
  p_message TEXT DEFAULT NULL,
  p_context JSONB DEFAULT '{}'::jsonb,
  p_enrollment_id UUID DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_room_id TEXT;
  v_help_id UUID;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;
  IF NOT public.is_classroom_session_participant(p_session_id) THEN
    RAISE EXCEPTION 'Not a participant in this classroom' USING ERRCODE = '42501';
  END IF;

  SELECT room_id INTO v_room_id
  FROM public.classroom_sessions
  WHERE session_id = p_session_id
    AND status = 'live';

  IF v_room_id IS NULL THEN
    RAISE EXCEPTION 'This classroom is not live' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO public.classroom_help_requests (
    session_id, student_id, enrollment_id, room_id, message, context, status
  )
  VALUES (
    p_session_id, auth.uid(), p_enrollment_id, v_room_id,
    NULLIF(btrim(COALESCE(p_message, '')), ''),
    COALESCE(p_context, '{}'::jsonb),
    'pending'
  )
  RETURNING help_id INTO v_help_id;

  RETURN v_help_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.acknowledge_classroom_help(p_help_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_session UUID;
  v_student UUID;
  v_enrollment UUID;
  v_status TEXT;
BEGIN
  SELECT session_id, student_id, enrollment_id, status
    INTO v_session, v_student, v_enrollment, v_status
  FROM public.classroom_help_requests
  WHERE help_id = p_help_id;

  IF v_session IS NULL THEN
    RAISE EXCEPTION 'Help request not found' USING ERRCODE = 'P0002';
  END IF;
  IF NOT (
    public.is_founder()
    OR public.is_classroom_session_host(v_session)
    OR public.teacher_can_view_enrollment(v_enrollment)
    OR (v_enrollment IS NULL AND public.teaches_student(v_student))
  ) THEN
    RAISE EXCEPTION 'Not allowed to acknowledge this help request' USING ERRCODE = '42501';
  END IF;
  IF v_status = 'cancelled' THEN
    RAISE EXCEPTION 'A cancelled help request cannot be acknowledged' USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.classroom_help_requests
  SET status = CASE WHEN status = 'resolved' THEN status ELSE 'acknowledged' END,
      teacher_id = COALESCE(teacher_id, auth.uid()),
      acknowledged_at = COALESCE(acknowledged_at, NOW())
  WHERE help_id = p_help_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.resolve_classroom_help(p_help_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_session UUID;
  v_student UUID;
  v_enrollment UUID;
  v_status TEXT;
BEGIN
  SELECT session_id, student_id, enrollment_id, status
    INTO v_session, v_student, v_enrollment, v_status
  FROM public.classroom_help_requests
  WHERE help_id = p_help_id;

  IF v_session IS NULL THEN
    RAISE EXCEPTION 'Help request not found' USING ERRCODE = 'P0002';
  END IF;
  IF v_status = 'cancelled' THEN
    RAISE EXCEPTION 'A cancelled help request cannot be resolved' USING ERRCODE = 'P0001';
  END IF;
  IF NOT (
    public.is_founder()
    OR public.is_classroom_session_host(v_session)
    OR public.teacher_can_view_enrollment(v_enrollment)
    OR (v_enrollment IS NULL AND public.teaches_student(v_student))
  ) THEN
    RAISE EXCEPTION 'Not allowed to resolve this help request' USING ERRCODE = '42501';
  END IF;

  UPDATE public.classroom_help_requests
  SET status = 'resolved',
      teacher_id = COALESCE(teacher_id, auth.uid()),
      acknowledged_at = COALESCE(acknowledged_at, NOW()),
      resolved_at = COALESCE(resolved_at, NOW())
  WHERE help_id = p_help_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.list_session_help_requests(p_session_id UUID)
RETURNS TABLE (
  help_id UUID,
  student_id UUID,
  student_name TEXT,
  teacher_id UUID,
  teacher_name TEXT,
  status TEXT,
  message TEXT,
  context JSONB,
  requested_at TIMESTAMPTZ,
  acknowledged_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    h.help_id,
    h.student_id,
    sp.display_name AS student_name,
    h.teacher_id,
    tp.display_name AS teacher_name,
    h.status,
    h.message,
    h.context,
    h.requested_at,
    h.acknowledged_at,
    h.resolved_at
  FROM public.classroom_help_requests h
  LEFT JOIN public.profiles sp ON sp.id = h.student_id
  LEFT JOIN public.profiles tp ON tp.id = h.teacher_id
  WHERE h.session_id = p_session_id
    AND (
      public.is_founder()
      OR public.is_classroom_session_host(p_session_id)
      OR public.is_classroom_session_participant(p_session_id)
      OR EXISTS (
        SELECT 1
        FROM public.classroom_help_requests h2
        WHERE h2.session_id = p_session_id
          AND public.teacher_can_view_enrollment(h2.enrollment_id)
      )
    )
  ORDER BY h.requested_at DESC;
$$;

ALTER TABLE public.classroom_help_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students read own help requests" ON public.classroom_help_requests;
CREATE POLICY "Students read own help requests"
  ON public.classroom_help_requests FOR SELECT TO authenticated
  USING (student_id = auth.uid());

DROP POLICY IF EXISTS "Students insert own pending help requests" ON public.classroom_help_requests;
CREATE POLICY "Students insert own pending help requests"
  ON public.classroom_help_requests FOR INSERT TO authenticated
  WITH CHECK (
    student_id = auth.uid()
    AND status = 'pending'
    AND teacher_id IS NULL
    AND acknowledged_at IS NULL
    AND resolved_at IS NULL
    AND public.is_classroom_session_participant(session_id)
  );

DROP POLICY IF EXISTS "Students cancel own pending help requests" ON public.classroom_help_requests;
CREATE POLICY "Students cancel own pending help requests"
  ON public.classroom_help_requests FOR UPDATE TO authenticated
  USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid());

DROP POLICY IF EXISTS "Teachers read help requests in their sessions" ON public.classroom_help_requests;
CREATE POLICY "Teachers read help requests in their sessions"
  ON public.classroom_help_requests FOR SELECT TO authenticated
  USING (
    public.is_classroom_session_host(session_id)
    OR public.teacher_can_view_enrollment(enrollment_id)
    OR (enrollment_id IS NULL AND public.teaches_student(student_id))
  );

DROP POLICY IF EXISTS "Teachers update help requests in their sessions" ON public.classroom_help_requests;
CREATE POLICY "Teachers update help requests in their sessions"
  ON public.classroom_help_requests FOR UPDATE TO authenticated
  USING (
    public.is_classroom_session_host(session_id)
    OR public.teacher_can_view_enrollment(enrollment_id)
    OR (enrollment_id IS NULL AND public.teaches_student(student_id))
  )
  WITH CHECK (
    public.is_classroom_session_host(session_id)
    OR public.teacher_can_view_enrollment(enrollment_id)
    OR (enrollment_id IS NULL AND public.teaches_student(student_id))
  );

DROP POLICY IF EXISTS "Founder full access on classroom help requests" ON public.classroom_help_requests;
CREATE POLICY "Founder full access on classroom help requests"
  ON public.classroom_help_requests FOR ALL TO authenticated
  USING (public.is_founder())
  WITH CHECK (public.is_founder());

REVOKE ALL ON public.classroom_help_requests FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.classroom_help_requests TO authenticated;

REVOKE ALL ON FUNCTION public.request_classroom_help(UUID, TEXT, JSONB, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.acknowledge_classroom_help(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.resolve_classroom_help(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.list_session_help_requests(UUID) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.request_classroom_help(UUID, TEXT, JSONB, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.acknowledge_classroom_help(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.resolve_classroom_help(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_session_help_requests(UUID) TO authenticated;
